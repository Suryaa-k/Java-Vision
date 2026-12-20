// Beginner help layer: glossary, per-page guides, plain-English error hints, help drawer and first-visit tour.
import { h, $, store } from './dom.js';

export const GLOSSARY = {
  'JVM': 'Java Virtual Machine. The program that runs compiled Java code. It is why the same Java program works on Windows, Mac and Linux.',
  'JDK': 'Java Development Kit. The toolbox for writing Java: it includes the compiler (javac) and the JVM.',
  'compile': 'Translate your Java code into bytecode that the JVM can run. If you made a typo, the compiler reports it before anything runs.',
  'bytecode': 'The in-between language the Java compiler produces. The JVM reads it, not your original text.',
  'variable': 'A named box in memory that holds a value, for example int age = 20;',
  'data type': 'What kind of value a variable holds: int (whole number), double (decimal), boolean (true/false), char (one letter), String (text).',
  'primitive': 'A basic value stored directly in the variable: int, double, boolean, char, long and so on.',
  'String': 'Text in Java, such as "hello". Strings are objects and can never be changed after they are made.',
  'array': 'A fixed-size, numbered list of values of the same type. The first position is 0, not 1.',
  'method': 'A named block of code you can run again and again, like main or square(int x).',
  'parameter': 'A value you hand to a method so it can do its job, such as the x in square(x).',
  'return value': 'The answer a method gives back to the code that called it.',
  'class': 'A blueprint that describes what an object contains and what it can do.',
  'object': 'A real thing made from a class using new. For example, new Person("Asha") builds one Person object.',
  'constructor': 'Special method that runs when you write new. It sets up the new object.',
  'reference': 'An arrow to an object. Variables of class types hold references, not the objects themselves, so two variables can point at one object.',
  'null': 'A reference that points at nothing. Using it as if it were an object causes a NullPointerException.',
  'stack': 'The area of memory that tracks method calls and their local variables. It grows when a method is called and shrinks when it returns.',
  'call stack': 'The pile of methods that are currently running, with the newest on top.',
  'stack frame': 'One entry on the call stack: a single method call with its own variables.',
  'heap': 'The area of memory where objects and arrays live. Variables on the stack point into it. (Not to be confused with the heap data structure.)',
  'heap (data structure)': 'A tree stored in an array where the smallest (or largest) item is always on top. Used for priority queues.',
  'garbage collection': 'Java automatically frees objects that nothing can reach any more, so you never free memory yourself.',
  'recursion': 'A method that calls itself on a smaller version of the problem until it reaches a simple case.',
  'base case': 'The simple case where a recursive method stops calling itself and returns an answer.',
  'loop': 'Code that repeats: for, while and do-while.',
  'breakpoint': 'A marker on a line. When you press Play in the visualizer, it pauses there.',
  'stdin': 'Standard input: the text you type into the Input box. Your program reads it with Scanner.',
  'console': 'Where your program prints text with System.out.println.',
  'exception': 'An error that happens while the program runs, such as dividing by zero. It stops the program unless you catch it.',
  'inheritance': 'A class reusing and extending another class with the word extends.',
  'polymorphism': 'Calling the same method on different kinds of objects and getting behaviour that suits each one.',
  'interface': 'A list of methods a class promises to provide, without saying how.',
  'collection': 'A ready-made container for many values: ArrayList, HashSet, HashMap and friends.',
  'ArrayList': 'A resizable list. Unlike an array it grows as you add items.',
  'HashMap': 'A collection of key-to-value pairs that finds a value by its key very quickly.',
  'generic': 'A type with a placeholder, such as List<String>, so the compiler checks what you put inside.',
  'lambda': 'A short unnamed function written like x -> x * 2.',
  'thread': 'A separate path of execution. Several threads can run at the same time.',
  'algorithm': 'A step-by-step method for solving a problem.',
  'data structure': 'A way of organising data, such as a list, tree or graph, so certain operations are fast.',
  'Big-O': 'A way to describe how the running time grows as the input grows. O(n) grows in step with the input; O(n²) grows much faster.',
  'time complexity': 'How the number of steps grows with the input size.',
  'space complexity': 'How the memory used grows with the input size.',
  'sorting': 'Putting items into order, for example smallest to largest.',
  'binary search': 'Finding a value in a sorted list by repeatedly looking at the middle and discarding half.',
  'stable sort': 'A sort that keeps equal items in their original order.',
  'queue': 'First in, first out, like a line at a shop.',
  'linked list': 'A chain of boxes where each box holds a value and a reference to the next box.',
  'hash table': 'A structure that turns a key into a bucket number so values can be found almost instantly.',
  'tree': 'A structure with a root at the top and branches below it. Each item is a node.',
  'BST': 'Binary search tree. Smaller values go left, larger go right, so searching is fast.',
  'AVL tree': 'A BST that rebalances itself with rotations so it never becomes a long chain.',
  'red-black tree': 'Another self-balancing tree that uses red and black colouring rules to stay balanced.',
  'trie': 'A tree that stores words letter by letter. Used for autocomplete.',
  'graph': 'Dots (nodes) joined by lines (edges). Maps, networks and friendships are graphs.',
  'node': 'One item in a list, tree or graph.',
  'edge': 'A connection between two nodes in a graph.',
  'BFS': 'Breadth-first search. Explore a graph level by level, nearest nodes first.',
  'DFS': 'Depth-first search. Go as deep as possible along one path, then back up.',
  'dynamic programming': 'Solving a big problem by saving the answers to small subproblems in a table so each is computed once.',
  'memoization': 'Remembering the result of a call so the same call is never computed twice.',
  'backtracking': 'Trying a choice, exploring, and undoing the choice if it leads nowhere.',
  'union-find': 'Also called disjoint set. Tracks which items belong to the same group.'
};

