import { h, store, toast, api } from '../dom.js';
import { createEditor } from '../editor.js';
import { createPlayer } from '../player.js';
import { spinner } from '../ui.js';
import { highlightJava, valueNode, frameLabel, requestTrace } from '../trace-render.js';

const PRESETS = {
  'Sum of 1 to n: loop vs formula': { stdin: '50', a: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        int total = 0;\n        for (int i = 1; i <= n; i++) {\n            total += i;\n        }\n        System.out.println(total);\n    }\n}\n`, b: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        int total = n * (n + 1) / 2;\n        System.out.println(total);\n    }\n}\n` },
  'Fibonacci: recursion vs loop': { stdin: '9', a: `import java.util.*;\n\npublic class Main {\n    static int fib(int n) {\n        if (n <= 1) return n;\n        return fib(n - 1) + fib(n - 2);\n    }\n\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        System.out.println(fib(n));\n    }\n}\n`, b: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        int a = 0, b = 1;\n        for (int i = 0; i < n; i++) {\n            int next = a + b;\n            a = b;\n            b = next;\n        }\n        System.out.println(a);\n    }\n}\n` },
  'Pair sum: brute force vs HashMap': { stdin: '8\n3 9 14 2 7 11 5 20\n25', a: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = sc.nextInt();\n        int target = sc.nextInt();\n        for (int j = 0; j < n; j++) {\n            for (int i = 0; i < j; i++) {\n                if (a[i] + a[j] == target) {\n                    System.out.println(i + " " + j);\n                    return;\n                }\n            }\n        }\n        System.out.println(-1);\n    }\n}\n`, b: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = sc.nextInt();\n        int target = sc.nextInt();\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int j = 0; j < n; j++) {\n            Integer i = seen.get(target - a[j]);\n            if (i != null) {\n                System.out.println(i + " " + j);\n                return;\n            }\n            seen.putIfAbsent(a[j], j);\n        }\n        System.out.println(-1);\n    }\n}\n` }
};

export async function mount(view) {
  const keys = Object.keys(PRESETS), saved = store.get('compare', { a: PRESETS[keys[0]].a, b: PRESETS[keys[0]].b, stdin: PRESETS[keys[0]].stdin });
  let edA, edB, player = null;
  const hostA = h('div', { class: 'editor-host short' }), hostB = h('div', { class: 'editor-host short' });
  const stdin = h('textarea', { class: 'stdin small', 'aria-label': 'Shared input', spellcheck: 'false', placeholder: 'Input given to both programs' }); stdin.value = saved.stdin;
  const out = h('div', {}), status = h('span', { class: 'status-inline' });
  const run = h('button', { class: 'btn primary', type: 'button', onclick: go }, 'Compare the two programs');
  const tpl = h('select', { 'aria-label': 'Example comparisons', onchange: e => { const p = PRESETS[e.target.value]; if (!p) return; edA.set(p.a); edB.set(p.b); stdin.value = p.stdin; e.target.value = ''; } }, h('option', { value: '' }, 'Example comparisons…'), ...keys.map(k => h('option', { value: k }, k)));

  const metrics = t => ({ lines: t.steps.length, depth: Math.max(1, ...t.steps.map(s => s.frames.length)), heap: Math.max(0, ...t.steps.map(s => Object.keys(s.heap).length)), output: t.output.trim(), trunc: t.truncated });

  async function go() {
    store.set('compare', { a: edA.get(), b: edB.get(), stdin: stdin.value }); player?.destroy(); player = null;
    run.disabled = true; status.replaceChildren(spinner('Tracing both programs…')); out.replaceChildren();
    const files = s => [{ name: 'Main.java', content: s }];
    const [ra, rb] = await Promise.allSettled([requestTrace(files(edA.get()), stdin.value), requestTrace(files(edB.get()), stdin.value)]);
    status.replaceChildren(); run.disabled = false;
    if (ra.status === 'rejected' || rb.status === 'rejected') return out.replaceChildren(...[['A', ra], ['B', rb]].filter(([, r]) => r.status === 'rejected').map(([n, r]) => h('div', {}, h('h4', {}, `Program ${n} could not run`), h('pre', { class: 'out err boxed' }, r.reason.message))));
    show(ra.value, rb.value);
  }

  function side(name, t) {
    const code = h('div', { class: 'codebox small' }), lines = [], vars = h('div', { class: 'vars' }), con = h('pre', { class: 'out console-mini' }), pos = h('span', { class: 'muted' });
    t.source[0].content.split('\n').forEach((l, i) => { const r = h('div', { class: 'ln' }, h('span', { class: 'gut' }, i + 1), h('code', { html: highlightJava(l) || ' ' })); lines[i + 1] = r; code.append(r); });
    const el = h('section', { class: 'panel' }, h('div', { class: 'panel-h' }, `Program ${name}`, pos), code, h('div', { class: 'panel-h' }, 'Variables'), vars, h('div', { class: 'panel-h' }, 'Console'), con);
    return { el, render(i) {
      const k = Math.min(i, t.steps.length - 1), s = t.steps[k], fin = i > t.steps.length - 1;
      lines.forEach(r => r?.classList.remove('cur')); if (!fin) { lines[s.line]?.classList.add('cur'); lines[s.line]?.scrollIntoView({ block: 'nearest' }); }
      pos.textContent = fin ? 'finished' : `step ${k + 1} of ${t.steps.length}`;
      const top = s.frames[0], tb = h('table', { class: 'vt' }, h('tbody', {}));
      (top?.locals || []).forEach(l => tb.firstChild.append(h('tr', {}, h('td', { class: 'nm' }, l.name), h('td', {}, valueNode(l.val, s.heap)))));
      vars.replaceChildren(fin ? h('p', { class: 'muted' }, 'Program has ended.') : tb); con.textContent = t.output.slice(0, fin ? t.output.length : s.outLen) || '(no output yet)'; } };
  }

  function show(ta, tb) {
    const ma = metrics(ta), mb = metrics(tb);
    const row = (label, key, hint) => { const a = ma[key], b = mb[key], max = Math.max(a, b, 1), win = a === b ? '' : a < b ? 'A' : 'B';
      return h('tr', {}, h('th', {}, label, h('small', { class: 'muted' }, hint)), h('td', {}, h('div', { class: 'mbar' + (win === 'A' ? ' win' : '') }, h('i', { style: { width: a / max * 100 + '%' } }), h('b', {}, a))), h('td', {}, h('div', { class: 'mbar' + (win === 'B' ? ' win' : '') }, h('i', { style: { width: b / max * 100 + '%' } }), h('b', {}, b))), h('td', { class: 'okc' }, win ? `Program ${win} is lighter` : 'Tie')); };
    const same = ma.output === mb.output;
    const sa = side('A', ta), sb = side('B', tb), total = Math.max(ta.steps.length, tb.steps.length);
    player = createPlayer({ total, onChange: i => { sa.render(i); sb.render(i); } });
    out.replaceChildren(
      h('div', { class: 'panel pad' }, h('h3', {}, 'Results'),
        h('p', { class: same ? 'okc' : 'errc' }, same ? `Both programs print the same output: ${ma.output.split('\n')[0].slice(0, 60) || '(nothing)'}` : 'The programs print different output, so they are not solving the same problem yet.'),
        h('table', { class: 'cx full cmp' }, h('thead', {}, h('tr', {}, h('th', {}, 'Measure'), h('th', {}, 'Program A'), h('th', {}, 'Program B'), h('th', {}, 'Verdict'))), h('tbody', {}, row('Lines executed', 'lines', 'how much work was done'), row('Deepest call stack', 'depth', 'how many methods were nested'), row('Most heap objects alive', 'heap', 'memory pressure'))),
        (ma.trunc || mb.trunc) ? h('p', { class: 'note warnb' }, 'One trace reached the 1,200 line limit, so its real total is higher than shown. Use a smaller input for exact numbers.') : null,
        h('p', { class: 'note' }, 'Lines executed is a reliable stand-in for running time because it does not change from run to run, unlike a stopwatch. Try a bigger input to watch the gap grow.')),
      h('p', { class: 'muted' }, 'Step through both programs together. The shorter one shows "finished" when it ends.'), player.el, h('div', { class: 'twocol' }, sa.el, sb.el));
    sa.render(0); sb.render(0);
  }

  view.append(h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Compare Programs'), h('p', { class: 'sub' }, 'Write two solutions to the same problem and watch them run side by side.')), h('div', { class: 'toolbar' }, tpl, run, status)),
    h('div', { class: 'twocol' }, h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Program A'), hostA), h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Program B'), hostB)),
    h('div', { class: 'panel stdin-panel' }, h('div', { class: 'panel-h' }, 'Input given to both programs'), stdin), out);
  [edA, edB] = await Promise.all([createEditor(hostA, { value: saved.a, onRun: go }), createEditor(hostB, { value: saved.b, onRun: go })]);
  return () => { player?.destroy(); edA?.dispose(); edB?.dispose(); };
}
