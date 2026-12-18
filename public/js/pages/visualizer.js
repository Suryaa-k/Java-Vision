import { h, $, store, toast, takeHandoff } from '../dom.js';
import { createEditor, JAVA_TEMPLATES } from '../editor.js';
import { createPlayer } from '../player.js';
import { splitter, spinner } from '../ui.js';
import { highlightJava, valueNode, valueText, heapCard, wirePointers, frameLabel, requestTrace, diffSteps } from '../trace-render.js';

export async function mount(view) {
  const incoming = takeHandoff('visualizer');
  const saved = store.get('visualizer', { code: JAVA_TEMPLATES['Variables and arithmetic'], stdin: '' });
  let files = incoming ? incoming.files : [{ name: 'Main.java', content: saved.code }];
  let stdinText = incoming ? incoming.stdin || '' : saved.stdin;
  let editor, player, trace, breakpoints = new Set(), activeFile = null, predict = false, score = { right: 0, total: 0 }, awaiting = false;
  const root = h('div', {});
  view.append(root);

  // ---------------- edit mode ----------------
  async function showEdit(message) {
    player?.destroy(); player = null; editor?.dispose();
    const host = h('div', { class: 'editor-host tall' });
    const stdin = h('textarea', { class: 'stdin small', placeholder: 'Optional program input (stdin)', 'aria-label': 'Standard input', spellcheck: 'false' }); stdin.value = stdinText;
    const err = h('pre', { class: 'out err boxed', hidden: !message }, message || '');
    const multi = files.length > 1;
    const go = async () => {
      files[0].content = editor.get(); if (!multi) store.set('visualizer', { code: files[0].content, stdin: stdin.value });
      stdinText = stdin.value; err.hidden = true;
      btn.disabled = true; status.replaceChildren(spinner('Tracing the program with the JVM…'));
      try { trace = await requestTrace(files, stdinText); showInspect(); }
      catch (e) { err.textContent = e.message; err.hidden = false; status.replaceChildren(); btn.disabled = false; }
    };
    const btn = h('button', { class: 'btn primary', type: 'button', onclick: go }, 'Start visualization');
    const status = h('span', { class: 'status-inline' });
    const tpl = h('select', { 'aria-label': 'Sample programs', onchange: e => { if (e.target.value) { files = [{ name: 'Main.java', content: JAVA_TEMPLATES[e.target.value] }]; editor.set(files[0].content); e.target.value = ''; } } },
      h('option', { value: '' }, 'Sample programs…'), ...Object.keys(JAVA_TEMPLATES).map(k => h('option', { value: k }, k)));
    root.replaceChildren(
      h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Code Visualizer'), h('p', { class: 'sub' }, 'Runs your program under the JVM debugger and records every line: real variables, stack frames and heap objects.')),
        h('div', { class: 'toolbar' }, tpl, btn)),
      ...(multi ? [h('p', { class: 'note' }, `Tracing ${files.length} files. The first file is shown for editing.`)] : []),
      err, h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, files[0].name, status), host),
      h('div', { class: 'panel stdin-panel' }, h('div', { class: 'panel-h' }, 'Input (stdin)'), stdin),
      h('p', { class: 'note' }, 'Limits: up to 1,200 executed lines, 20 seconds, 96 MB of heap. Library calls such as println run at full speed and are not stepped into.'));
    editor = await createEditor(host, { value: files[0].content, onRun: go });
    editor.onChange(v => { files[0].content = v; });
  }

  // ---------------- inspect mode ----------------
  function showInspect() {
    editor?.dispose(); editor = null;
    const steps = trace.steps;
    const srcFiles = trace.source;
    if (!steps.length) { toast('The program ended before any line was executed.', 'err'); return showEdit(trace.output ? 'No lines were executed. Program output:\n' + trace.output : ''); }
    activeFile = steps[0].file || srcFiles[0].name;
    const codeBox = h('div', { class: 'codebox', role: 'region', 'aria-label': 'Source code' });
    const fileTabs = h('div', { class: 'file-tabs' });
    const banner = h('div', { class: 'now' });
    const predictBox = h('div', { class: 'predict', hidden: true });
    const varsEl = h('div', { class: 'vars' }), stackEl = h('div', { class: 'stack' }), heapEl = h('div', { class: 'heap' });
    const consoleEl = h('pre', { class: 'out console-mini' }), timeline = h('div', { class: 'timeline', role: 'list' });
    const notice = [];
    if (trace.truncated) notice.push(`Trace stopped after ${trace.maxSteps} executed lines.`);
    if (trace.timedOut) notice.push('Trace stopped: the 20 second limit was reached.');
    if (trace.error) notice.push(`The program ended with an uncaught ${trace.error}.`);

    const lineEls = new Map();
    function drawCode() {
      const src = srcFiles.find(f => f.name === activeFile) || srcFiles[0];
      codeBox.replaceChildren(); lineEls.clear();
      src.content.split('\n').forEach((t, i) => {
        const n = i + 1;
        const gutter = h('button', { class: 'gut' + (breakpoints.has(activeFile + ':' + n) ? ' bp' : ''), type: 'button', title: 'Toggle breakpoint', 'aria-label': `Toggle breakpoint on line ${n}`,
          onclick: e => { const k = activeFile + ':' + n; breakpoints.has(k) ? breakpoints.delete(k) : breakpoints.add(k); e.currentTarget.classList.toggle('bp'); } }, n);
        const row = h('div', { class: 'ln' }, gutter, h('code', { html: highlightJava(t) || ' ' }));
        lineEls.set(n, row); codeBox.append(row);
      });
      fileTabs.replaceChildren(...srcFiles.map(f => h('button', { class: 'ftab' + (f.name === activeFile ? ' on' : ''), type: 'button', onclick: () => { activeFile = f.name; drawCode(); render(player.index); } }, f.name)));
    }

    function render(i) {
      const s = steps[i], prev = i ? steps[i - 1] : null;
      if (s.file && s.file !== activeFile) { activeFile = s.file; drawCode(); }
      lineEls.forEach(r => r.classList.remove('cur', 'was'));
      if (prev && (!prev.file || prev.file === activeFile)) lineEls.get(prev.line)?.classList.add('was');
      const row = lineEls.get(s.line);
      if (row) { row.classList.add('cur'); row.scrollIntoView({ block: 'nearest' }); }
      const src = srcFiles.find(f => f.name === activeFile) || srcFiles[0];
      banner.replaceChildren(h('span', { class: 'lbl' }, `Line ${s.line}`), h('code', { html: highlightJava((src.content.split('\n')[s.line - 1] || '').trim()) }));
      const d = diffSteps(prev, s);
      const keyOf = (fi, l) => `${s.frames.length - 1 - fi}|${s.frames[fi].method}|${l.name}`;

      // variables: top frame, this, statics
      const top = s.frames[0], vtable = h('table', { class: 'vt' }, h('thead', {}, h('tr', {}, h('th', {}, 'Variable'), h('th', {}, 'Type'), h('th', {}, 'Value'))));
      const tb = h('tbody', {});
      if (top) {
        if (top.this) tb.append(h('tr', {}, h('td', {}, 'this'), h('td', { class: 'muted' }, s.heap[top.this.ref]?.cls || ''), h('td', {}, valueNode(top.this, s.heap))));
        top.locals.forEach(l => tb.append(h('tr', { class: d.vars.has(keyOf(0, l)) ? 'chg' : '' }, h('td', { class: 'nm' }, l.name), h('td', { class: 'muted' }, l.type.replace('java.lang.', '').replace('java.util.', '')), h('td', {}, valueNode(l.val, s.heap)))));
        if (!top.locals.length && !top.this) tb.append(h('tr', {}, h('td', { colspan: 3, class: 'muted' }, 'No variables in scope yet.')));
      }
      s.statics.forEach(x => tb.append(h('tr', { class: d.vars.has('S|' + x.cls + '.' + x.name) ? 'chg' : '' }, h('td', { class: 'nm' }, h('span', { class: 'muted' }, 'static '), x.name), h('td', { class: 'muted' }, x.type), h('td', {}, valueNode(x.val, s.heap)))));
      vtable.append(tb); varsEl.replaceChildren(vtable);

      stackEl.replaceChildren(...s.frames.map((f, fi) => h('div', { class: 'sf' + (fi === 0 ? ' top' : '') },
        h('b', {}, frameLabel(f)), h('span', { class: 'muted' }, ' line ' + f.line),
        h('div', { class: 'sf-vars' }, f.locals.map(l => h('span', { class: 'chip' }, l.name + ' = ', valueNode(l.val, s.heap)))))));
      if (!s.frames.length) stackEl.append(h('p', { class: 'muted' }, 'No active frames.'));

      const ids = Object.keys(s.heap);
      heapEl.replaceChildren(...ids.map(id => { const c = heapCard(id, s.heap[id], s.heap); if (d.heap.has(id)) c.classList.add('chg'); return c; }));
      if (!ids.length) heapEl.append(h('p', { class: 'muted' }, 'No objects on the heap yet.'));

      consoleEl.textContent = trace.output.slice(0, s.outLen) || '';
      if (!consoleEl.textContent) consoleEl.textContent = '(no output yet)';
      $$tl(i);
    }
    function $$tl(i) { [...timeline.children].forEach((c, k) => { c.classList.toggle('on', k === i); }); timeline.children[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    steps.forEach((s, i) => timeline.append(h('button', { class: 'tl', type: 'button', role: 'listitem', title: `Step ${i + 1}: line ${s.line}`, onclick: () => player.go(i) }, s.line)));

    // predict mode: ask which line runs next before stepping forward
    function askPredict(i, proceed) {
      const next = steps[i + 1];
      if (!predict || !next || awaiting) return proceed();
      awaiting = true;
      const src = srcFiles.find(f => f.name === activeFile) || srcFiles[0];
      const lines = src.content.split('\n');
      const pool = new Set([next.line]);
      for (const c of [steps[i].line, next.line + 1, next.line - 1, next.line + 2]) if (c > 0 && c <= lines.length && lines[c - 1].trim() && pool.size < 3) pool.add(c);
      const opts = [...pool].sort(() => Math.random() - 0.5);
      predictBox.hidden = false;
      predictBox.replaceChildren(h('b', {}, 'Predict: which line runs next?'), ...opts.map(n => h('button', { class: 'btn small', type: 'button', onclick: () => {
        score.total++; const ok = n === next.line; if (ok) score.right++;
        predictBox.replaceChildren(h('b', { class: ok ? 'okc' : 'errc' }, ok ? 'Correct.' : `Not quite. Line ${next.line} runs next.`), ` Score ${score.right}/${score.total}`);
        awaiting = false; setTimeout(() => { predictBox.hidden = true; proceed(); }, ok ? 500 : 1400);
      } }, `Line ${n}: ${(lines[n - 1] || '').trim().slice(0, 40)}`)));
    }

    player?.destroy();
    player = createPlayer({ total: steps.length, onChange: render, shouldPause: i => breakpoints.has((steps[i].file || srcFiles[0].name) + ':' + steps[i].line) });
    const predictToggle = h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => { predict = e.target.checked; score = { right: 0, total: 0 }; if (!predict) predictBox.hidden = true; } }), 'Predict the next line');
    player.el.append(predictToggle);
    // predict mode: the guard below intercepts the Next button and the right-arrow key
    window.__jvPredict = (i, fn) => askPredict(i, fn);

    const exp = h('div', { class: 'viz' },
      h('section', { class: 'panel code-panel' }, h('div', { class: 'panel-h' }, 'Source', fileTabs), banner, predictBox, codeBox),
      h('div', { class: 'viz-right' },
        h('section', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Variables'), varsEl),
        h('section', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Call stack'), stackEl),
        h('section', { class: 'panel grow2' }, h('div', { class: 'panel-h' }, 'Heap memory'), heapEl),
        h('section', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Console'), consoleEl),
        h('section', { class: 'panel' }, h('div', { class: 'panel-h' }, 'Execution timeline (line numbers)'), timeline)));
    wirePointers(exp);

    root.replaceChildren(
      h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Code Visualizer'), h('p', { class: 'sub' }, `${steps.length} steps recorded from a real run. Click a line number to set a breakpoint, then press Play.`)),
        h('div', { class: 'toolbar' }, h('button', { class: 'btn', type: 'button', onclick: () => showEdit() }, 'Edit code'))),
      ...(notice.length ? [h('p', { class: 'note warnb' }, notice.join(' '))] : []),
      player.el, exp);
    drawCode(); render(0);
  }

  // Predict mode hooks into the Next button / → key through a capture listener.
  const guard = e => {
    if (!predict || !player || awaiting) { if (awaiting && (e.type === 'keydown')) e.stopPropagation(); return; }
    const isKey = e.type === 'keydown' && e.key === 'ArrowRight' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    const isBtn = e.type === 'click' && e.target.closest('.player button')?.textContent.startsWith('Next');
    if (!isKey && !isBtn) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const i = player.index; window.__jvPredict(i, () => player.go(i + 1));
  };
  window.addEventListener('keydown', guard, true);
  view.addEventListener('click', guard, true);

  if (incoming) {
    root.append(h('div', { class: 'loading' }, 'Tracing…'));
    try { trace = await requestTrace(files, stdinText); showInspect(); } catch (e) { files = incoming.files; showEdit(e.message); }
  } else await showEdit();

  return () => { window.removeEventListener('keydown', guard, true); player?.destroy(); editor?.dispose(); delete window.__jvPredict; };
}
