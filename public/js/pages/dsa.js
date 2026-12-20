import { h, toast } from '../dom.js';
import { createPlayer } from '../player.js';
import * as A from '../dsa-algos.js';
import { rbSection, heapSection, trieSection, rangeSection, dsuSection } from '../dsa-adv.js';

const TABS = [['sorting', 'Sorting'], ['searching', 'Searching'], ['structures', 'Stack, queue, list, hash'], ['bst', 'Trees (BST / AVL)'], ['rb', 'Red-black tree'], ['heap', 'Heap'], ['trie', 'Trie'], ['range', 'Segment & Fenwick'], ['dsu', 'Disjoint set'], ['graphs', 'Graphs'], ['recursion', 'Recursion & backtracking'], ['dp', 'Dynamic programming']];
const BLURB = {
  sorting: 'Sorting puts items in order. Pick an algorithm, press Play, and watch it compare (orange) and swap (red) bars until everything turns green.',
  searching: 'Searching finds a value inside a list. Linear search checks one by one; the others use the sorted order to skip large parts.',
  structures: 'These are the everyday containers: a stack (last in, first out), a queue (first in, first out), a linked list (chained boxes) and a hash table (buckets). Use the buttons to add and remove items.',
  bst: 'A binary search tree keeps smaller values on the left and larger on the right, so searching is quick. Turn on AVL to see it rebalance itself.',
  rb: 'A red-black tree is another self-balancing tree. It uses colours instead of heights, and explains every recolouring and rotation in plain words.',
  heap: 'A heap always keeps the smallest (or largest) item on top. It is the structure behind priority queues. It is drawn both as an array and as a tree.',
  trie: 'A trie (say "try") stores words letter by letter, so words with the same beginning share a path. It powers autocomplete.',
  range: 'Two clever trees that answer "what is the sum from position A to B?" quickly even while the numbers keep changing.',
  dsu: 'Union-find keeps track of groups. Join two items and the groups merge; ask whether two items are connected in an instant.',
  graphs: 'A graph is dots (nodes) joined by lines (edges). Edit the graph by clicking, choose an algorithm and press Run. Ten algorithms are included, from BFS to strongly connected components.',
  recursion: 'Recursion means a method calls itself on a smaller problem. These animations show each call, each choice and each undo (backtrack).',
  dp: 'Dynamic programming solves a big problem by filling a table of small answers, each computed only once. Watch which earlier cells each new cell uses.'
};
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const field = (label, input) => h('label', { class: 'field' }, h('span', {}, label), input);
const sel = (opts, value, onchange, label) => h('select', { 'aria-label': label, onchange: e => onchange(e.target.value) }, ...opts.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
const num = (v, min, max, label, w = 70) => h('input', { type: 'number', value: v, min, max, 'aria-label': label, style: { width: w + 'px' } });

export async function mount(view, { parts }) {
  let player = null, timers = [], tab = TABS.find(t => t[0] === parts[0])?.[0] || 'sorting';
  const body = h('div', { class: 'dsa-body' });
  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const clean = () => { player?.destroy(); player = null; timers.forEach(clearInterval); timers = []; };
  function show(key) {
    clean(); tab = key; history.replaceState(null, '', '#/dsa/' + key);
    tabs.replaceChildren(...TABS.map(([k, t]) => h('button', { class: 'tab' + (k === key ? ' on' : ''), role: 'tab', 'aria-selected': k === key, type: 'button', onclick: () => show(k) }, t)));
    body.replaceChildren(h('p', { class: 'blurb' }, BLURB[key])); SECTIONS[key](body);
  }
  /** Mounts a player + a render function that receives (frame, index). */
  function play(host, frames, render, opts = {}) {
    player?.destroy();
    const stage = h('div', { class: 'stage' });
    player = createPlayer({ total: frames.length, onChange: i => render(stage, frames[i], i), ...opts });
    host.replaceChildren(player.el, stage);
    render(stage, frames[0], 0);
  }
  const ctx = { get timers() { return timers; } };
  const SECTIONS = { sorting, searching, structures, bst, graphs, recursion, dp, rb: r => rbSection(r), heap: r => heapSection(r, ctx), trie: r => trieSection(r, ctx), range: r => rangeSection(r), dsu: r => dsuSection(r) };

  // ---------------------------------------------------------------- sorting
  function sorting(root) {
    let kind = 'bubble', data = Array.from({ length: 12 }, () => rnd(3, 99));
    const out = h('div', {}), arrIn = h('input', { type: 'text', 'aria-label': 'Custom array', placeholder: 'e.g. 5, 3, 9, 1', style: { width: '200px' } }), size = num(12, 3, 30, 'Array size');
    const info = () => { const s = A.SORTS[kind]; return h('table', { class: 'cx' }, h('tbody', {}, h('tr', {}, h('th', {}, 'Worst / average time'), h('td', {}, s.time)), h('tr', {}, h('th', {}, 'Best time'), h('td', {}, s.best)), h('tr', {}, h('th', {}, 'Space'), h('td', {}, s.space)), h('tr', {}, h('th', {}, 'Stable'), h('td', {}, s.stable ? 'Yes' : 'No')))); };
    function run() {
      const frames = A.SORTS[kind].run(data), mx = Math.max(...data);
      play(out, frames, (stage, f) => {
        stage.replaceChildren(
          h('div', { class: 'bars', role: 'img', 'aria-label': 'Array: ' + f.arr.join(', ') }, f.arr.map((v, i) => h('div', { class: 'bar' + (f.sorted.includes(i) ? ' sorted' : '') + (f.cmp.includes(i) ? ' cmp' : '') + (f.swap.includes(i) ? ' swap' : '') }, h('i', { style: { height: Math.max(6, v / mx * 100) + '%' } }), h('span', {}, v)))),
          h('p', { class: 'explain' }, f.note), h('div', { class: 'stats' }, h('span', {}, 'Comparisons ', h('b', {}, f.c)), h('span', {}, 'Writes / swaps ', h('b', {}, f.s))),
          h('div', { class: 'legend' }, h('span', { class: 'k cmp' }, 'comparing'), h('span', { class: 'k swap' }, 'swap / write'), h('span', { class: 'k sorted' }, 'in final position')), info());
      });
    }
    root.append(h('div', { class: 'controls' },
      field('Algorithm', sel(Object.entries(A.SORTS).map(([k, v]) => [k, v.name]), kind, v => { kind = v; run(); }, 'Sorting algorithm')),
      field('Size', size), h('button', { class: 'btn', type: 'button', onclick: () => { data = Array.from({ length: +size.value || 12 }, () => rnd(3, 99)); arrIn.value = ''; run(); } }, 'Randomize'),
      field('Custom values', arrIn), h('button', { class: 'btn', type: 'button', onclick: () => { const v = arrIn.value.split(/[,\s]+/).filter(Boolean).map(Number); if (v.length < 2 || v.length > 30 || v.some(x => !Number.isInteger(x) || x < 0 || x > 999)) return toast('Enter 2 to 30 whole numbers between 0 and 999.', 'err'); data = v; run(); } }, 'Use these')), out,
      h('p', { class: 'note' }, 'Counting, radix and bucket sort work on whole numbers 0 to 999, so the visualizer keeps values in that range.'));
    run();
  }

  // ---------------------------------------------------------------- searching
  function searching(root) {
    let kind = 'binary', arr = [], target = 0; const out = h('div', {}), tIn = num(0, -999, 999, 'Target value', 80);
    function gen() { const s = new Set(); while (s.size < 15) s.add(rnd(1, 99)); arr = [...s]; if (A.SEARCHES[kind].sorted) arr.sort((a, b) => a - b); target = arr[rnd(0, 14)]; tIn.value = target; }
    function run() {
      if (A.SEARCHES[kind].sorted) arr = [...arr].sort((a, b) => a - b); target = +tIn.value;
      const frames = A.search(kind, arr, target), s = A.SEARCHES[kind];
      play(out, frames, (stage, f) => stage.replaceChildren(
        h('div', { class: 'cells wide' }, arr.map((v, i) => h('div', { class: 'cell s' + (f.lo != null && i >= f.lo && i <= f.hi ? ' win' : '') + (f.tried.includes(i) ? ' tried' : '') + (f.mid === i ? ' mid' : '') + (f.found === i ? ' found' : '') }, h('span', { class: 'ix' }, i), v))),
        h('p', { class: 'explain' }, f.note), h('table', { class: 'cx' }, h('tbody', {}, h('tr', {}, h('th', {}, 'Time'), h('td', {}, s.time)), h('tr', {}, h('th', {}, 'Space'), h('td', {}, s.space)), h('tr', {}, h('th', {}, 'Needs sorted input'), h('td', {}, s.sorted ? 'Yes (the array is sorted for you)' : 'No'))))));
    }
    gen();
    root.append(h('div', { class: 'controls' }, field('Algorithm', sel(Object.entries(A.SEARCHES).map(([k, v]) => [k, v.name]), kind, v => { kind = v; gen(); run(); }, 'Search algorithm')), field('Target', tIn),
      h('button', { class: 'btn primary', type: 'button', onclick: run }, 'Search'), h('button', { class: 'btn', type: 'button', onclick: () => { gen(); run(); } }, 'New array')), out); run();
  }

  // ---------------------------------------------------------------- data structures
  function structures(root) {
    let kind = 'stack'; const stage = h('div', { class: 'ds-stage' }), msg = h('p', { class: 'explain' }, ''), val = h('input', { type: 'text', value: '7', 'aria-label': 'Value', style: { width: '90px' } }), idx = num(0, 0, 20, 'Index', 60);
    const S = { stack: [], queue: [], deque: [], list: [], hash: Array.from({ length: 7 }, () => []) };
    const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('errc', !!bad); }, v = () => val.value.trim();
    const hashOf = k => [...String(k)].reduce((a, c) => a + c.charCodeAt(0), 0) % 7;
    function draw(hl) {
      stage.replaceChildren();
      if (kind === 'stack') stage.append(h('div', { class: 'vstack' }, ...[...S.stack].reverse().map((x, i) => h('div', { class: 'box' + (i === 0 ? ' top' : '') + (hl === S.stack.length - 1 - i ? ' hl' : '') }, x, i === 0 ? h('span', { class: 'tagl' }, 'top') : null)), h('div', { class: 'base' }, 'bottom')));
      else if (kind === 'queue' || kind === 'deque') stage.append(h('div', { class: 'hrow' }, h('span', { class: 'tagl' }, 'front'), ...S[kind].map((x, i) => h('div', { class: 'box' + (hl === i ? ' hl' : '') }, x, h('span', { class: 'ix' }, i))), h('span', { class: 'tagl' }, 'rear'), !S[kind].length ? h('span', { class: 'muted' }, 'empty') : null));
      else if (kind === 'list') stage.append(h('div', { class: 'hrow ll' }, h('span', { class: 'tagl' }, 'head'), ...S.list.flatMap((x, i) => [h('div', { class: 'node' + (hl === i ? ' hl' : '') }, h('b', {}, x), h('i', {}, '•')), h('span', { class: 'arrow' }, '→')]), h('span', { class: 'null' }, 'null')));
      else stage.append(h('div', { class: 'hash' }, S.hash.map((ch, i) => h('div', { class: 'bucket' }, h('span', { class: 'bi' }, i), ...ch.map(k => h('div', { class: 'box' + (hl === k ? ' hl' : '') }, k)), !ch.length ? h('span', { class: 'muted' }, '—') : null))));
    }
    const ops = {
      stack: [['Push', () => { if (!v()) return; if (S.stack.length >= 10) return say('Stack overflow: this demo holds 10 items.', true); S.stack.push(v()); say(`push(${v()}): O(1)`); draw(S.stack.length - 1); }], ['Pop', () => { if (!S.stack.length) return say('Stack underflow: nothing to pop.', true); say(`pop() returned ${S.stack.pop()}: O(1)`); draw(); }], ['Peek', () => say(S.stack.length ? `peek() = ${S.stack.at(-1)}` : 'The stack is empty.', !S.stack.length)]],
      queue: [['Enqueue', () => { if (!v()) return; if (S.queue.length >= 10) return say('Queue is full in this demo (10 items).', true); S.queue.push(v()); say(`enqueue(${v()}) at the rear: O(1)`); draw(S.queue.length - 1); }], ['Dequeue', () => { if (!S.queue.length) return say('Queue underflow.', true); say(`dequeue() returned ${S.queue.shift()} from the front: O(1)`); draw(); }]],
      deque: [['Add front', () => { if (v()) { S.deque.unshift(v()); say(`addFirst(${v()}): O(1)`); draw(0); } }], ['Add rear', () => { if (v()) { S.deque.push(v()); say(`addLast(${v()}): O(1)`); draw(S.deque.length - 1); } }], ['Remove front', () => { if (!S.deque.length) return say('Deque is empty.', true); say(`removeFirst() = ${S.deque.shift()}`); draw(); }], ['Remove rear', () => { if (!S.deque.length) return say('Deque is empty.', true); say(`removeLast() = ${S.deque.pop()}`); draw(); }]],
      list: [['Insert at head', () => { if (v()) { S.list.unshift(v()); say(`New node becomes the head: O(1)`); draw(0); } }], ['Insert at tail', () => { if (v()) { S.list.push(v()); say(`Walk to the last node, then link: O(n) without a tail pointer`); draw(S.list.length - 1); } }],
        ['Insert at index', () => { const i = +idx.value; if (!v() || i < 0 || i > S.list.length) return say(`Index must be between 0 and ${S.list.length}.`, true); S.list.splice(i, 0, v()); say(`Walk ${i} node${i === 1 ? '' : 's'}, then relink pointers: O(n)`); draw(i); }],
        ['Delete value', () => { const i = S.list.indexOf(v()); if (i < 0) return say(`${v()} is not in the list.`, true); S.list.splice(i, 1); say(`Found at index ${i}; unlink the node: O(n)`); draw(); }],
        ['Search', () => { const i = S.list.indexOf(v()); say(i < 0 ? `${v()} not found after visiting ${S.list.length} nodes.` : `Found ${v()} at index ${i} after visiting ${i + 1} node${i ? 's' : ''}.`, i < 0); draw(i < 0 ? undefined : i); }]],
      hash: [['Insert', () => { if (!v()) return; const b = hashOf(v()); if (!S.hash[b].includes(v())) S.hash[b].push(v()); say(`hash("${v()}") = ${b}. Collisions are chained in the same bucket. Average O(1).`); draw(v()); }], ['Search', () => { const b = hashOf(v()); const f = S.hash[b].includes(v()); say(`hash("${v()}") = ${b}; ${f ? 'found in the chain' : 'not found in that bucket'}.`, !f); draw(f ? v() : undefined); }], ['Delete', () => { const b = hashOf(v()), i = S.hash[b].indexOf(v()); if (i < 0) return say('Key not found.', true); S.hash[b].splice(i, 1); say(`Removed from bucket ${b}.`); draw(); }]]
    };
    const bar = h('div', { class: 'controls' });
    function build() { bar.replaceChildren(field('Structure', sel([['stack', 'Stack (LIFO)'], ['queue', 'Queue (FIFO)'], ['deque', 'Deque'], ['list', 'Singly linked list'], ['hash', 'Hash table (chaining)']], kind, k => { kind = k; say(''); build(); draw(); }, 'Data structure')), field('Value', val), kind === 'list' ? field('Index', idx) : null, ...ops[kind].map(([t, fn]) => h('button', { class: 'btn', type: 'button', onclick: fn }, t)), h('button', { class: 'btn ghost', type: 'button', onclick: () => { S[kind] = kind === 'hash' ? Array.from({ length: 7 }, () => []) : []; say('Cleared.'); draw(); } }, 'Clear')); }
    build(); root.append(bar, stage, msg, h('p', { class: 'note' }, 'Try it: pushing then popping shows LIFO order; enqueue then dequeue shows FIFO order. Heaps, tries, segment trees and other advanced structures are on the roadmap.')); S.stack.push('3', '8'); S.queue.push('3', '8'); S.list.push('3', '8', '5'); ['cat', 'dog', 'ant'].forEach(k => S.hash[hashOf(k)].push(k)); draw();
  }

  // ---------------------------------------------------------------- BST / AVL
  function bst(root) {
    let tree = null, avl = false; const val = num(50, -99, 999, 'Value', 80), svgHost = h('div', { class: 'tree-host' }), msg = h('p', { class: 'explain' }, 'Insert values to grow the tree.'); let hl = new Set(), path = [];
    const H = n => n ? n.h : 0, upd = n => { n.h = 1 + Math.max(H(n.l), H(n.r)); return n; }, bal = n => H(n.l) - H(n.r);
    const rotR = y => { const x = y.l; y.l = x.r; x.r = upd(y); return upd(x); }, rotL = x => { const y = x.r; x.r = y.l; y.l = upd(x); return upd(y); };
    function fix(n) { upd(n); if (!avl) return n; const b = bal(n); if (b > 1) { if (bal(n.l) < 0) n.l = rotL(n.l); msg.textContent += ' Rotated right to rebalance.'; return rotR(n); } if (b < -1) { if (bal(n.r) > 0) n.r = rotR(n.r); msg.textContent += ' Rotated left to rebalance.'; return rotL(n); } return n; }
    const ins = (n, v) => { if (!n) return { v, l: null, r: null, h: 1 }; if (v < n.v) n.l = ins(n.l, v); else if (v > n.v) n.r = ins(n.r, v); return fix(n); };
    const minN = n => n.l ? minN(n.l) : n;
    const del = (n, v) => { if (!n) return null; if (v < n.v) n.l = del(n.l, v); else if (v > n.v) n.r = del(n.r, v); else { if (!n.l) return n.r; if (!n.r) return n.l; const s = minN(n.r); n.v = s.v; n.r = del(n.r, s.v); } return fix(n); };
    function layout() { const pos = new Map(); let i = 0; (function go(n, d) { if (!n) return; go(n.l, d + 1); pos.set(n, { x: i++, d }); go(n.r, d + 1); })(tree, 0); return pos; }
    function draw() {
      const pos = layout(); if (!tree) return svgHost.replaceChildren(h('p', { class: 'muted' }, 'The tree is empty.'));
      const W = Math.max(560, pos.size * 46 + 40), maxD = Math.max(...[...pos.values()].map(p => p.d)), Hh = maxD * 66 + 70, X = p => 30 + p.x * 46, Y = p => 34 + p.d * 66;
      let s = `<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img" aria-label="Binary search tree">`;
      pos.forEach((p, n) => { [n.l, n.r].forEach(c => { if (c) s += `<line x1="${X(p)}" y1="${Y(p)}" x2="${X(pos.get(c))}" y2="${Y(pos.get(c))}" class="te"/>`; }); });
      pos.forEach((p, n) => { s += `<g class="tn${hl.has(n.v) ? ' hl' : ''}"><circle cx="${X(p)}" cy="${Y(p)}" r="19"/><text x="${X(p)}" y="${Y(p) + 5}" text-anchor="middle">${n.v}</text>${avl ? `<text x="${X(p) + 20}" y="${Y(p) - 14}" class="bf">${bal(n)}</text>` : ''}</g>`; });
      svgHost.innerHTML = s + '</svg>';
    }
    const v = () => { const x = parseInt(val.value, 10); if (Number.isNaN(x)) toast('Enter a whole number.', 'err'); return x; };
    const find = x => { let n = tree, steps = []; while (n) { steps.push(n.v); if (x === n.v) return { ok: true, steps }; n = x < n.v ? n.l : n.r; } return { ok: false, steps }; };
    const trav = { inorder: (n, o) => { if (n) { trav.inorder(n.l, o); o.push(n.v); trav.inorder(n.r, o); } }, preorder: (n, o) => { if (n) { o.push(n.v); trav.preorder(n.l, o); trav.preorder(n.r, o); } }, postorder: (n, o) => { if (n) { trav.postorder(n.l, o); trav.postorder(n.r, o); o.push(n.v); } },
      level: (n, o) => { const q = n ? [n] : []; while (q.length) { const c = q.shift(); o.push(c.v); if (c.l) q.push(c.l); if (c.r) q.push(c.r); } } };
    function animate(seq, label) { timers.forEach(clearInterval); hl = new Set(); let i = 0; const t = setInterval(() => { if (i >= seq.length) { clearInterval(t); msg.textContent = `${label}: ${seq.join(' → ')}`; return; } hl.add(seq[i]); msg.textContent = `${label}: ${seq.slice(0, i + 1).join(' → ')}`; i++; draw(); }, 450); timers.push(t); }
    const btn = (t, fn) => h('button', { class: 'btn', type: 'button', onclick: fn }, t);
    root.append(h('div', { class: 'controls' }, field('Value', val), btn('Insert', () => { const x = v(); if (Number.isNaN(x)) return; if (find(x).ok) return toast('Duplicates are ignored in this demo.'); const p = find(x).steps; msg.textContent = p.length ? `Compared with ${p.join(', ')}, then attached as a leaf.` : 'Became the root.'; tree = ins(tree, x); hl = new Set([x]); draw(); }),
      btn('Delete', () => { const x = v(); if (Number.isNaN(x)) return; if (!find(x).ok) return toast(`${x} is not in the tree.`, 'err'); msg.textContent = `Removed ${x}.`; tree = del(tree, x); hl = new Set(); draw(); }),
      btn('Search', () => { const x = v(); if (Number.isNaN(x)) return; const r = find(x); hl = new Set(r.steps); msg.textContent = (r.ok ? 'Found' : 'Not found') + `. Path followed: ${r.steps.join(' → ') || '(empty tree)'}`; draw(); }),
      btn('Random 7', () => { tree = null; for (let i = 0; i < 7; i++) tree = ins(tree, rnd(1, 99)); hl = new Set(); msg.textContent = ''; draw(); }), btn('Clear', () => { tree = null; hl = new Set(); msg.textContent = 'Cleared.'; draw(); }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => { avl = e.target.checked; msg.textContent = avl ? 'AVL mode: insertions and deletions now rebalance. Numbers beside nodes are balance factors.' : 'Plain BST mode.'; draw(); } }), 'AVL self-balancing')),
      h('div', { class: 'controls' }, h('span', { class: 'muted' }, 'Traversals:'), ...[['inorder', 'In-order'], ['preorder', 'Pre-order'], ['postorder', 'Post-order'], ['level', 'Level-order']].map(([k, t]) => btn(t, () => { const o = []; trav[k](tree, o); if (!o.length) return; animate(o, t); }))), svgHost, msg,
      h('p', { class: 'note' }, 'Search, insert and delete take O(h) where h is the tree height: O(log n) when balanced, O(n) for a chain. Insert 1, 2, 3, 4, 5 with and without AVL to see why balancing matters.'));
    [40, 20, 60, 10, 30].forEach(x => { tree = ins(tree, x); }); draw();
  }

  // ---------------------------------------------------------------- graphs
  function matrixTable(m) {
    return h('div', { class: 'tablewrap' }, h('table', { class: 'dpt' }, h('thead', {}, h('tr', {}, h('th', {}, 'from \\ to'), m.labels.map(l => h('th', {}, l)))), h('tbody', {}, m.d.map((row, i) => h('tr', {}, h('th', {}, m.labels[i]), row.map((x, j) => h('td', { class: m.cell && m.cell[0] === i && m.cell[1] === j ? 'cur' : (m.k === i || m.k === j ? 'dep' : '') }, x === Infinity ? '∞' : x)))))));
  }
  function graphs(root) {
    let g = { nodes: [{ id: 1, x: 90, y: 90 }, { id: 2, x: 290, y: 50 }, { id: 3, x: 290, y: 190 }, { id: 4, x: 500, y: 90 }, { id: 5, x: 500, y: 250 }, { id: 6, x: 90, y: 250 }], edges: [{ a: 1, b: 2, w: 4 }, { a: 1, b: 3, w: 2 }, { a: 2, b: 3, w: 1 }, { a: 2, b: 4, w: 5 }, { a: 3, b: 5, w: 8 }, { a: 4, b: 5, w: 3 }, { a: 1, b: 6, w: 6 }, { a: 3, b: 6, w: 7 }], directed: false };
    let mode = 'edge', algo = 'bfs', start = 1, pending = null, frame = null; const out = h('div', {}), w = num(1, -20, 99, 'Edge weight', 60), dirBox = h('input', { type: 'checkbox', onchange: e => { g.directed = e.target.checked; frame = null; draw(); } }), startSel = h('select', { 'aria-label': 'Start node', onchange: e => { start = +e.target.value; } }), svg = h('div', { class: 'graph-host' }), note = h('p', { class: 'explain' }, 'Edge mode: click one node, then another, to connect them with the weight on the left.');
    const PAL = ['#F59E0B88', '#22C55E88', '#3B82F688', '#EC489988', '#A855F788', '#14B8A688'];
    const nextId = () => Math.max(0, ...g.nodes.map(n => n.id)) + 1;
    function syncStart() { startSel.replaceChildren(...g.nodes.map(n => h('option', { value: n.id, selected: n.id === start }, 'Start ' + n.id))); if (!g.nodes.some(n => n.id === start) && g.nodes[0]) start = g.nodes[0].id; }
    function draw() {
      const f = frame, vis = new Set(f?.visited), fr = new Set(f?.frontier), tr = (a, b) => f?.tree.some(t => (t[0] === a && t[1] === b) || (!g.directed && t[0] === b && t[1] === a));
      let s = `<svg viewBox="0 0 620 320" role="img" aria-label="Interactive graph canvas"><defs><marker id="ga" viewBox="0 0 10 10" refX="28" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="ge-head"/></marker></defs>`;
      g.edges.forEach((e, i) => { const A_ = g.nodes.find(n => n.id === e.a), B = g.nodes.find(n => n.id === e.b); if (!A_ || !B) return; s += `<g class="ge${tr(e.a, e.b) ? ' tree' : ''}" data-edge="${i}"><line x1="${A_.x}" y1="${A_.y}" x2="${B.x}" y2="${B.y}" ${g.directed ? 'marker-end="url(#ga)"' : ''}/><rect x="${(A_.x + B.x) / 2 - 11}" y="${(A_.y + B.y) / 2 - 10}" width="22" height="18" rx="4"/><text x="${(A_.x + B.x) / 2}" y="${(A_.y + B.y) / 2 + 4}" text-anchor="middle">${e.w}</text></g>`; });
      g.nodes.forEach(n => { s += `<g class="gn${vis.has(n.id) ? ' vis' : ''}${fr.has(n.id) ? ' fr' : ''}${f?.current === n.id ? ' cur' : ''}${pending === n.id ? ' pend' : ''}" data-node="${n.id}"><circle cx="${n.x}" cy="${n.y}" r="20"${f?.comp && f.comp[n.id] !== undefined ? ` style="fill:${PAL[f.comp[n.id] % PAL.length]}"` : ''}/><text x="${n.x}" y="${n.y + 5}" text-anchor="middle">${n.id}</text>${f?.dist ? `<text x="${n.x}" y="${n.y + 36}" text-anchor="middle" class="dist">${f.dist[n.id] === Infinity ? '∞' : f.dist[n.id]}</text>` : ''}</g>`; });
      svg.innerHTML = s + '</svg>';
    }
    svg.addEventListener('click', e => {
      const nd = e.target.closest('[data-node]'), ed = e.target.closest('[data-edge]'), id = nd && +nd.dataset.node;
      if (mode === 'delete') { if (nd) { g.nodes = g.nodes.filter(n => n.id !== id); g.edges = g.edges.filter(x => x.a !== id && x.b !== id); syncStart(); } else if (ed) g.edges.splice(+ed.dataset.edge, 1); frame = null; return draw(); }
      if (mode === 'node' && !nd) { const r = svg.firstChild.getBoundingClientRect(), k = 620 / r.width; g.nodes.push({ id: nextId(), x: Math.round((e.clientX - r.left) * k), y: Math.round((e.clientY - r.top) * k) }); syncStart(); frame = null; return draw(); }
      if (mode === 'edge' && nd) { if (pending == null) { pending = id; note.textContent = `Node ${id} selected. Click the node to connect it to.`; } else if (pending !== id) { if (!g.edges.some(x => x.a === pending && x.b === id)) g.edges.push({ a: pending, b: id, w: Math.max(1, +w.value || 1) }); pending = null; note.textContent = 'Edge added.'; frame = null; } else pending = null; draw(); }
    });
    function run() {
      if (!g.nodes.length) return toast('Add some nodes first.', 'err'); pending = null;
      if (algo === 'prim' || algo === 'kruskal') g.directed = false;
      if (A.NEEDS_DIRECTED.has(algo)) { g.directed = true; }
      dirBox.checked = g.directed;
      if (algo === 'dijkstra' && g.edges.some(e => e.w < 0)) return toast('Dijkstra cannot handle negative weights. Use Bellman-Ford for those.', 'err');
      const frames = A.graphFrames(algo, g, start);
      play(out, frames, (stage, f) => { frame = f; draw(); stage.replaceChildren(h('p', { class: 'explain' }, f.note), f.order ? h('p', { class: 'muted' }, 'Order so far: ' + (f.order.join(' → ') || '(none yet)')) : null, f.matrix ? matrixTable(f.matrix) : null, f.dist ? h('p', { class: 'muted' }, 'Distances: ' + Object.entries(f.dist).map(([k, d]) => `${k}=${d === Infinity ? '∞' : d}`).join('  ')) : null, h('p', { class: 'muted' }, f.frontier?.length ? `Frontier: ${f.frontier.join(', ')}` : '')); });
    }
    const modeBtn = (m, t) => h('button', { class: 'btn small' + (mode === m ? ' primary' : ''), type: 'button', onclick: e => { mode = m; pending = null; [...e.target.parentNode.querySelectorAll('button')].forEach(b => b.classList.remove('primary')); e.target.classList.add('primary'); note.textContent = { node: 'Node mode: click empty canvas space to add a node.', edge: 'Edge mode: click one node, then another, to connect them.', delete: 'Delete mode: click a node or an edge weight to remove it.' }[m]; } }, t);
    syncStart();
    root.append(h('div', { class: 'controls' }, h('span', { class: 'muted' }, 'Edit:'), h('div', { class: 'seg' }, modeBtn('node', 'Add node'), modeBtn('edge', 'Add edge'), modeBtn('delete', 'Delete')), field('Weight', w),
      h('label', { class: 'check' }, dirBox, 'Directed'), h('button', { class: 'btn ghost small', type: 'button', onclick: () => { g.nodes = []; g.edges = []; frame = null; syncStart(); draw(); } }, 'Clear graph')),
      h('div', { class: 'controls' }, field('Algorithm', sel(Object.entries(A.GRAPH_ALGOS), algo, v => { algo = v; }, 'Graph algorithm')), startSel, h('button', { class: 'btn primary', type: 'button', onclick: run }, 'Run')), svg, note, out,
      h('div', { class: 'legend' }, h('span', { class: 'k sorted' }, 'visited'), h('span', { class: 'k cmp' }, 'in queue / frontier'), h('span', { class: 'k cur' }, 'current'), h('span', { class: 'k tree' }, 'tree / result edge')), h('p', { class: 'note' }, 'Negative edge weights only make sense for Bellman-Ford and Floyd-Warshall. Topological sort and strongly connected components need a directed graph, so the Directed box is ticked for you.'));
    draw();
  }

  // ---------------------------------------------------------------- recursion & backtracking
  function recursion(root) {
    let kind = 'hanoi'; const out = h('div', {}), p = num(3, 1, 6, 'Size', 60);
    const LIM = { hanoi: [1, 5, 3], queens: [4, 6, 4], perm: [2, 4, 3], subsets: [1, 4, 3], fib: [2, 6, 4] };
    function run() {
      const [lo, hi] = LIM[kind]; let n = Math.max(lo, Math.min(hi, +p.value || lo)); p.value = n; p.min = lo; p.max = hi;
      if (kind === 'hanoi') return play(out, A.hanoi(n), (st, f) => st.replaceChildren(h('div', { class: 'pegs' }, f.pegs.map((peg, i) => h('div', { class: 'peg' }, h('div', { class: 'disks' }, [...peg].reverse().map(d => h('div', { class: 'disk d' + d, style: { width: 30 + d * 22 + 'px' } }, d))), h('b', {}, 'ABC'[i])))), h('p', { class: 'explain' }, f.note), h('p', { class: 'muted' }, 'Moves so far: ' + f.moves)));
      if (kind === 'queens') return play(out, A.nqueens(n), (st, f) => st.replaceChildren(h('div', { class: 'board', style: { gridTemplateColumns: `repeat(${f.n}, 38px)` } }, Array.from({ length: f.n * f.n }, (_, k) => { const r = Math.floor(k / f.n), c = k % f.n, last = f.q.length - 1; return h('div', { class: 'sq' + ((r + c) % 2 ? ' dk' : '') + (f.q[r] === c ? (f.bad && r === last ? ' bad' : ' q') : '') }, f.q[r] === c ? '♛' : ''); })), h('p', { class: 'explain' }, f.note), h('p', { class: 'muted' }, 'Solutions found: ' + f.sols)));
      if (kind === 'perm' || kind === 'subsets') { const items = kind === 'perm' ? 'ABCD'.slice(0, n).split('') : Array.from({ length: n }, (_, i) => i + 1); return play(out, kind === 'perm' ? A.permutations(items) : A.subsets(items), (st, f) => st.replaceChildren(h('p', {}, 'Current path: ', h('code', { class: 'pathc' }, f.path.length ? f.path.join(' ') : '(empty)')), h('p', { class: 'explain' }, f.note), h('p', { class: 'muted' }, `Saved results (${f.res.length}):`), h('div', { class: 'chips' }, f.res.map(r => h('span', { class: 'chip' }, kind === 'perm' ? r.join('') : '{' + r.join(',') + '}'))))); }
      play(out, A.fibCalls(n), (st, f) => st.replaceChildren(h('p', { class: 'explain' }, f.note), h('div', { class: 'calls' }, f.log.map((e, i) => h('div', { class: 'call' + (e.ret == null ? ' open' : '') + (i === f.log.length - 1 || f.note.includes(`fib(${e.k}) returns`) && e.ret != null && i === f.log.findLastIndex(x => x.k === e.k && x.ret != null) ? ' last' : ''), style: { paddingLeft: e.d * 22 + 'px' } }, `fib(${e.k})`, e.ret != null ? h('b', {}, ` = ${e.ret}`) : ' …'))), h('p', { class: 'muted' }, 'Total calls so far: ' + f.calls)));
    }
    root.append(h('div', { class: 'controls' }, field('Problem', sel([['hanoi', 'Tower of Hanoi (disks)'], ['queens', 'N-Queens (board size)'], ['perm', 'Permutations (letters)'], ['subsets', 'Subsets (items)'], ['fib', 'Fibonacci call tree (n)']], kind, v => { kind = v; p.value = LIM[v][2]; run(); }, 'Recursion problem')), field('Size', p), h('button', { class: 'btn primary', type: 'button', onclick: run }, 'Run')), out); p.value = 3; run();
  }

  // ---------------------------------------------------------------- dynamic programming
  function dp(root) {
    let kind = 'lcs'; const out = h('div', {}), a = h('input', { type: 'text', value: 'ABCBD', 'aria-label': 'First input', style: { width: '170px' } }), b = h('input', { type: 'text', value: 'BDCAB', 'aria-label': 'Second input', style: { width: '170px' } }), cap = num(7, 1, 12, 'Capacity', 70);
    const DEF = { lcs: ['ABCBD', 'BDCAB'], edit: ['kitten', 'sitting'], knap: ['1 3 4 5', '1 4 5 7'], coin: ['1 2 5', '11'] };
    const LBL = { lcs: ['String A', 'String B'], edit: ['From', 'To'], knap: ['Weights', 'Values'], coin: ['Coins', 'Amount'] };
    const labels = [h('span', {}), h('span', {})], capF = field('Capacity', cap);
    function run() {
      const nums = s => s.split(/[,\s]+/).filter(Boolean).map(Number); let frames;
      try {
        if (kind === 'lcs' || kind === 'edit') { if (!a.value || !b.value || a.value.length > 10 || b.value.length > 10) throw new Error('Use strings of 1 to 10 characters.'); frames = kind === 'lcs' ? A.lcs(a.value, b.value) : A.editDistance(a.value, b.value); }
        else if (kind === 'knap') { const w = nums(a.value), v = nums(b.value); if (!w.length || w.length !== v.length || w.length > 6 || [...w, ...v].some(x => !Number.isInteger(x) || x < 1)) throw new Error('Give 1 to 6 items: weights and values must be positive whole numbers of equal count.'); frames = A.knapsack(w, v, +cap.value); }
        else { const c = nums(a.value), amt = nums(b.value)[0]; if (!c.length || c.some(x => !Number.isInteger(x) || x < 1) || !Number.isInteger(amt) || amt < 0 || amt > 30) throw new Error('Coins must be positive whole numbers; amount must be 0 to 30.'); frames = A.coinChange(c, amt); }
      } catch (e) { return toast(e.message, 'err'); }
      play(out, frames, (st, f) => st.replaceChildren(h('div', { class: 'tablewrap' }, h('table', { class: 'dpt' }, h('thead', {}, h('tr', {}, h('th', {}), f.cols.map(c => h('th', {}, c)))), h('tbody', {}, f.t.map((row, i) => h('tr', {}, h('th', {}, f.rows[i]), row.map((x, j) => h('td', { class: (f.cell && f.cell[0] === i && f.cell[1] === j ? 'cur' : '') + (f.deps.some(d => d[0] === i && d[1] === j) ? ' dep' : '') }, x))))))), h('p', { class: 'explain' }, f.note), h('div', { class: 'legend' }, h('span', { class: 'k cur' }, 'cell being computed'), h('span', { class: 'k cmp' }, 'cells it depends on'))));
    }
    function setKind(k) { kind = k; [a.value, b.value] = DEF[k]; labels[0].textContent = LBL[k][0]; labels[1].textContent = LBL[k][1]; capF.hidden = k !== 'knap'; run(); }
    root.append(h('div', { class: 'controls' }, field('Problem', sel([['lcs', 'Longest common subsequence'], ['edit', 'Edit distance'], ['knap', '0/1 Knapsack'], ['coin', 'Coin change (fewest coins)']], kind, setKind, 'DP problem')), h('label', { class: 'field' }, labels[0], a), h('label', { class: 'field' }, labels[1], b), capF, h('button', { class: 'btn primary', type: 'button', onclick: run }, 'Run')), out,
      h('p', { class: 'note' }, 'Dynamic programming stores answers to small subproblems in a table so each is computed once. Watch which earlier cells each new cell reads.'));
    setKind('lcs');
  }

  view.append(h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'DSA Visualizer'), h('p', { class: 'sub' }, 'Replay sorting, searching, data structures, trees, graphs, recursion and dynamic programming one operation at a time.'))), tabs, body);
  show(tab);
  return clean;
}
