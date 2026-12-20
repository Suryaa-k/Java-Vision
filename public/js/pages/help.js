import { h, store } from '../dom.js';
import { GLOSSARY, SHORTCUTS, startTour } from '../help.js';

const PATH = [
  ['Read one lesson', 'Open "Variables and data types". Reading takes two minutes.', '#/learn/vars', 'Open the lesson'],
  ['Run your first program', 'Press Run. You should see text appear in the Console. Then change the message and run it again.', '#/playground', 'Open the Playground'],
  ['Watch it run line by line', 'Press "Start visualization" and step with the → key. Watch the Variables table change.', '#/visualizer', 'Open the Visualizer'],
  ['Watch an algorithm', 'Open Sorting, press Play, and watch the bars compare and swap until they turn green.', '#/dsa/sorting', 'Open Sorting'],
  ['Solve your first problem', 'Try "Stair Ways". Use Run examples to test, then Submit.', '#/problems/stair-ways', 'Open the problem']
];
const FAQ = [
  ['Do I need to install Java?', 'No. Your code runs on the server. You only need a web browser.'],
  ['What does "Main.java" mean, and why must my class be called Main?', 'Java files hold classes, and a public class must have the same name as its file. This site always uses a file called Main.java, so the main class is named Main. If you rename the file in the Playground, rename the class too.'],
  ['How do I give my program input?', 'Type it in the Input box before pressing Run. If your code reads two numbers with Scanner, write them in the box, for example "3 4", or one per line. The program reads them in order. If the program asks for more values than you typed, it stops with an input error.'],
  ['My program stopped after a few seconds. Why?', 'Programs have a time limit (5 seconds) so one endless loop cannot block everyone. Look for a loop that never ends, for example a while(true) with no break, or a recursion without a stopping case.'],
  ['What is the difference between the stack and the heap?', 'The stack holds method calls and their local variables (small, short-lived boxes). The heap holds objects and arrays (the bigger things). A variable on the stack that refers to an object holds an arrow to it on the heap. The Memory Visualizer draws exactly this.'],
  ['Why does the visualizer say "trace stopped after 1,200 lines"?', 'Recording every line uses memory, so long programs are cut short. Use a smaller input (for example n = 5 instead of 5000) and you will see the whole run.'],
  ['The editor looks like a plain text box. Is something wrong?', 'The fancy editor (with colours and suggestions) loads from the internet. When you are offline it falls back to a plain box. Everything still works.'],
  ['Is my code saved?', 'Yes, in this browser on this computer. It is not uploaded to an account. Clearing browser data or using another browser starts fresh.'],
  ['What does Time Limit Exceeded or Wrong Answer mean in problems?', 'Wrong Answer: your program ran but printed something different from the expected answer. Time Limit Exceeded: it was correct on small tests but too slow on large ones, so look for a faster approach (the Learn tab shows one).'],
  ['I got a red error message I do not understand.', 'Look for the box titled "In plain English" under the error. It explains the most common mistakes. Also check spelling, capital letters, brackets and semicolons, which cause most beginner errors.'],
  ['How do I reset everything?', 'Open Progress & Settings and press "Erase local data".']
];

export async function mount(view) {
  const q = h('input', { type: 'search', placeholder: 'Search the glossary, for example "heap" or "recursion"…', 'aria-label': 'Search glossary' }), list = h('dl', { class: 'gloss' });
  const entries = Object.entries(GLOSSARY).sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: 'base' }));
  function draw() { const t = q.value.toLowerCase().trim(); const rows = entries.filter(([k, v]) => !t || k.toLowerCase().includes(t) || v.toLowerCase().includes(t)); list.replaceChildren(...(rows.length ? rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]) : [h('p', { class: 'muted' }, 'No matching words. Try a shorter search.')])); }
  q.addEventListener('input', draw);
  view.append(h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Help & Glossary'), h('p', { class: 'sub' }, 'Everything you need to find your way around, in plain English.')), h('div', { class: 'toolbar' }, h('button', { class: 'btn', type: 'button', onclick: startTour }, 'Take the guided tour'))),
    h('h2', { class: 'sec' }, 'Start here: your first hour'),
    h('ol', { class: 'path' }, PATH.map(([t, d, href, cta], i) => h('li', {}, h('span', { class: 'pn' }, i + 1), h('div', {}, h('b', {}, t), h('p', {}, d)), h('a', { class: 'btn small' + (i === 0 ? ' primary' : ''), href }, cta)))),
    h('h2', { class: 'sec' }, 'What each part of the site is for'),
    h('table', { class: 'ptable' }, h('thead', {}, h('tr', {}, h('th', {}, 'Page'), h('th', {}, 'Use it when you want to…'))), h('tbody', {}, [
      ['Java Learning Library', 'learn a topic with a short explanation and runnable code.', '#/learn'], ['Java Playground', 'write your own program and see what it prints.', '#/playground'], ['Code Visualizer', 'understand exactly what each line of a program does.', '#/visualizer'],
      ['Memory Visualizer', 'see where variables and objects live, and how they point at each other.', '#/memory'], ['DSA Visualizer', 'watch sorting, searching, trees, graphs, recursion and more as animations.', '#/dsa'], ['Garbage Collection', 'learn how Java frees memory automatically.', '#/gc'],
      ['Problem Solving', 'practise with challenges that are checked automatically.', '#/problems'], ['Compare Programs', 'see which of two solutions does less work.', '#/compare'], ['Progress & Settings', 'check your progress or change the look.', '#/progress']].map(([n, d, href]) => h('tr', {}, h('td', {}, h('a', { href }, n)), h('td', {}, d))))),
    h('h2', { class: 'sec' }, 'Frequently asked questions'), h('div', { class: 'faq' }, FAQ.map(([qq, a]) => h('details', {}, h('summary', {}, qq), h('p', {}, a)))),
    h('h2', { class: 'sec' }, 'Keyboard shortcuts'), h('ul', { class: 'keys' }, SHORTCUTS.map(([k, d]) => h('li', {}, h('kbd', {}, k), ' ' + d))),
    h('h2', { class: 'sec' }, 'Glossary'), h('div', { class: 'controls' }, q), list);
  draw();
}
