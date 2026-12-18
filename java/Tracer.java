import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/**
 * Real execution tracer built on the Java Debug Interface (JDI).
 * Launches the learner's program in a separate JVM, single-steps it line by line and
 * records the genuine stack frames, local variables, static fields, heap objects and console output.
 * Usage: java Tracer <classesDir> <mainClass> <stdinFile>
 * Output: one JSON document on stdout.
 */
public class Tracer {
    static final int MAX_STEPS = 1200, MAX_HEAP = 70, MAX_ELEMS = 40, MAX_FRAMES = 25;
    static final long DEADLINE_MS = 20_000;
    static final String[] EXCL = {"java.*", "javax.*", "jdk.*", "sun.*", "com.sun.*"};

    static final StringBuilder console = new StringBuilder();
    static InputStream procOut, procErr;
    static VirtualMachine vm;
    static List<ReferenceType> userClasses = new ArrayList<>();
    static int knownClassCount = -1;

    static boolean isLib(String n) {
        for (String p : EXCL) if (n.startsWith(p.substring(0, p.length() - 1))) return true;
        return false;
    }

    static void drain() throws IOException {
        byte[] buf = new byte[4096];
        for (InputStream in : new InputStream[]{procOut, procErr}) {
            int a;
            while ((a = in.available()) > 0) {
                int r = in.read(buf, 0, Math.min(a, buf.length));
                if (r <= 0) break;
                console.append(new String(buf, 0, r, StandardCharsets.UTF_8));
            }
        }
    }

    public static void main(String[] args) throws Exception {
        String dir = args[0], mainClass = args[1];
        byte[] stdin = Files.readAllBytes(Paths.get(args[2]));
        long deadline = System.currentTimeMillis() + DEADLINE_MS;

        LaunchingConnector lc = Bootstrap.virtualMachineManager().defaultConnector();
        Map<String, Connector.Argument> ca = lc.defaultArguments();
        ca.get("main").setValue(mainClass);
        ca.get("options").setValue("-cp " + dir + " -Xmx96m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1");
        vm = lc.launch(ca);
        Process proc = vm.process();
        procOut = proc.getInputStream();
        procErr = proc.getErrorStream();
        try (OutputStream os = proc.getOutputStream()) { os.write(stdin); }

        EventRequestManager erm = vm.eventRequestManager();
        ClassPrepareRequest cpr = erm.createClassPrepareRequest();
        cpr.addClassFilter(mainClass);
        cpr.enable();
        ExceptionRequest er = erm.createExceptionRequest(null, false, true);
        for (String x : EXCL) er.addClassExclusionFilter(x);
        er.enable();

        List<Object> steps = new ArrayList<>();
        boolean truncated = false, timedOut = false;
        String error = null;
        EventQueue q = vm.eventQueue();
        boolean running = true;

        while (running) {
            EventSet set;
            try { set = q.remove(500); } catch (VMDisconnectedException d) { break; }
            if (set == null) {
                if (System.currentTimeMillis() > deadline) { timedOut = true; break; }
                continue;
            }
            for (Event e : set) {
                try {
                    if (e instanceof ClassPrepareEvent cpe) {
                        Method m = cpe.referenceType().methodsByName("main").get(0);
                        BreakpointRequest bp = erm.createBreakpointRequest(m.location());
                        bp.addThreadFilter(cpe.thread());
                        bp.enable();
                        cpr.disable();
                    } else if (e instanceof BreakpointEvent be) {
                        erm.deleteEventRequest(be.request());
                        steps.add(record(be.thread(), be.location()));
                        newStep(erm, be.thread());
                    } else if (e instanceof StepEvent se) {
                        erm.deleteEventRequest(se.request());
                        steps.add(record(se.thread(), se.location()));
                        if (steps.size() >= MAX_STEPS) { truncated = true; running = false; }
                        else newStep(erm, se.thread());
                    } else if (e instanceof ExceptionEvent ee) {
                        error = ee.exception().referenceType().name();
                        steps.add(record(ee.thread(), ee.location()));
                    } else if (e instanceof VMDeathEvent || e instanceof VMDisconnectEvent) {
                        running = false;
                    }
                } catch (VMDisconnectedException d) { running = false; }
                catch (IncompatibleThreadStateException | AbsentInformationException ex) { /* skip this step */ }
            }
            if (running) { try { drain(); set.resume(); } catch (VMDisconnectedException d) { running = false; } }
            if (System.currentTimeMillis() > deadline) { timedOut = true; running = false; }
        }

        try { Thread.sleep(80); drain(); } catch (Exception ignored) {}
        try { if (truncated || timedOut) vm.exit(0); } catch (Exception ignored) {}
        try { proc.waitFor(1, java.util.concurrent.TimeUnit.SECONDS); drain(); } catch (Exception ignored) {}
        proc.destroyForcibly();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("steps", steps);
        out.put("output", console.toString());
        out.put("truncated", truncated);
        out.put("timedOut", timedOut);
        out.put("error", error);
        out.put("maxSteps", MAX_STEPS);
        StringBuilder sb = new StringBuilder();
        json(out, sb);
        System.out.print(sb);
        System.out.flush();
        System.exit(0);
    }