export function term(word, label) {
  const def = GLOSSARY[word] || GLOSSARY[word.toLowerCase()] || '';
  return h('span', { class: 'term', tabindex: '0', 'data-def': def, role: 'note', 'aria-label': `${word}: ${def}` }, label || word);
}
/** Turns "[[heap]] and [[call stack|the stack]]" into text with glossary tooltips. */
export function richText(str) {
  const frag = document.createDocumentFragment();
  str.split(/(\[\[[^\]]+\]\])/).forEach(part => { const m = /^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/.exec(part); frag.append(m ? term(m[1], m[2]) : part); });
  return frag;
}

// ---------------------------------------------------------------- per-page help
export const PAGE_HELP = {
  '': { title: 'Dashboard', what: 'Your home base. It shows a short checklist for your first hour and quick links to every part of the site.', steps: ['Follow the numbered "Start here" checklist from top to bottom.', 'Use the cards to jump to any tool.', 'Your counters (problems solved, lessons done) update as you learn.'], terms: ['compile', 'algorithm'] },
  help: { title: 'Help & Glossary', what: 'Plain-English answers, a learning path and a dictionary of programming words.', steps: ['Read "Start here" if you are new.', 'Search the glossary when you meet an unfamiliar word.', 'Open the FAQ for common problems.'], terms: [] },
  learn: { title: 'Java Learning Library', what: 'Short lessons that go from the very first program to advanced topics. Each lesson contains code you can run and watch.', steps: ['Pick a lesson (start with the Beginner ones at the top).', 'Read the short explanation.', 'Click "Visualize step by step" to watch the code run, or "Open in Playground" to change it.', 'Tick "Mark complete" so you can track progress.'], tryIt: [['Start with "Variables and data types"', '#/learn/vars']], terms: ['variable', 'data type', 'method', 'class', 'object'] },
  playground: { title: 'Java Playground', what: 'A place to write Java and run it. No installation is needed; the code runs on the server.', steps: ['Type or paste code in the editor, or choose a sample from "Sample templates".', 'If your program asks for input, type it in the Input box first.', 'Press Run (or Ctrl+Enter). The result appears in Console output.', 'Press Visualize to watch the same program run line by line.'], tryIt: [['Open the Visualizer with your code', '#/visualizer']], terms: ['compile', 'stdin', 'console', 'class', 'method'] },
  visualizer: { title: 'Code Visualizer', what: 'Runs your program for real and records every line, so you can step through it and see variables, the call stack and objects change.', steps: ['Choose a sample program (or write your own) and press "Start visualization".', 'Press Next ▶ (or the → key) to run one line at a time. Back ◀ goes backwards.', 'Look at Variables, Call stack and Heap memory to see what changed. Changed values flash orange.', 'Click a line number to add a breakpoint, then press Play: it stops there.', 'Tick "Predict the next line" to test yourself before each step.'], terms: ['variable', 'call stack', 'heap', 'breakpoint', 'reference'] },
  memory: { title: 'Memory Visualizer', what: 'Draws the stack, the heap and static fields as boxes with arrows, so you can see which variable points at which object.', steps: ['Choose an example and press "Trace memory".', 'Step forward with Next ▶ or the → key.', 'Follow the arrows from the Stack column to the Heap column.', 'Hover a pointer to highlight the object it points at.'], terms: ['stack', 'heap', 'reference', 'stack frame', 'null'] },
  dsa: { title: 'DSA Visualizer', what: 'Animated demonstrations of data structures and algorithms. DSA means Data Structures and Algorithms.', steps: ['Choose a tab at the top (for example Sorting).', 'Pick an algorithm and set the data.', 'Press Play, or use Next ▶ to move one operation at a time.', 'Read the explanation line under the picture (it has a blue bar on its left): it says why each step happens.'], tryIt: [['Watch Bubble Sort', '#/dsa/sorting'], ['Edit and run a graph', '#/dsa/graphs']], terms: ['algorithm', 'data structure', 'Big-O', 'sorting', 'tree', 'graph'] },
  gc: { title: 'Garbage Collection', what: 'Shows how Java automatically frees memory that your program can no longer reach.', steps: ['Pick a scenario and read the Java code beside it.', 'Use the "Set … = null" or "Cut …" buttons to change what points at what.', 'Press "Run garbage collection" and watch objects get marked, then swept away.'], terms: ['garbage collection', 'reference', 'heap', 'null'] },
  problems: { title: 'Problem Solving', what: 'Practice problems that are checked automatically against hidden test cases.', steps: ['Pick a problem (Easy ones first).', 'Read the statement, the input and output format, and the examples.', 'Write your solution in the editor. Read input with Scanner, print the answer with System.out.println.', 'Press "Run examples" to test, then "Submit" for the full check.', 'Stuck? Open the Learn tab to see approaches, or Debug to step through your own code.'], terms: ['stdin', 'algorithm', 'time complexity'] },
  'problems/workspace': { title: 'Problem workspace', what: 'Left side: the problem. Right side: your code, results and custom input.', steps: ['Read the Problem tab, including the examples.', 'Write code in the editor. The starter code already reads the input for you.', '"Run examples" tests the visible examples only. "Submit" tests everything.', '"Learn" explains approaches, "Compare" shows costs, "Debug" opens your code in the visualizer.'], terms: ['stdin', 'time complexity', 'algorithm'] },
  compare: { title: 'Compare Programs', what: 'Run two different solutions to the same problem side by side and see which does less work.', steps: ['Choose an example comparison, or write your own two programs.', 'Press "Compare the two programs".', 'Read the results table: fewer lines executed means less work.', 'Step through both programs together with the player.'], terms: ['time complexity', 'algorithm', 'recursion'] },
  progress: { title: 'Progress & Settings', what: 'See what you have completed and change how the site looks and behaves.', steps: ['Check your progress bars.', 'Change the theme or editor size, then press Save.', 'Turn the beginner guides on or off.'], terms: [] }
};

