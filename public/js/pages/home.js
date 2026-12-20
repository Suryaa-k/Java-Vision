import { h, progress, store } from '../dom.js';
import { LESSONS } from '../data/lessons.js';
import { term } from '../help.js';

const GROUPS = [
  ['Learn', [['learn', 'Java Learning Library', 'Short lessons from "What is a variable?" to threads. Each one can be run and watched.', 'Best for: absolute beginners']]],
  ['Watch code run', [
    ['visualizer', 'Code Visualizer', 'Press Next and watch every line run. See variables change, methods stack up and objects appear.', 'Best for: understanding what code really does'],
    ['memory', 'Memory Visualizer', 'Boxes and arrows show which variable points at which object.', 'Best for: references, objects, recursion'],
    ['dsa', 'DSA Visualizer', 'Animated sorting, searching, trees, heaps, tries, graphs, recursion and dynamic programming.', 'Best for: interview and exam preparation'],
    ['gc', 'Garbage Collection', 'Watch Java find and free memory your program no longer needs.', 'Best for: how Java manages memory']]],
  ['Practice', [
    ['playground', 'Java Playground', 'A blank editor. Write code, give it input, press Run.', 'Best for: trying your own ideas'],
    ['problems', 'Problem Solving', 'Challenges with hidden tests, hints, approaches and a debugger.', 'Best for: practice and interviews'],
    ['compare', 'Compare Programs', 'Run two solutions side by side and see which one does less work.', 'Best for: understanding speed']]]
];

export async function mount(view) {
  const p = progress.all(), solved = Object.keys(p.solved).length, lessons = Object.keys(p.lessons).length;
  const name = store.get('name', '');
  const steps = [
    ['Read one lesson', 'Open "Variables and data types".', '#/learn/vars', lessons > 0 || store.get('visited:learn', false)],
    ['Run your first program', 'Press Run in the Playground and see the output.', '#/playground', (p.runs || 0) > 0],
    ['Watch it run line by line', 'Use the Code Visualizer and press Next.', '#/visualizer', (p.traces || 0) > 0],
    ['Watch an algorithm', 'Press Play on Sorting.', '#/dsa/sorting', store.get('visited:dsa', false)],
    ['Solve your first problem', 'Try "Stair Ways".', '#/problems/stair-ways', solved > 0]
  ];
  const doneN = steps.filter(s => s[3]).length, nextI = steps.findIndex(s => !s[3]);
  view.append(
    h('section', { class: 'hero' }, h('p', { class: 'eyebrow' }, 'LEARN JAVA BY WATCHING IT RUN'),
      h('h1', {}, name ? `Welcome back, ${name}.` : 'See your code run, one line at a time.'),
      h('p', { class: 'lead' }, 'Write a short Java program, then watch what happens inside the computer: which ', term('variable', 'variables'), ' change, which ', term('method', 'methods'), ' are running, and which ', term('object', 'objects'), ' exist. New to programming? You are in the right place. Nothing to install.'),
      h('div', { class: 'toolbar left' }, h('a', { class: 'btn primary', href: nextI >= 0 ? steps[nextI][2] : '#/visualizer' }, nextI >= 0 ? 'Continue: ' + steps[nextI][0] : 'Open the Code Visualizer'), h('a', { class: 'btn', href: '#/help' }, 'Read the beginner guide'))),
    h('section', { class: 'panel pad checklist' }, h('div', { class: 'ck-h' }, h('h2', {}, 'Start here: your first hour'), h('span', { class: 'muted' }, `${doneN} of ${steps.length} done`)),
      h('div', { class: 'meter slim', role: 'progressbar', 'aria-valuenow': doneN, 'aria-valuemin': 0, 'aria-valuemax': steps.length, 'aria-label': 'Checklist progress' }, h('i', { style: { width: doneN / steps.length * 100 + '%' } }), h('span', {}, 'Do these in order. Each one takes a few minutes.')),
      h('ol', { class: 'ck' }, steps.map(([t, d, href, done], i) => h('li', { class: (done ? 'done' : '') + (i === nextI ? ' next' : '') }, h('span', { class: 'cbox', 'aria-hidden': 'true' }, done ? '✓' : i + 1), h('div', {}, h('b', {}, t), h('span', { class: 'muted' }, ' ' + d)), h('a', { class: 'btn small' + (i === nextI ? ' primary' : ''), href }, done ? 'Do again' : i === nextI ? 'Start' : 'Open'))))),
    h('div', { class: 'stats-row' }, [[solved, 'problems solved'], [lessons + '/' + LESSONS.length, 'lessons complete'], [p.runs || 0, 'programs run'], [p.traces || 0, 'step-by-step runs']].map(([n, l]) => h('div', { class: 'stat' }, h('b', {}, n), h('span', {}, l)))),
    ...GROUPS.flatMap(([title, items]) => [h('h2', { class: 'sec' }, title), h('div', { class: 'cards' }, items.map(([path, t, d, best]) => h('a', { class: 'card module', href: '#/' + path }, h('b', {}, t), h('span', {}, d), h('small', { class: 'best' }, best), h('span', { class: 'go' }, 'Open →'))))]),
    h('p', { class: 'note' }, 'Stuck at any point? Press the ? Help button at the bottom right of every page. Your code and progress are saved in this browser, and no account is needed.'));
}
