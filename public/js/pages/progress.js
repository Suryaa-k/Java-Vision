import { h, store, progress, toast } from '../dom.js';
import { LESSONS } from '../data/lessons.js';
import { setTheme } from '../main.js';
import { api } from '../dom.js';
import { startTour } from '../help.js';

export async function mount(view) {
  const p = progress.all(), prefs = store.get('prefs', { fontSize: 14, tabSize: 4 });
  let problems = []; try { problems = await api('/problems'); } catch { /* offline */ }
  const byTopic = {}; problems.forEach(x => { byTopic[x.topic] ||= [0, 0]; byTopic[x.topic][1]++; if (p.solved[x.id]) byTopic[x.topic][0]++; });
  const nameIn = h('input', { type: 'text', value: store.get('name', ''), maxlength: 30, 'aria-label': 'Display name', placeholder: 'Your name' });
  const fs = h('input', { type: 'number', min: 11, max: 24, value: prefs.fontSize, 'aria-label': 'Editor font size', style: { width: '80px' } });
  const ts = h('select', { 'aria-label': 'Tab size' }, ...[2, 4, 8].map(n => h('option', { value: n, selected: n === prefs.tabSize }, n + ' spaces')));
  let status = null;
  api('/status').then(s => { status.textContent = `${s.java} · ${s.javac} · trace limit ${s.limits.maxSteps} lines · run limit ${s.limits.runTimeoutMs / 1000}s`; }).catch(() => { status.textContent = 'Server status unavailable.'; });
  status = h('code', {}, 'Checking…');

  view.append(h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Progress & Settings'), h('p', { class: 'sub' }, 'Everything here is stored in this browser.'))),
    h('div', { class: 'grid2' },
      h('section', { class: 'panel pad' }, h('h3', {}, 'Learning progress'),
        h('p', {}, `${Object.keys(p.solved).length} of ${problems.length} problems solved · ${Object.keys(p.lessons).length} of ${LESSONS.length} lessons complete`),
        ...Object.entries(byTopic).map(([t, [a, b]]) => h('div', { class: 'meter slim', 'aria-label': t }, h('i', { style: { width: (b ? a / b * 100 : 0) + '%' } }), h('span', {}, `${t}: ${a}/${b}`))),
        h('p', { class: 'muted' }, `${p.runs || 0} programs run · ${p.traces || 0} visualizations`)),
      h('section', { class: 'panel pad' }, h('h3', {}, 'Preferences'),
        h('label', { class: 'field' }, h('span', {}, 'Display name'), nameIn), h('label', { class: 'field' }, h('span', {}, 'Theme'), h('select', { 'aria-label': 'Theme', onchange: e => setTheme(e.target.value) }, ...['dark', 'light'].map(t => h('option', { value: t, selected: document.documentElement.dataset.theme === t }, t[0].toUpperCase() + t.slice(1))))),
        h('label', { class: 'field' }, h('span', {}, 'Editor font size'), fs), h('label', { class: 'field' }, h('span', {}, 'Tab size'), ts),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: store.get('beginner', true), onchange: e => store.set('beginner', e.target.checked) }), 'Open the "How to use this page" guide automatically on pages I have not seen'), h('div', { class: 'toolbar left' }, h('button', { class: 'btn', type: 'button', onclick: startTour }, 'Take the tour again'), h('button', { class: 'btn primary', type: 'button', onclick: () => { store.set('name', nameIn.value.trim()); store.set('prefs', { fontSize: Math.max(11, Math.min(24, +fs.value || 14)), tabSize: +ts.value }); toast('Preferences saved. Editors pick them up the next time they open.', 'ok'); } }, 'Save'),
          h('button', { class: 'btn ghost danger', type: 'button', onclick: () => { if (confirm('Erase all saved code, progress and preferences from this browser?')) { Object.keys(localStorage).filter(k => k.startsWith('jv:')).forEach(k => localStorage.removeItem(k)); toast('Local data erased.'); location.hash = '#/'; location.reload(); } } }, 'Erase local data'))),
      h('section', { class: 'panel pad' }, h('h3', {}, 'Execution engine'), h('p', {}, status), h('p', { class: 'muted' }, 'Programs run in separate JVM processes with a time limit, memory limit and output cap.')),
      h('section', { class: 'panel pad' }, h('h3', {}, 'Keyboard shortcuts'), h('ul', { class: 'keys' }, h('li', {}, h('kbd', {}, 'Ctrl'), '+', h('kbd', {}, 'Enter'), ' run code'), h('li', {}, h('kbd', {}, '→'), ' / ', h('kbd', {}, '←'), ' step forward / back'), h('li', {}, h('kbd', {}, 'Space'), ' play or pause')))));
}
