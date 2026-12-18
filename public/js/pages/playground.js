import { h, $, api, store, toast, handoff, progress, takeHandoff } from '../dom.js';
import { createEditor, JAVA_TEMPLATES } from '../editor.js';
import { splitter, showRun, spinner } from '../ui.js';

export async function mount(view) {
  const incoming = takeHandoff('playground');
  const saved = store.get('playground', { files: [{ name: 'Main.java', content: JAVA_TEMPLATES['Hello World'] }], active: 0, stdin: '' });
  const st = incoming ? { files: incoming.files, active: 0, stdin: incoming.stdin || '' } : saved;
  let editor, running = false;

  const tabs = h('div', { class: 'file-tabs', role: 'tablist' });
  const host = h('div', { class: 'editor-host' });
  const stdin = h('textarea', { class: 'stdin', placeholder: 'Program input (stdin). Each line is read by Scanner / BufferedReader.', 'aria-label': 'Standard input', spellcheck: 'false' });
  stdin.value = st.stdin || '';
  const consoleEl = h('div', { class: 'console', 'aria-live': 'polite' }, h('pre', { class: 'out muted' }, 'Run your program to see its output here.'));
  const runBtn = h('button', { class: 'btn primary', type: 'button', onclick: run }, 'Run  (Ctrl+Enter)');
  const tplSel = h('select', { 'aria-label': 'Sample templates', onchange: e => { if (!e.target.value) return; if (!confirm('Replace the current file with this sample?')) { e.target.value = ''; return; } cur().content = JAVA_TEMPLATES[e.target.value]; editor.set(cur().content); persist(); e.target.value = ''; } },
    h('option', { value: '' }, 'Sample templates…'), ...Object.keys(JAVA_TEMPLATES).map(k => h('option', { value: k }, k)));

  const cur = () => st.files[st.active];
  const persist = () => store.set('playground', { files: st.files, active: st.active, stdin: stdin.value });
  stdin.addEventListener('input', persist);

  function renderTabs() {
    tabs.replaceChildren(...st.files.map((f, i) => h('button', { class: 'ftab' + (i === st.active ? ' on' : ''), role: 'tab', 'aria-selected': i === st.active, type: 'button',
      onclick: () => { cur().content = editor.get(); st.active = i; editor.set(cur().content); renderTabs(); persist(); },
      ondblclick: () => rename(i) }, f.name,
      st.files.length > 1 ? h('span', { class: 'x', title: 'Close file', onclick: ev => { ev.stopPropagation(); remove(i); } }, '×') : null)),
      h('button', { class: 'ftab add', type: 'button', title: 'Add a Java file', onclick: add }, '+'));
  }
  function validName(n) { return /^[A-Za-z_][A-Za-z0-9_]*\.java$/.test(n); }
  function add() {
    const n = prompt('New file name (for example Helper.java):', 'Helper.java');
    if (!n) return;
    if (!validName(n) || st.files.some(f => f.name === n)) return toast('Use a unique name like Helper.java', 'err');
    cur().content = editor.get();
    st.files.push({ name: n, content: `public class ${n.replace('.java', '')} {\n    \n}\n` }); st.active = st.files.length - 1;
    editor.set(cur().content); renderTabs(); persist();
  }
  function rename(i) {
    const n = prompt('Rename file:', st.files[i].name);
    if (!n || n === st.files[i].name) return;
    if (!validName(n) || st.files.some(f => f.name === n)) return toast('Use a unique name like Helper.java', 'err');
    st.files[i].name = n; renderTabs(); persist();
  }
  function remove(i) {
    if (!confirm(`Delete ${st.files[i].name}?`)) return;
    cur().content = editor.get(); st.files.splice(i, 1); st.active = Math.max(0, Math.min(st.active, st.files.length - 1));
    editor.set(cur().content); renderTabs(); persist();
  }

  async function run() {
    if (running) return;
    cur().content = editor.get(); persist();
    running = true; runBtn.disabled = true;
    consoleEl.replaceChildren(spinner('Compiling and running…'));
    try {
      const r = await api('/run', { files: st.files, stdin: stdin.value });
      showRun(consoleEl, r); progress.bump('runs');
    } catch (e) { consoleEl.replaceChildren(h('pre', { class: 'out err' }, e.message)); }
    running = false; runBtn.disabled = false;
  }

  const split = h('div', { class: 'ide' });
  const left = h('section', { class: 'panel ide-editor', 'aria-label': 'Editor' }, tabs, host);
  const right = h('section', { class: 'ide-io' },
    h('div', { class: 'panel io-in' }, h('div', { class: 'panel-h' }, 'Input'), stdin),
    h('div', { class: 'panel io-out' }, h('div', { class: 'panel-h' }, 'Console output', h('button', { class: 'btn ghost small', type: 'button', onclick: () => consoleEl.replaceChildren(h('pre', { class: 'out muted' }, 'Console cleared.')) }, 'Clear')), consoleEl));
  split.append(left, splitter(split, '--left', { axis: 'x', min: 320, max: 1200, initial: Math.round(Math.min(760, innerWidth * 0.52)) }), right);

  view.append(
    h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Java Playground'), h('p', { class: 'sub' }, 'Java 21 · compile and run in an isolated sandbox · multiple files supported')),
      h('div', { class: 'toolbar' }, tplSel, runBtn,
        h('button', { class: 'btn', type: 'button', onclick: () => { cur().content = editor.get(); handoff('visualizer', { files: st.files, stdin: stdin.value }); location.hash = '#/visualizer'; } }, 'Visualize'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => editor.format() }, 'Format'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { if (confirm('Reset the playground to a fresh Hello World program?')) { st.files = [{ name: 'Main.java', content: JAVA_TEMPLATES['Hello World'] }]; st.active = 0; stdin.value = ''; editor.set(cur().content); renderTabs(); persist(); } } }, 'Reset'))),
    split);

  editor = await createEditor(host, { value: cur().content, onRun: run });
  editor.onChange(v => { cur().content = v; persist(); });
  renderTabs();
  return () => { persist(); editor.dispose(); };
}
