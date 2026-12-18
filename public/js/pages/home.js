import { h, progress, store } from '../dom.js';
import { LESSONS } from '../data/lessons.js';

const MODULES = [
  ['playground', 'Java Playground', 'Write, compile and run Java 21 with stdin, multiple files and a console.'],
  ['visualizer', 'Code Visualizer', 'Step forward and back through real execution with variables, call stack, heap and console.'],
  ['memory', 'Memory Visualizer', 'See stack frames, heap objects, references and statics drawn with arrows.'],
  ['dsa', 'DSA Visualizer', 'Ten sorts, five searches, stacks, queues, BST and AVL, graphs, recursion and DP.'],
  ['learn', 'Java Learning Library', 'Beginner to advanced lessons, each with a runnable and visualizable example.'],
  ['problems', 'Problem Solving', 'Original problems judged against hidden tests, with approaches and debugging.']
];

export async function mount(view) {
  const p = progress.all(), solved = Object.keys(p.solved).length, lessons = Object.keys(p.lessons).length;
  const name = store.get('name', '');
  view.append(
    h('section', { class: 'hero' }, h('p', { class: 'eyebrow' }, 'JAVA CODE VISUALIZATION & ALGORITHM LEARNING PLATFORM'),
      h('h1', {}, name ? `Welcome back, ${name}.` : 'See the code. Understand the logic. Master the algorithm.'),
      h('p', { class: 'lead' }, 'Write a Java program, run it, then watch every line execute: the variables, the call stack and the objects on the heap. The same workflow carries through data structures, algorithms and interview problems.'),
      h('div', { class: 'flow', 'aria-label': 'Workflow' }, ['Write', 'Execute', 'Visualize', 'Understand'].map((s, i) => h('span', { class: 'step' }, h('b', {}, i + 1), s))),
      h('div', { class: 'toolbar left' }, h('a', { class: 'btn primary', href: '#/visualizer' }, 'Open the Code Visualizer'), h('a', { class: 'btn', href: '#/playground' }, 'Open the Playground'))),
    h('div', { class: 'stats-row' }, [[solved, 'problems solved'], [lessons + '/' + LESSONS.length, 'lessons complete'], [p.runs || 0, 'programs run'], [p.traces || 0, 'visualizations']].map(([n, l]) => h('div', { class: 'stat' }, h('b', {}, n), h('span', {}, l)))),
    h('h2', { class: 'sec' }, 'Modules'),
    h('div', { class: 'cards' }, MODULES.map(([path, t, d]) => h('a', { class: 'card module', href: '#/' + path }, h('b', {}, t), h('span', {}, d)))),
    h('p', { class: 'note' }, 'No account is needed. Your code, progress and preferences are saved in this browser.'));
}