    static void newStep(EventRequestManager erm, ThreadReference t) {
        StepRequest sr = erm.createStepRequest(t, StepRequest.STEP_LINE, StepRequest.STEP_INTO);
        for (String x : EXCL) sr.addClassExclusionFilter(x);
        sr.enable();
    }

    // ---------- state capture ----------
    static class Heap {
        final Map<Long, Object> objs = new LinkedHashMap<>();
        final Deque<ObjectReference> pending = new ArrayDeque<>();
        final Set<Long> seen = new HashSet<>();
        Object ref(ObjectReference o) {
            long id = o.uniqueID();
            if (seen.add(id) && seen.size() <= MAX_HEAP) pending.add(o);
            return Map.of("ref", id);
        }
    }

    static Map<String, Object> record(ThreadReference t, Location loc) throws Exception {
        drain();
        Map<String, Object> step = new LinkedHashMap<>();
        step.put("line", loc.lineNumber());
        try { step.put("file", loc.sourceName()); } catch (AbsentInformationException ignored) {}
        step.put("outLen", console.length());
        Heap h = new Heap();
        List<Object> frames = new ArrayList<>();
        List<StackFrame> fs = t.frames();
        for (int i = 0; i < fs.size() && frames.size() < MAX_FRAMES; i++) {
            StackFrame f = fs.get(i);
            Location l = f.location();
            if (isLib(l.declaringType().name())) continue;
            Map<String, Object> fr = new LinkedHashMap<>();
            fr.put("cls", l.declaringType().name());
            fr.put("method", l.method().name().equals("<init>") ? "constructor" : l.method().name());
            fr.put("line", l.lineNumber());
            ObjectReference th = null;
            try { th = f.thisObject(); } catch (Exception ignored) {}
            if (th != null) fr.put("this", h.ref(th));
            List<Object> locals = new ArrayList<>();
            try {
                List<LocalVariable> vars = f.visibleVariables();
                Map<LocalVariable, Value> vals = f.getValues(vars);
                for (LocalVariable v : vars) {
                    Map<String, Object> lv = new LinkedHashMap<>();
                    lv.put("name", v.name());
                    lv.put("type", v.typeName());
                    lv.put("arg", v.isArgument());
                    lv.put("val", ser(vals.get(v), h));
                    locals.add(lv);
                }
            } catch (AbsentInformationException ignored) {}
            fr.put("locals", locals);
            frames.add(fr);
        }
        step.put("frames", frames);

        List<Object> statics = new ArrayList<>();
        refreshUserClasses();
        for (ReferenceType rt : userClasses) {
            for (Field fld : rt.fields()) {
                if (!fld.isStatic() || fld.name().startsWith("$")) continue;
                try {
                    Map<String, Object> s = new LinkedHashMap<>();
                    s.put("cls", rt.name());
                    s.put("name", fld.name());
                    s.put("type", fld.typeName());
                    s.put("val", ser(rt.getValue(fld), h));
                    statics.add(s);
                } catch (Exception ignored) {}
            }
        }
        step.put("statics", statics);

        while (!h.pending.isEmpty()) {
            ObjectReference o = h.pending.poll();
            h.objs.put(o.uniqueID(), describe(o, h));
        }
        step.put("heap", h.objs);
        return step;
    }

    static void refreshUserClasses() {
        List<ReferenceType> all = vm.allClasses();
        if (all.size() == knownClassCount) return;
        knownClassCount = all.size();
        userClasses = new ArrayList<>();
        for (ReferenceType rt : all) {
            String n = rt.name();
            if (!isLib(n) && !n.contains("$$Lambda") && !n.startsWith("[") && rt.isPrepared()) userClasses.add(rt);
        }
    }

    static Object ser(Value v, Heap h) {
        if (v == null) return Map.of("n", 1);
        if (v instanceof CharValue c) return Map.of("p", "'" + c.charValue() + "'");
        if (v instanceof PrimitiveValue) return Map.of("p", v.toString());
        return h.ref((ObjectReference) v);
    }

    static String simple(String n) {
        if (n.startsWith("java.")) return n.substring(n.lastIndexOf('.') + 1);
        return n;
    }

    static Value fv(ObjectReference o, String name) {
        Field f = o.referenceType().fieldByName(name);
        return f == null ? null : o.getValue(f);
    }