export const SHORTCUTS = [['Ctrl + Enter', 'Run the code in the editor'], ['→', 'Next step (visualizers)'], ['←', 'Previous step (visualizers)'], ['Space', 'Play or pause (visualizers)'], ['Esc', 'Close this help panel']];

// ---------------------------------------------------------------- plain-English error hints
const ERRORS = [
  [/cannot find symbol/, 'Java does not recognise a name', 'This is usually a typo, a wrong capital letter (Java is case-sensitive), a variable used outside the place it was created, or a missing import such as import java.util.*; at the top.'],
  [/';' expected/, 'A semicolon is missing', 'Most Java statements end with ;. Look at the line shown and the one just before it.'],
  [/\)' expected|'\(' expected|'\{' expected|'\}' expected/, 'A bracket is missing', 'Every ( needs a ), and every { needs a }. Check that the pairs match up.'],
  [/reached end of file while parsing|class, interface, enum, or record expected/, 'Curly brackets do not match', 'There is a missing or extra }. Check that every { has its own }.'],
  [/possible lossy conversion/, 'A big number type is going into a small one', 'For example, putting a decimal (double) into a whole number (int). Convert on purpose with a cast like (int) value, or make the variable a double.'],
  [/incompatible types/, 'The value does not match the variable type', 'You are putting one kind of value into a different kind of variable, for example text into an int. Check the types on both sides of the =.'],
  [/missing return statement/, 'A method must return a value on every path', 'The method promises to return something, but one path ends without a return. Add a return at the end or in the missing branch.'],
  [/should be declared in a file named/, 'Class name and file name must match', 'A public class must be in a file of the same name. On this site the file is Main.java, so name your class Main.'],
  [/might not have been initialized/, 'A variable is used before it has a value', 'Give the variable a starting value, such as int total = 0;'],
  [/is already defined/, 'The same name is used twice', 'Two variables in the same place share a name. Rename one.'],
  [/non-static .* cannot be referenced from a static context/, 'Calling an instance member from main', 'main is static, so it cannot use non-static methods or fields directly. Make the method static or create an object first.'],
  [/unreported exception/, 'An error that must be handled', 'Wrap the call in try { } catch (Exception e) { } or add throws Exception to the method.'],
  [/not a statement/, 'That line does nothing on its own', 'A line like x + 1; has no effect. Assign it (x = x + 1;) or print it.'],
  [/'else' without 'if'/, 'else has no matching if', 'Check the brackets and semicolons around your if statement.'],
  [/unclosed string literal/, 'A text string is missing its closing quote', 'Every opening " needs a closing " on the same line.'],
  [/illegal start of expression/, 'Something is out of place', 'Often a bracket or semicolon is missing just above this line, or code is written outside a method.'],
  [/ArrayIndexOutOfBoundsException|StringIndexOutOfBoundsException|IndexOutOfBoundsException/, 'You went past the end of a list or array', 'Valid positions run from 0 to length − 1. Check your loop condition (use i < arr.length, not <=).'],
  [/NullPointerException/, 'You used something that points at nothing', 'A variable was null when you called a method or read a field on it. Make sure it is created with new or assigned before use.'],
  [/ArithmeticException/, 'Division by zero', 'Whole-number division by 0 is not allowed. Check the divisor before dividing.'],
  [/NumberFormatException/, 'Text could not be turned into a number', 'The text was not a valid number, for example Integer.parseInt("abc").'],
  [/InputMismatchException|NoSuchElementException/, 'The program asked for input that was not there', 'Your program reads more values (or a different type) than you typed. Put the input in the Input box, one value per line or separated by spaces.'],
  [/StackOverflowError/, 'A method kept calling itself forever', 'A recursive method is missing its base case, or never moves toward it. Check the stopping condition.'],
  [/OutOfMemoryError/, 'The program used more memory than allowed', 'A list, array or string grew too large. Use less data or a smarter approach.'],
  [/ClassCastException/, 'An object was treated as the wrong type', 'You cast an object to a class it is not. Check what the object really is.']
];
export function hintBox(text) {
  if (!text) return null;
  const found = []; for (const [re, title, why] of ERRORS) if (re.test(text) && !found.some(f => f[0] === title)) found.push([title, why]);
  if (!found.length) return null;
  return h('div', { class: 'hint' }, h('b', {}, 'In plain English'), ...found.slice(0, 3).map(([t, w]) => h('p', {}, h('strong', {}, t + '. '), w)));
}

// ---------------------------------------------------------------- help drawer, guide card, tour
const drawer = { open: false, key: '' };
export function pageKey(path, parts) { return path === 'problems' && parts.length ? 'problems/workspace' : path; }

export function setupHelpButton() {
  if ($('#help-fab')) return;
  document.body.append(h('button', { id: 'help-fab', class: 'fab', type: 'button', onclick: () => toggleDrawer(), 'aria-label': 'Open help for this page' }, h('span', { 'aria-hidden': 'true' }, '?'), ' Help'));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); closeTour(); } });
}
export function setHelpPage(key) { drawer.key = key; if (drawer.open) renderDrawer(); }
function toggleDrawer() { drawer.open ? closeDrawer() : (drawer.open = true, renderDrawer()); }
function closeDrawer() { drawer.open = false; $('#help-drawer')?.remove(); $('#help-scrim')?.remove(); $('#help-fab')?.focus(); }
function renderDrawer() {
  $('#help-drawer')?.remove(); $('#help-scrim')?.remove();
  const p = PAGE_HELP[drawer.key] || PAGE_HELP[''];
  const el = h('aside', { id: 'help-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Help' },
    h('div', { class: 'dh' }, h('h2', {}, 'Help: ' + p.title), h('button', { class: 'btn small ghost', type: 'button', onclick: closeDrawer, 'aria-label': 'Close help' }, 'Close ✕')),
    h('div', { class: 'db' }, h('h3', {}, 'What is this page?'), h('p', {}, p.what), h('h3', {}, 'How to use it'), h('ol', {}, p.steps.map(s => h('li', {}, richText(s)))),
      p.tryIt ? h('div', { class: 'toolbar left' }, p.tryIt.map(([t, href]) => h('a', { class: 'btn small', href, onclick: closeDrawer }, t))) : null,
      p.terms.length ? h('div', {}, h('h3', {}, 'Words used on this page'), h('dl', { class: 'dl' }, p.terms.flatMap(t => [h('dt', {}, t), h('dd', {}, GLOSSARY[t] || '')]))) : null,
      h('h3', {}, 'Keyboard shortcuts'), h('ul', { class: 'keys' }, SHORTCUTS.map(([k, d]) => h('li', {}, h('kbd', {}, k), ' ' + d))),
      h('div', { class: 'toolbar left' }, h('a', { class: 'btn small primary', href: '#/help', onclick: closeDrawer }, 'Open Help & Glossary'), h('button', { class: 'btn small', type: 'button', onclick: () => { closeDrawer(); startTour(); } }, 'Take the tour again'))));
  document.body.append(h('div', { id: 'help-scrim', onclick: closeDrawer }), el); el.querySelector('button').focus();
}

