import { h, api, store, toast, handoff, progress } from '../dom.js';
import { createEditor } from '../editor.js';
import { splitter, spinner, badge, showRun } from '../ui.js';
import { highlightJava } from '../trace-render.js';
import { hintBox } from '../help.js';

const code = src => h('pre', { class: 'codeblock' }, h('code', { html: src.split('\n').map(highlightJava).join('\n') }));

function buildProgram(starter, snippet) {
  if (/do not submit/.test(snippet)) return null;
  if (/^static /.test(snippet.trim())) return null;
  return starter.replace(/^.*\/\/ TODO.*$/m, snippet.split('\n').map(l => '        ' + l).join('\n'));
}

export async function mount(view, { parts }) {
  const id = parts[0];
  if (id) return workspace(view, id);
  return library(view);
}

// ---------------------------------------------------------------- library
async function library(view) {
  const list = await api('/problems');
  const solved = progress.all().solved;
  let diff = 'All', topic = 'All', status = 'All', q = '';
  const body = h('div', {});
  const topics = [...new Set(list.map(p => p.topic))].sort();
  const mk = (label, opts, set) => h('label', { class: 'field' }, h('span', {}, label), h('select', { onchange: e => { set(e.target.value); draw(); } }, ...opts.map(o => h('option', {}, o))));
  function draw() {
    const rows = list.filter(p => (diff === 'All' || p.difficulty === diff) && (topic === 'All' || p.topic === topic) && (status === 'All' || (status === 'Solved') === !!solved[p.id]) && (!q || (p.title + p.tags.join(' ')).toLowerCase().includes(q)));
    body.replaceChildren(rows.length ? h('table', { class: 'ptable' }, h('thead', {}, h('tr', {}, h('th', {}, 'Status'), h('th', {}, 'Title'), h('th', {}, 'Topic'), h('th', {}, 'Difficulty'))),
      h('tbody', {}, rows.map(p => h('tr', {}, h('td', {}, solved[p.id] ? h('span', { class: 'okc', title: 'Solved' }, '✓ Solved') : h('span', { class: 'muted' }, '—')),
        h('td', {}, h('a', { href: '#/problems/' + p.id }, p.title)), h('td', {}, p.tags.join(', ')), h('td', {}, badge(p.difficulty)))))) : h('p', { class: 'muted' }, 'No problems match these filters.'));
  }
  view.append(h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Problem Solving'), h('p', { class: 'sub' }, `${list.length} original problems. Solutions run in Java 21 against hidden test cases.`))),
    h('div', { class: 'controls' }, mk('Difficulty', ['All', 'Easy', 'Medium', 'Hard'], v => { diff = v; }), mk('Topic', ['All', ...topics], v => { topic = v; }), mk('Status', ['All', 'Solved', 'Unsolved'], v => { status = v; }),
      h('input', { type: 'search', placeholder: 'Search problems…', 'aria-label': 'Search problems', oninput: e => { q = e.target.value.toLowerCase(); draw(); } })), body,
    h('p', { class: 'note' }, 'These problems are original to JAVA VISION. This platform is not affiliated with LeetCode or any other coding site.'));
  draw();
}