    static Object describe(ObjectReference o, Heap h) {
        Map<String, Object> d = new LinkedHashMap<>();
        String cn = o.referenceType().name();
        d.put("cls", simple(cn));
        try {
            if (o instanceof StringReference s) {
                String v = s.value();
                d.put("kind", "string");
                d.put("value", v.length() > 80 ? v.substring(0, 80) + "…" : v);
            } else if (o instanceof ArrayReference a) {
                d.put("kind", "array");
                d.put("cls", simple(a.type().name()));
                d.put("len", a.length());
                List<Object> el = new ArrayList<>();
                for (Value v : a.getValues(0, Math.min(a.length(), MAX_ELEMS))) el.add(ser(v, h));
                d.put("elems", el);
            } else if (cn.matches("java\\.lang\\.(Integer|Long|Double|Float|Short|Byte|Boolean|Character)")) {
                d.put("kind", "boxed");
                d.put("value", ser(fv(o, "value"), h));
            } else if (cn.equals("java.util.ArrayList")) {
                d.put("kind", "list");
                int size = ((IntegerValue) fv(o, "size")).value();
                d.put("len", size);
                List<Object> el = new ArrayList<>();
                ArrayReference data = (ArrayReference) fv(o, "elementData");
                if (data != null && size > 0)
                    for (Value v : data.getValues(0, Math.min(size, MAX_ELEMS))) el.add(ser(v, h));
                d.put("elems", el);
            } else if (cn.equals("java.util.HashMap") || cn.equals("java.util.LinkedHashMap")
                    || cn.equals("java.util.TreeMap") && false) {
                d.put("kind", "map");
                d.put("len", ((IntegerValue) fv(o, "size")).value());
                d.put("entries", mapEntries(o, h));
            } else if (cn.equals("java.util.HashSet") || cn.equals("java.util.LinkedHashSet")) {
                d.put("kind", "set");
                ObjectReference m = (ObjectReference) fv(o, "map");
                d.put("len", ((IntegerValue) fv(m, "size")).value());
                List<Object> keys = new ArrayList<>();
                for (Object e : mapEntries(m, h)) keys.add(((Map<?, ?>) e).get("k"));
                d.put("elems", keys);
            } else if (cn.startsWith("java.") || cn.startsWith("jdk.") || cn.startsWith("sun.")) {
                d.put("kind", "lib");
            } else {
                d.put("kind", "object");
                List<Object> fields = new ArrayList<>();
                int cap = 24;
                for (Field f : o.referenceType().allFields()) {
                    if (f.isStatic() || fields.size() >= cap) continue;
                    Map<String, Object> fm = new LinkedHashMap<>();
                    fm.put("name", f.name());
                    fm.put("type", f.typeName());
                    fm.put("val", ser(o.getValue(f), h));
                    fields.add(fm);
                }
                d.put("fields", fields);
            }
        } catch (Exception ex) {
            d.put("kind", "object");
            d.put("fields", new ArrayList<>());
        }
        return d;
    }

    static List<Object> mapEntries(ObjectReference map, Heap h) {
        List<Object> out = new ArrayList<>();
        Value tv = fv(map, "table");
        if (!(tv instanceof ArrayReference table)) return out;
        for (Value b : table.getValues()) {
            ObjectReference n = (ObjectReference) b;
            int guard = 0;
            while (n != null && out.size() < MAX_ELEMS && guard++ < 64) {
                Map<String, Object> e = new LinkedHashMap<>();
                e.put("k", ser(fv(n, "key"), h));
                e.put("v", ser(fv(n, "value"), h));
                out.add(e);
                n = (ObjectReference) fv(n, "next");
            }
        }
        return out;
    }

    // ---------- tiny JSON writer ----------
    @SuppressWarnings("unchecked")
    static void json(Object o, StringBuilder sb) {
        if (o == null) sb.append("null");
        else if (o instanceof String s) {
            sb.append('"');
            for (int i = 0; i < s.length(); i++) {
                char c = s.charAt(i);
                switch (c) {
                    case '"' -> sb.append("\\\"");
                    case '\\' -> sb.append("\\\\");
                    case '\n' -> sb.append("\\n");
                    case '\r' -> sb.append("\\r");
                    case '\t' -> sb.append("\\t");
                    default -> { if (c < 0x20) sb.append(String.format("\\u%04x", (int) c)); else sb.append(c); }
                }
            }
            sb.append('"');
        } else if (o instanceof Number || o instanceof Boolean) sb.append(o);
        else if (o instanceof Map<?, ?> m) {
            sb.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> e : m.entrySet()) {
                if (!first) sb.append(',');
                first = false;
                json(String.valueOf(e.getKey()), sb);
                sb.append(':');
                json(e.getValue(), sb);
            }
            sb.append('}');
        } else if (o instanceof List<?> l) {
            sb.append('[');
            for (int i = 0; i < l.size(); i++) { if (i > 0) sb.append(','); json(l.get(i), sb); }
            sb.append(']');
        } else json(String.valueOf(o), sb);
    }
}
