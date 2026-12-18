import { h, store } from '../dom.js';
import { createEditor } from '../editor.js';
import { createPlayer } from '../player.js';
import { spinner } from '../ui.js';
import { valueNode, heapCard, frameLabel, requestTrace, diffSteps, wirePointers } from '../trace-render.js';

const EXAMPLES = {
  'Objects and references': `public class Main {
    static class Person {
        String name;
        int age;
        Person(String name, int age) { this.name = name; this.age = age; }
    }

    public static void main(String[] args) {
        Person a = new Person("Asha", 20);
        Person b = a;          // b points to the same object
        b.age = 21;
        Person c = new Person("Ravi", 22);
        a = c;                 // a now points to Ravi
        System.out.println(b.name + " " + b.age);
    }
}
`,
  'Recursive call stack': `public class Main {
    static int sumTo(int n) {
        if (n == 0) return 0;
        return n + sumTo(n - 1);
    }

    public static void main(String[] args) {
        int total = sumTo(3);
        System.out.println(total);
    }
}
`,
  'Arrays and static fields': `public class Main {
    static int calls = 0;

    static void bump(int[] data, int x) {
        x = x + 100;          // changes only the copy
        data[0] = data[0] + 100;   // changes the shared array
        calls++;
    }

    public static void main(String[] args) {
        int[] nums = {1, 2, 3};
        int x = 5;
        bump(nums, x);
        System.out.println(nums[0] + " " + x + " " + calls);
    }
}
`,
  'Collections on the heap': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>();
        names.add("Meena");
        names.add("Karan");
        Map<String, Integer> age = new HashMap<>();
        age.put("Meena", 19);
        age.put("Karan", 23);
        String first = names.get(0);
        System.out.println(first + " " + age.get(first));
    }
}
`
};

export async function mount(view) {
  let editor, player, trace;
  const keys = Object.keys(EXAMPLES);
  const saved = store.get('memory', { code: EXAMPLES[keys[0]] });
  const host = h('div', { class: 'editor-host short' });
  const out = h('div', {});
  const status = h('span', { class: 'status-inline' });
  const tpl = h('select', { 'aria-label': 'Memory examples', onchange: e => { if (e.target.value) { editor.set(EXAMPLES[e.target.value]); e.target.value = ''; } } },
    h('option', { value: '' }, 'Examples…'), ...keys.map(k => h('option', { value: k }, k)));
  const btn = h('button', { class: 'btn primary', type: 'button', onclick: go }, 'Trace memory');

  async function go() {
    const code = editor.get(); store.set('memory', { code });
    btn.disabled = true; status.replaceChildren(spinner('Tracing…')); out.replaceChildren();
    try { trace = await requestTrace([{ name: 'Main.java', content: code }], ''); status.replaceChildren(); draw(); }
    catch (e) { status.replaceChildren(); out.replaceChildren(h('pre', { class: 'out err boxed' }, e.message)); }
    btn.disabled = false;
  }

  function draw() {
    player?.destroy();
    const steps = trace.steps;
    if (!steps.length) return out.replaceChildren(h('p', { class: 'muted' }, 'No lines were executed.'));
    const lineInfo = h('div', { class: 'now' });
    const stackCol = h('div', { class: 'mcol' }), heapCol = h('div', { class: 'mcol' }), staticCol = h('div', { class: 'mcol' });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'arrows'); svg.setAttribute('aria-hidden', 'true');
    const mem = h('div', { class: 'mem' }, svg,
      h('section', { class: 'mpanel' }, h('h3', {}, 'Stack'), stackCol),
      h('section', { class: 'mpanel' }, h('h3', {}, 'Heap'), heapCol),
      h('section', { class: 'mpanel' }, h('h3', {}, 'Static area'), staticCol));
    const code = h('pre', { class: 'out console-mini' });
    const src = editor.get().split('\n');

    function arrows() {
      svg.replaceChildren();
      const box = mem.getBoundingClientRect();
      svg.setAttribute('width', mem.scrollWidth); svg.setAttribute('height', mem.scrollHeight);
      const defs = document.createElementNS(svg.namespaceURI, 'defs');
      defs.innerHTML = '<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker>';
      svg.append(defs);
      mem.querySelectorAll('.ptr[data-ref]').forEach(p => {
        const card = mem.querySelector(`.heap-card[data-id="${p.dataset.ref}"]`);
        if (!card || card.contains(p)) return;
        const a = p.getBoundingClientRect(), b = card.getBoundingClientRect();
        const x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top;
        const toLeft = b.left >= a.right - 4;
        const x2 = (toLeft ? b.left : b.right) - box.left, y2 = b.top + Math.min(18, b.height / 2) - box.top;
        const dx = Math.max(40, Math.abs(x2 - x1) / 2);
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', `M${x1},${y1} C${x1 + dx},${y1} ${x2 + (toLeft ? -dx : dx)},${y2} ${x2},${y2}`);
        path.setAttribute('class', 'arrow-path'); path.setAttribute('marker-end', 'url(#ah)');
        svg.append(path);
      });
    }

    function render(i) {
      const s = steps[i], d = diffSteps(i ? steps[i - 1] : null, s);
      lineInfo.replaceChildren(h('span', { class: 'lbl' }, `Line ${s.line}`), h('code', {}, (src[s.line - 1] || '').trim()));
      stackCol.replaceChildren(...s.frames.map((f, fi) => h('div', { class: 'frame' + (fi === 0 ? ' top' : '') },
        h('div', { class: 'fh' }, frameLabel(f)),
        ...(f.this ? [h('div', { class: 'kv' }, h('span', { class: 'fname' }, 'this'), valueNode(f.this, s.heap))] : []),
        ...f.locals.map(l => h('div', { class: 'kv' + (d.vars.has(`${s.frames.length - 1 - fi}|${f.method}|${l.name}`) ? ' chg' : '') }, h('span', { class: 'fname' }, l.name), valueNode(l.val, s.heap, { inlineStrings: false })))
      )));
      if (!s.frames.length) stackCol.append(h('p', { class: 'muted' }, 'Stack is empty.'));
      const ids = Object.keys(s.heap);
      heapCol.replaceChildren(...ids.map(id => { const c = heapCard(id, s.heap[id], s.heap); if (d.heap.has(id)) c.classList.add('chg'); return c; }));
      if (!ids.length) heapCol.append(h('p', { class: 'muted' }, 'No objects yet.'));
      staticCol.replaceChildren(...(s.statics.length ? s.statics.map(x => h('div', { class: 'kv' + (d.vars.has('S|' + x.cls + '.' + x.name) ? ' chg' : '') }, h('span', { class: 'fname' }, x.cls + '.' + x.name), valueNode(x.val, s.heap))) : [h('p', { class: 'muted' }, 'No static fields.')]));
      code.textContent = trace.output.slice(0, s.outLen) || '(no output yet)';
      requestAnimationFrame(arrows);
    }
    player = createPlayer({ total: steps.length, onChange: render });
    wirePointers(mem);
    window.addEventListener('resize', arrows);
    out.replaceChildren(player.el, lineInfo, mem,
      h('section', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Console'), code),
      h('p', { class: 'note' }, 'This is a conceptual diagram of JVM memory built from real values captured during your run. Real JVMs may place objects, strings and class data differently, so treat it as a mental model, not a memory dump.'));
    render(0);
  }

  view.append(
    h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Memory Visualizer'), h('p', { class: 'sub' }, 'Watch stack frames, heap objects, references, static fields and recursion change line by line.')),
      h('div', { class: 'toolbar' }, tpl, btn, status)),
    h('div', { class: 'panel' }, host), out);
  editor = await createEditor(host, { value: saved.code, onRun: go });
  return () => { player?.destroy(); editor?.dispose(); };
}