// ---------------------------------------------------------------- workspace
async function workspace(view, id) {
  let p;
  try { p = await api('/problems/' + id); } catch (e) { view.append(h('div', { class: 'empty' }, h('h2', {}, 'Problem not found'), h('a', { href: '#/problems' }, '← Back to problems'))); return; }
  const key = 'sol:' + id;
  let editor, tab = 'problem', busy = false;
  const left = h('section', { class: 'panel prob-left' }), tabs = h('div', { class: 'tabs small', role: 'tablist' }), pane = h('div', { class: 'prob-pane' });
  const results = h('div', { class: 'results' }, h('p', { class: 'muted' }, 'Run the samples or submit to see results.'));
  const stdin = h('textarea', { class: 'stdin small', placeholder: 'Custom input for "Run with input"', 'aria-label': 'Custom input', spellcheck: 'false' }); stdin.value = p.examples[0].input;
  const host = h('div', { class: 'editor-host' });
  const solved = !!progress.all().solved[id];

  const TABS = [['problem', 'Problem'], ['learn', 'Learn'], ['compare', 'Compare'], ['debug', 'Debug']];
  function drawTabs() { tabs.replaceChildren(...TABS.map(([k, t]) => h('button', { class: 'tab' + (k === tab ? ' on' : ''), role: 'tab', 'aria-selected': k === tab, type: 'button', onclick: () => { tab = k; drawTabs(); drawPane(); } }, t))); }
  const visualize = (src, input) => { handoff('visualizer', { files: [{ name: 'Main.java', content: src }], stdin: input }); location.hash = '#/visualizer'; };

  function drawPane() {
    if (tab === 'problem') pane.replaceChildren(h('div', { class: 'meta' }, badge(p.difficulty), ...p.tags.map(t => h('span', { class: 'tagpill' }, t))), h('p', { html: p.statement }),
      h('h4', {}, 'Input'), h('p', {}, p.inputFormat), h('h4', {}, 'Output'), h('p', {}, p.outputFormat), h('h4', {}, 'Constraints'), h('ul', {}, p.constraints.map(c => h('li', {}, c))),
      h('h4', {}, 'Examples'), ...p.examples.map((e, i) => h('div', { class: 'example' }, h('b', {}, 'Example ' + (i + 1)), h('div', { class: 'io' }, h('div', {}, h('span', { class: 'muted' }, 'Input'), h('pre', {}, e.input)), h('div', {}, h('span', { class: 'muted' }, 'Output'), h('pre', {}, e.output))))),
      h('h4', {}, 'Related problems'), h('div', { class: 'chips' }, p.related.map(r => h('a', { class: 'chip', href: '#/problems/' + r }, r.replace(/-/g, ' ')))));
    if (tab === 'learn') pane.replaceChildren(h('p', { class: 'muted' }, 'Read the approaches, then visualize each on the first example to watch it execute.'),
      ...p.approaches.map((a, i) => { const prog = buildProgram(p.starter, a.code); return h('div', { class: 'approach' }, h('h4', {}, `${i + 1}. ${a.name}`), h('p', {}, a.summary), h('p', { class: 'muted' }, `Time ${a.time} · Space ${a.space}`), code(a.code),
        prog ? h('button', { class: 'btn small', type: 'button', onclick: () => visualize(prog, p.examples[0].input) }, 'Visualize this approach on Example 1') : null); }));
    if (tab === 'compare') pane.replaceChildren(h('p', { class: 'muted' }, 'Compare how the approaches differ in cost. Visualize each on the same input to see how many lines each executes.'),
      h('table', { class: 'cx full' }, h('thead', {}, h('tr', {}, h('th', {}, 'Approach'), h('th', {}, 'Time'), h('th', {}, 'Space'))), h('tbody', {}, p.approaches.map(a => h('tr', {}, h('td', {}, a.name), h('td', {}, a.time), h('td', {}, a.space))))),
      h('div', { class: 'compare' }, p.approaches.map(a => h('div', {}, h('b', {}, a.name), code(a.code)))));
    if (tab === 'debug') pane.replaceChildren(h('p', {}, 'Step through your own solution with the real JVM tracer. Choose an input and open it in the visualizer.'),
      h('div', { class: 'toolbar left' }, ...p.examples.map((e, i) => h('button', { class: 'btn', type: 'button', onclick: () => visualize(editor.get(), e.input) }, 'Debug with Example ' + (i + 1))), h('button', { class: 'btn', type: 'button', onclick: () => visualize(editor.get(), stdin.value) }, 'Debug with custom input')),
      h('p', { class: 'note' }, 'The visualizer records up to 1,200 executed lines, so debug with small inputs.'));
  }

  async function judge(mode) {
    if (busy) return; busy = true; results.replaceChildren(spinner(mode === 'samples' ? 'Running the examples…' : 'Judging against all test cases…'));
    progress.attempt(id);
    try {
      const r = await api('/judge', { problemId: id, code: editor.get(), mode });
      if (r.compileOutput) { results.replaceChildren(h('div', { class: 'verdict err' }, r.verdict), h('pre', { class: 'out err boxed' }, r.compileOutput), hintBox(r.compileOutput)); }
      else {
        const ok = r.verdict === 'Accepted';
        if (ok && mode === 'all') { progress.solve(id); toast('Accepted! Problem marked as solved.', 'ok'); }
        results.replaceChildren(h('div', { class: 'verdict ' + (ok ? 'ok' : 'err') }, mode === 'samples' && ok ? 'Examples passed' : r.verdict), h('p', { class: 'muted' }, `${r.passed} of ${r.total} test cases passed · slowest run ${r.maxMs} ms`),
          h('div', { class: 'cases' }, r.results.map(t => h('details', { class: 'case ' + (t.status === 'Passed' ? 'ok' : 'err'), open: t.status !== 'Passed' && !!t.input }, h('summary', {}, `Test ${t.n}${t.sample ? ' (example)' : ' (hidden)'} · ${t.status} · ${t.ms} ms`),
            t.input ? h('div', { class: 'io3' }, h('div', {}, h('span', { class: 'muted' }, 'Input'), h('pre', {}, t.input)), h('div', {}, h('span', { class: 'muted' }, 'Expected'), h('pre', {}, t.expected)), h('div', {}, h('span', { class: 'muted' }, 'Your output'), h('pre', {}, t.actual || '(nothing)'))) : null, t.stderr ? h('pre', { class: 'out err' }, t.stderr) : null, t.stderr ? hintBox(t.stderr) : null))));
      }
    } catch (e) { results.replaceChildren(h('pre', { class: 'out err boxed' }, e.message)); }
    busy = false;
  }
  async function custom() {
    if (busy) return; busy = true; results.replaceChildren(spinner('Running…'));
    try { const r = await api('/run', { code: editor.get(), stdin: stdin.value }); const box = h('div', { class: 'console' }); showRun(box, r); results.replaceChildren(box); progress.bump('runs'); } catch (e) { results.replaceChildren(h('pre', { class: 'out err boxed' }, e.message)); }
    busy = false;
  }

  left.append(h('a', { class: 'back', href: '#/problems' }, '← All problems'), h('h2', {}, p.title, solved ? h('span', { class: 'okc small' }, ' ✓ solved') : null), tabs, pane);
  const right = h('section', { class: 'prob-right' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Main.java', h('span', { class: 'toolbar' }, h('button', { class: 'btn small', type: 'button', onclick: () => { if (confirm('Reset to the starter code?')) { editor.set(p.starter); } } }, 'Reset'), h('button', { class: 'btn small', type: 'button', onclick: () => judge('samples') }, 'Run examples'), h('button', { class: 'btn small', type: 'button', onclick: custom }, 'Run with input'), h('button', { class: 'btn small primary', type: 'button', onclick: () => judge('all') }, 'Submit'))), host),
    h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Custom input'), stdin), h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Results'), results));
  const ws = h('div', { class: 'ide prob' }); ws.append(left, splitter(ws, '--left', { axis: 'x', min: 300, max: 800, initial: Math.round(Math.min(520, innerWidth * 0.4)) }), right);
  view.append(ws);
  drawTabs(); drawPane();
  editor = await createEditor(host, { value: store.get(key, p.starter), onRun: () => judge('samples') });
  editor.onChange(v => store.set(key, v));
  return () => editor.dispose();
}