/** Collapsible "how to use this page" card, placed under the page heading. */
export function insertGuide(view, key, firstTime) {
  const p = PAGE_HELP[key]; if (!p || key === 'help') return;
  const on = store.get('beginner', true);
  const card = h('details', { class: 'guide' }, h('summary', {}, h('span', { class: 'gi', 'aria-hidden': 'true' }, 'i'), 'New here? How to use this page'),
    h('div', { class: 'gb' }, h('p', {}, p.what), h('ol', {}, p.steps.map(s => h('li', {}, richText(s)))),
      p.tryIt ? h('div', { class: 'toolbar left' }, p.tryIt.map(([t, href]) => h('a', { class: 'btn small', href }, t))) : null, h('p', { class: 'note' }, 'Hover or focus any dotted-underline word for its meaning. The ? Help button (bottom right) is always available.')));
  card.open = on && firstTime; card.addEventListener('toggle', () => { if (!card.open) store.set('guide:' + key, true); });
  const head = view.querySelector('.page-h'); if (head) head.after(card); else if (view.firstChild) view.firstChild.before(card);
}

const TOUR = [
  ['Welcome to JAVA VISION', 'Most tools only show what your code prints. Here you can watch every line run: the variables, the stack and the objects change in front of you. No account and no installation are needed.'],
  ['The menu on the left', 'The sidebar is grouped by purpose: Learn, Watch code run, and Practice. Each item has a short description underneath. On a phone, open it with the Menu button.'],
  ['A good first hour', 'Open a lesson in the Learning Library, run it in the Playground, then press Visualize to watch it step by step. When you are comfortable, try an algorithm animation and solve your first problem. The Dashboard has this as a checklist.'],
  ['Help is always one click away', 'Every page has a "How to use this page" card under its title. The ? Help button at the bottom right explains the current page and its special words. Words with a dotted underline show their meaning when you hover over them.'],
  ['Your work stays with you', 'Your code and progress are saved in this browser only. Programs run on the server with time and memory limits, so an infinite loop will simply be stopped. Ready? Start with the Dashboard checklist.']
];
let tourEl = null;
function closeTour() { tourEl?.remove(); tourEl = null; document.body.classList.remove('modal-open'); }
export function startTour() {
  closeTour(); let i = 0; document.body.classList.add('modal-open');
  tourEl = h('div', { class: 'tour', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-t' }); document.body.append(tourEl);
  const draw = () => { const [t, d] = TOUR[i]; tourEl.replaceChildren(h('div', { class: 'tour-card' }, h('p', { class: 'muted small' }, `Step ${i + 1} of ${TOUR.length}`), h('h2', { id: 'tour-t' }, t), h('p', {}, d),
    h('div', { class: 'dots' }, TOUR.map((_, k) => h('span', { class: k === i ? 'on' : '' }))),
    h('div', { class: 'toolbar' }, i > 0 ? h('button', { class: 'btn', type: 'button', onclick: () => { i--; draw(); } }, 'Back') : null, h('button', { class: 'btn ghost', type: 'button', onclick: finish }, 'Skip'), h('span', { style: { flex: 1 } }),
      i < TOUR.length - 1 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; draw(); } }, 'Next') : h('button', { class: 'btn primary', type: 'button', onclick: () => { finish(); location.hash = '#/'; } }, 'Get started')))); tourEl.querySelector('.btn.primary')?.focus(); };
  const finish = () => { store.set('toured', true); closeTour(); };
  draw();
}
export const maybeTour = () => { if (!store.get('toured', false)) startTour(); };
