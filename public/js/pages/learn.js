import { h, progress, handoff } from '../dom.js';
import { CATEGORIES, LESSONS } from '../data/lessons.js';
import { highlightJava } from '../trace-render.js';

export async function mount(view, { parts }) {
  let open = parts[0] || null, q = '', cat = 'All';
  const body = h('div', {});
  const search = h('input', { type: 'search', placeholder: 'Search lessons…', 'aria-label': 'Search lessons', oninput: e => { q = e.target.value.toLowerCase(); list(); } });
  const catSel = h('select', { 'aria-label': 'Category', onchange: e => { cat = e.target.value; list(); } }, h('option', {}, 'All'), ...CATEGORIES.map(c => h('option', {}, c)));
  const done = () => progress.all().lessons;

  function list() {
    open = null; history.replaceState(null, '', '#/learn');
    const d = done(), shown = LESSONS.filter(l => (cat === 'All' || l.cat === cat) && (!q || (l.title + l.text.join(' ') + l.cat).toLowerCase().includes(q)));
    const doneN = LESSONS.filter(l => d[l.id]).length;
    body.replaceChildren(h('div', { class: 'meter', role: 'progressbar', 'aria-valuenow': doneN, 'aria-valuemin': 0, 'aria-valuemax': LESSONS.length, 'aria-label': 'Lessons completed' }, h('i', { style: { width: doneN / LESSONS.length * 100 + '%' } }), h('span', {}, `${doneN} of ${LESSONS.length} lessons complete`)),
      ...CATEGORIES.filter(c => shown.some(l => l.cat === c)).map(c => h('section', { class: 'lesson-group' }, h('h2', {}, c),
        h('div', { class: 'cards' }, shown.filter(l => l.cat === c).map(l => h('a', { class: 'card lesson' + (d[l.id] ? ' done' : ''), href: '#/learn/' + l.id, onclick: e => { e.preventDefault(); lesson(l.id); } }, h('b', {}, l.title), h('span', { class: 'badge ' + (l.level === 'Beginner' ? 'easy' : l.level === 'Intermediate' ? 'medium' : 'hard') }, l.level), d[l.id] ? h('span', { class: 'okc' }, 'Completed') : null))))),
      !shown.length ? h('p', { class: 'muted' }, 'No lessons match your search.') : null);
  }

  function lesson(id) {
    const l = LESSONS.find(x => x.id === id); if (!l) return list();
    history.replaceState(null, '', '#/learn/' + id); window.scrollTo(0, 0);
    const i = LESSONS.indexOf(l), isDone = !!done()[id];
    const go = (hash) => () => { handoff(hash, { files: [{ name: 'Main.java', content: l.code }], stdin: l.stdin }); location.hash = '#/' + hash; };
    body.replaceChildren(h('button', { class: 'btn ghost small', type: 'button', onclick: list }, '← All lessons'),
      h('article', { class: 'lesson-page' }, h('p', { class: 'muted' }, l.cat + ' · ' + l.level), h('h2', {}, l.title), ...l.text.map(t => h('p', {}, t)),
        h('pre', { class: 'codeblock' }, h('code', { html: l.code.split('\n').map(highlightJava).join('\n') })),
        h('div', { class: 'toolbar left' }, h('button', { class: 'btn primary', type: 'button', onclick: go('visualizer') }, 'Visualize step by step'), h('button', { class: 'btn', type: 'button', onclick: go('playground') }, 'Open in Playground'),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: isDone, onchange: e => progress.lesson(id, e.target.checked) }), 'Mark complete')),
        h('div', { class: 'pager' }, i > 0 ? h('button', { class: 'btn ghost', type: 'button', onclick: () => lesson(LESSONS[i - 1].id) }, '← ' + LESSONS[i - 1].title) : h('span'), i < LESSONS.length - 1 ? h('button', { class: 'btn ghost', type: 'button', onclick: () => lesson(LESSONS[i + 1].id) }, LESSONS[i + 1].title + ' →') : h('span'))));
  }

  view.append(h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Java Learning Library'), h('p', { class: 'sub' }, 'From Hello World to concurrency. Every lesson runs in the playground and in the step-by-step visualizer.')), h('div', { class: 'toolbar' }, catSel, search)), body);
  open && LESSONS.some(l => l.id === open) ? lesson(open) : list();
}
