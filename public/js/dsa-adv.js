// Advanced data-structure labs: red-black tree, heap, trie, range trees (segment + Fenwick), disjoint set.
import { h, toast } from './dom.js';
import * as A from './dsa-algos.js';

const field = (label, input) => h('label', { class: 'field' }, h('span', {}, label), input);
const btn = (t, fn, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', onclick: fn }, t);
const numIn = (v, label, w = 80) => h('input', { type: 'number', value: v, 'aria-label': label, style: { width: w + 'px' } });
const svgEl = (w, hgt, inner, label) => `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" role="img" aria-label="${label}">${inner}</svg>`;
const rules = items => h('details', { class: 'rules', open: true }, h('summary', {}, 'The rules (plain English)'), h('ul', {}, items.map(t => h('li', {}, t))));

// ------------------------------------------------------------------ red-black tree
export function rbSection(root) {
  const t = new A.RBTree(), N = t.NIL; let hl = new Set(); const val = numIn(50, 'Value'), host = h('div', { class: 'tree-host' }), log = h('ol', { class: 'steplog' });
  const v = () => { const x = parseInt(val.value, 10); if (Number.isNaN(x)) toast('Enter a whole number.', 'err'); return x; };
  function draw() {
    if (t.root === N) { host.replaceChildren(h('p', { class: 'muted pad' }, 'The tree is empty. Insert a number to begin.')); return; }
    const pos = new Map(); let i = 0, maxD = 0; (function go(n, d) { if (n === N) return; go(n.l, d + 1); pos.set(n, { x: i++, d }); maxD = Math.max(maxD, d); go(n.r, d + 1); })(t.root, 0);
    const W = Math.max(560, pos.size * 46 + 40), X = p => 30 + p.x * 46, Y = p => 34 + p.d * 66; let s = '';
    pos.forEach((p, n) => [n.l, n.r].forEach(c => { if (c !== N) s += `<line x1="${X(p)}" y1="${Y(p)}" x2="${X(pos.get(c))}" y2="${Y(pos.get(c))}" class="te"/>`; }));
    pos.forEach((p, n) => { s += `<g class="rbn ${n.c}${hl.has(n.v) ? ' hl' : ''}"><circle cx="${X(p)}" cy="${Y(p)}" r="19"/><text x="${X(p)}" y="${Y(p) + 5}" text-anchor="middle">${n.v}</text></g>`; });
    host.innerHTML = svgEl(W, maxD * 66 + 70, s, 'Red-black tree');
  }
  const show = (lines, ok = true) => { log.replaceChildren(...lines.map(l => h('li', {}, l))); };
  root.append(
    h('div', { class: 'controls' }, field('Value', val),
      btn('Insert', () => { const x = v(); if (Number.isNaN(x)) return; t.insert(x); hl = new Set([x]); show(t.log); draw(); }, 'primary'),
      btn('Delete', () => { const x = v(); if (Number.isNaN(x)) return; t.delete(x); hl = new Set(); show(t.log); draw(); }),
      btn('Search', () => { const x = v(); if (Number.isNaN(x)) return; const r = t.find(x); hl = new Set(r.path); show([r.node ? `Found ${x}. Path: ${r.path.join(' → ')}` : `${x} not found. Path: ${r.path.join(' → ') || '(empty tree)'}`]); draw(); }),
      btn('Insert 1 to 7 (a chain)', () => { t.root = N; N.p = N; N.l = N; N.r = N; [1, 2, 3, 4, 5, 6, 7].forEach(x => t.insert(x)); hl = new Set(); show(['A plain BST would be a 7-long chain here. Notice the red-black tree stays balanced.']); draw(); }, 'ghost'),
      btn('Clear', () => { t.root = N; hl = new Set(); show(['Cleared.']); draw(); }, 'ghost')),
    host, h('div', { class: 'panel pad' }, h('h3', {}, 'What just happened?'), log),
    rules(['Every node is either red or black.', 'The root is black.', 'A red node never has a red child (no two reds in a row).', 'Every path from a node down to an empty spot passes through the same number of black nodes.', 'These rules keep the tree height at most about 2·log₂(n), so search, insert and delete are always O(log n).']),
    h('div', { class: 'legend' }, h('span', { class: 'k rd' }, 'red node'), h('span', { class: 'k bk' }, 'black node')));
  [10, 20, 30, 15, 25].forEach(x => t.insert(x)); show(['Example tree: 10, 20, 30, 15 and 25 were inserted. Add a number to see recoloring and rotations explained.']); draw();
}

// ------------------------------------------------------------------ heap
export function heapSection(root, ctx) {
  let arr = [], isMin = true, busy = false, cur = null, ex = [];
  const val = numIn(7, 'Value'), host = h('div', { class: 'heap-view' }), msg = h('p', { class: 'explain' }, 'Insert numbers to build a heap.'), out = h('p', { class: 'muted' });
  function draw(f) {
    const a = f ? f.arr : arr, hi = new Set(f ? f.hi : []); let s = '';
    const P = i => { const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1, cnt = 2 ** d, W = Math.max(560, 2 ** Math.max(0, Math.floor(Math.log2(Math.max(1, a.length))) ) * 56); return { x: (i - first + 0.5) * (W / cnt), y: 30 + d * 58, W }; };
    const W = a.length ? P(0).W : 560, H = (a.length ? Math.floor(Math.log2(a.length)) : 0) * 58 + 66;
    a.forEach((_, i) => { if (i > 0) { const p = P((i - 1) >> 1), c = P(i); s += `<line x1="${p.x}" y1="${p.y}" x2="${c.x}" y2="${c.y}" class="te"/>`; } });
    a.forEach((x, i) => { const p = P(i); s += `<g class="tn${hi.has(i) ? ' hl' : ''}"><circle cx="${p.x}" cy="${p.y}" r="19"/><text x="${p.x}" y="${p.y + 5}" text-anchor="middle">${x}</text></g>`; });
    host.replaceChildren(h('div', { class: 'cells wide' }, a.map((x, i) => h('div', { class: 'cell s' + (hi.has(i) ? ' mid' : '') }, h('span', { class: 'ix' }, i), x))), h('div', { class: 'tree-host', html: a.length ? svgEl(W, H, s, 'Heap drawn as a tree') : '<p class="muted pad">The heap is empty.</p>' }));
  }
  function run(op, value) {
    if (busy) return; const frames = A.heapOp(arr, op, value, isMin); if (!frames.length) return; busy = true; let i = 0;
    const t = setInterval(() => { const f = frames[i]; msg.textContent = f.note; draw(f); i++; if (i >= frames.length) { clearInterval(t); arr = frames.at(-1).arr; if (frames.at(-1).extracted !== undefined) ex.push(frames.at(-1).extracted); out.textContent = ex.length ? `Extracted so far (in ${isMin ? 'ascending' : 'descending'} order): ${ex.join(', ')}` : ''; busy = false; draw(); } }, 620);
    ctx.timers.push(t);
  }
  const v = () => { const x = parseInt(val.value, 10); if (Number.isNaN(x)) toast('Enter a whole number.', 'err'); return x; };
  root.append(h('div', { class: 'controls' }, field('Type', h('select', { 'aria-label': 'Heap type', onchange: e => { isMin = e.target.value === 'min'; const old = arr; arr = []; ex = []; run('build', old); } }, h('option', { value: 'min' }, 'Min-heap (smallest on top)'), h('option', { value: 'max' }, 'Max-heap (largest on top)'))),
    field('Value', val), btn('Insert', () => { const x = v(); if (!Number.isNaN(x)) run('insert', x); }, 'primary'), btn(isMin ? 'Extract minimum' : 'Extract', () => run('extract')),
    btn('Build from 9 numbers', () => { arr = []; ex = []; run('build', [9, 4, 7, 1, 8, 2, 6, 3, 5]); }), btn('Clear', () => { arr = []; ex = []; out.textContent = ''; msg.textContent = 'Cleared.'; draw(); }, 'ghost')), host, msg, out,
    rules(['A heap is a tree stored in an array. The children of position i are at 2i+1 and 2i+2.', 'In a min-heap every parent is smaller than or equal to its children, so the smallest value is always at the top.', 'Insert: add at the end, then swap upward while smaller than the parent. O(log n).', 'Extract: take the top, move the last item to the top, then swap downward. O(log n).', 'Heaps power priority queues and heap sort.']));
  run('build', [5, 3, 8, 1, 9, 2]);
}

// ------------------------------------------------------------------ trie
export function trieSection(root, ctx) {
  const trie = new A.Trie(); let hl = new Set(), endHl = null; const word = h('input', { type: 'text', value: 'cat', maxlength: 12, 'aria-label': 'Word', style: { width: '130px' } }), host = h('div', { class: 'tree-host' }), msg = h('p', { class: 'explain' }, ''), list = h('p', { class: 'muted' });
  const clean = () => word.value.toLowerCase().replace(/[^a-z]/g, '');
  function draw() {
    let leaf = 0, maxD = 0; const pos = new Map();
    (function place(n, d) { maxD = Math.max(maxD, d); const ks = Object.keys(n.kids).sort(); if (!ks.length) { pos.set(n, { x: leaf++, d }); return; } const xs = ks.map(k => { place(n.kids[k], d + 1); return pos.get(n.kids[k]).x; }); pos.set(n, { x: (xs[0] + xs.at(-1)) / 2, d }); })(trie.root, 0);
    const W = Math.max(520, leaf * 56 + 40), X = p => 30 + p.x * 56, Y = p => 30 + p.d * 60; let s = '';
    pos.forEach((p, n) => Object.values(n.kids).forEach(c => { const q = pos.get(c); s += `<line x1="${X(p)}" y1="${Y(p)}" x2="${X(q)}" y2="${Y(q)}" class="te"/>`; }));
    pos.forEach((p, n) => { s += `<g class="tn trn${hl.has(n) ? ' hl' : ''}${n.end ? ' endw' : ''}"><circle cx="${X(p)}" cy="${Y(p)}" r="17"/>${n.end ? `<circle cx="${X(p)}" cy="${Y(p)}" r="21" class="ring"/>` : ''}<text x="${X(p)}" y="${Y(p) + 5}" text-anchor="middle">${n.ch || '•'}</text></g>`; });
    host.innerHTML = svgEl(W, maxD * 60 + 60, s, 'Trie');
    list.textContent = trie.words().length ? 'Words stored: ' + trie.words().join(', ') : 'No words stored yet.';
  }
  function animate(path, done) { let i = 0; hl = new Set(); const t = setInterval(() => { if (i >= path.length) { clearInterval(t); done?.(); return; } hl.add(path[i++]); draw(); }, 300); ctx.timers.push(t); }
  const need = () => { const w = clean(); if (!w) toast('Type a word using letters a to z.', 'err'); return w; };
  root.append(h('div', { class: 'controls' }, field('Word (letters a–z)', word),
    btn('Insert', () => { const w = need(); if (!w) return; const p = trie.insert(w); msg.textContent = `Inserted "${w}". Shared beginnings reuse existing nodes; the double ring marks where a word ends.`; animate(p); }, 'primary'),
    btn('Search whole word', () => { const w = need(); if (!w) return; const r = trie.walk(w); const ok = r.node && r.node.end; msg.textContent = ok ? `"${w}" is in the trie.` : r.node ? `"${w}" is only a prefix of other words; it was never inserted as a word.` : `"${w}" is not in the trie: the path stops early.`; animate(r.path); }),
    btn('Starts with…', () => { const w = need(); if (!w) return; const r = trie.walk(w); const ws = r.node ? trie.words(r.node, w) : []; msg.textContent = ws.length ? `Words starting with "${w}": ${ws.join(', ')}` : `No stored word starts with "${w}".`; animate(r.path); }),
    btn('Delete', () => { const w = need(); if (!w) return; msg.textContent = trie.remove(w) ? `Deleted "${w}" (unused branches were trimmed).` : `"${w}" is not stored.`; hl = new Set(); draw(); }),
    btn('Clear', () => { trie.root = { ch: '', kids: {}, end: false }; hl = new Set(); msg.textContent = 'Cleared.'; draw(); }, 'ghost')), host, msg, list,
    rules(['A trie stores words letter by letter. Each step down the tree is one letter.', 'Words that start the same share the same path, which saves space and makes prefix search fast.', 'Searching a word of length L costs O(L), no matter how many words are stored.', 'Used for autocomplete, spell checking and dictionary lookups.']));
  ['cat', 'car', 'cart', 'dog', 'do'].forEach(w => trie.insert(w)); msg.textContent = 'Example words loaded: cat, car, cart, dog, do. Try "Starts with…" using "ca".'; draw();
}

// ------------------------------------------------------------------ segment tree + Fenwick tree
export function rangeSection(root) {
  let mode = 'seg', a = [2, 5, 1, 4, 9, 3, 7, 6], seg, fen, status = null; const arrIn = h('input', { type: 'text', value: a.join(', '), 'aria-label': 'Array values', style: { width: '220px' } }), L = numIn(1, 'From index', 60), R = numIn(4, 'To index', 60), UI = numIn(3, 'Index', 60), UV = numIn(10, 'New value', 70);
  const host = h('div', {}), msg = h('p', { class: 'explain' }, ''); let vis = new Map(), pathHl = new Set();
  const build = () => { seg = new A.SegTree(a); fen = new A.Fenwick(a); vis = new Map(); pathHl = new Set(); draw(); };
  function drawSeg() {
    const nodes = seg.nodes(), n = a.length, SP = 62, W = Math.max(560, n * SP + 40), maxD = Math.max(...nodes.map(x => x.d)), pos = new Map(); nodes.forEach(x => pos.set(x.i, { x: 30 + ((x.l + x.r) / 2) * SP, y: 30 + x.d * 70 }));
    let s = ''; nodes.forEach(x => { if (x.l !== x.r) [2 * x.i, 2 * x.i + 1].forEach(c => { const p = pos.get(x.i), q = pos.get(c); s += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" class="te"/>`; }); });
    nodes.forEach(x => { const p = pos.get(x.i), st = vis.get(x.i) || (pathHl.has(x.i) ? 'upd' : ''); s += `<g class="sgn ${st}"><rect x="${p.x - 26}" y="${p.y - 20}" width="52" height="40" rx="7"/><text x="${p.x}" y="${p.y - 3}" text-anchor="middle" class="v">${x.v}</text><text x="${p.x}" y="${p.y + 13}" text-anchor="middle" class="r">[${x.l}${x.l === x.r ? '' : '..' + x.r}]</text></g>`; });
    return h('div', { class: 'tree-host', html: svgEl(W, maxD * 70 + 70, s, 'Segment tree of range sums') });
  }
  function drawFen() {
    const n = a.length, lb = i => i & -i;
    return h('div', { class: 'fen' }, h('p', { class: 'muted' }, 'Original array (positions start at 1 in a Fenwick tree)'), h('div', { class: 'cells wide' }, a.map((x, i) => h('div', { class: 'cell s' }, h('span', { class: 'ix' }, i + 1), x))),
      h('p', { class: 'muted' }, 'Fenwick array: tree[i] stores the sum of the last lowbit(i) items ending at i'), h('div', { class: 'cells wide' }, Array.from({ length: n }, (_, k) => k + 1).map(i => h('div', { class: 'cell s' + (pathHl.has(i) ? ' mid' : '') }, h('span', { class: 'ix' }, i), fen.t[i], h('small', { class: 'cov' }, `${i - lb(i) + 1}..${i}`)))));
  }
  function draw() { host.replaceChildren(mode === 'seg' ? drawSeg() : drawFen()); }
  const idxOk = (lo, hi) => Number.isInteger(lo) && Number.isInteger(hi) && lo >= 0 && hi < a.length && lo <= hi;
  const query = () => { const lo = +L.value, hi = +R.value; if (!idxOk(lo, hi)) return toast(`Use positions between 0 and ${a.length - 1}, with From ≤ To.`, 'err'); const exp = a.slice(lo, hi + 1).reduce((x, y) => x + y, 0);
    if (mode === 'seg') { const r = seg.query(lo, hi); vis = new Map(r.visits.map(x => [x.i, x.s])); pathHl = new Set(); msg.textContent = `Sum of positions ${lo} to ${hi} = ${r.sum}. Green nodes were fully inside the range and used directly, amber nodes were split further, grey nodes were skipped. Only ${r.visits.length} of ${seg.nodes().length} nodes were looked at.`; }
    else { const p2 = fen.prefix(hi + 1), p1 = fen.prefix(lo); pathHl = new Set([...p2.path, ...p1.path]); msg.textContent = `Sum = prefix(${hi + 1}) − prefix(${lo}) = ${p2.sum} − ${p1.sum} = ${p2.sum - p1.sum}. Highlighted cells are the few cells added up (each step drops the lowest set bit).`; }
    draw(); if (exp !== (mode === 'seg' ? seg.query(lo, hi).sum : fen.prefix(hi + 1).sum - fen.prefix(lo).sum)) toast('Internal check failed', 'err'); };
  const update = () => { const i = +UI.value, v = +UV.value; if (!Number.isInteger(i) || i < 0 || i >= a.length || !Number.isFinite(v)) return toast(`Index must be 0 to ${a.length - 1}.`, 'err');
    const d = v - a[i]; const sp = seg.update(i, v); const fp = fen.add(i + 1, d); a[i] = v; vis = new Map();
    if (mode === 'seg') { pathHl = new Set(sp); msg.textContent = `Updated position ${i} to ${v}. Only the ${sp.length} nodes from the leaf up to the root (highlighted) had to be recomputed: O(log n).`; } else { pathHl = new Set(fp); msg.textContent = `Updated position ${i} to ${v}. Only ${fp.length} Fenwick cells (highlighted) changed: O(log n).`; }
    arrIn.value = a.join(', '); draw(); };
  const modeSel = h('select', { 'aria-label': 'Structure', onchange: e => { mode = e.target.value; vis = new Map(); pathHl = new Set(); msg.textContent = ''; draw(); } }, h('option', { value: 'seg' }, 'Segment tree (range sums)'), h('option', { value: 'fen' }, 'Fenwick tree (prefix sums)'));
  root.append(h('div', { class: 'controls' }, field('Structure', modeSel), field('Array (3 to 10 numbers)', arrIn), btn('Use this array', () => { const v = arrIn.value.split(/[,\s]+/).filter(Boolean).map(Number); if (v.length < 3 || v.length > 10 || v.some(x => !Number.isFinite(x))) return toast('Enter 3 to 10 numbers.', 'err'); a = v; build(); msg.textContent = 'New array loaded.'; })),
    h('div', { class: 'controls' }, h('b', {}, 'Range sum'), field('From', L), field('To', R), btn('Query', query, 'primary'), h('b', { style: { marginLeft: '14px' } }, 'Change a value'), field('Position', UI), field('New value', UV), btn('Update', update)), host, msg,
    rules(['Problem: you have an array and many questions like "what is the sum from position 3 to 7?" mixed with changes to single values.', 'Adding up the range by hand is O(n) per question. Both trees below answer a question and apply an update in O(log n).', 'Segment tree: each node stores the sum of a range; the root covers everything and leaves cover one item.', 'Fenwick tree (binary indexed tree): the same idea in a plain array, shorter to code, but it answers prefix sums directly.']));
  build(); msg.textContent = 'Try "Query" for positions 1 to 4, then "Update" position 3.';
}

// ------------------------------------------------------------------ disjoint set (union-find)
export function dsuSection(root) {
  const N = 8; let d = new A.DSU(N), byRank = true, compress = true, hl = new Set(); const a = numIn(0, 'First element', 60), b = numIn(1, 'Second element', 60), host = h('div', {}), msg = h('p', { class: 'explain' }, 'Start: every element is in its own group.');
  function draw() {
    const kids = Array.from({ length: N }, () => []); d.p.forEach((p, i) => { if (p !== i) kids[p].push(i); });
    const tree = i => h('li', {}, h('span', { class: 'dnode' + (hl.has(i) ? ' hl' : '') + (d.p[i] === i ? ' root' : '') }, i), kids[i].length ? h('ul', {}, kids[i].map(tree)) : null);
    host.replaceChildren(h('div', { class: 'cells wide' }, d.p.map((p, i) => h('div', { class: 'cell s' + (hl.has(i) ? ' mid' : '') }, h('span', { class: 'ix' }, 'element ' + i), 'parent ' + p))),
      h('div', { class: 'forest' }, d.p.map((p, i) => p === i ? h('div', { class: 'groupbox' }, h('small', { class: 'muted' }, 'group (root ' + i + ')'), h('ul', { class: 'dtree' }, tree(i))) : null)));
  }
  const ok = x => Number.isInteger(x) && x >= 0 && x < N;
  const g = () => { const x = +a.value, y = +b.value; if (!ok(x) || !ok(y)) { toast(`Use element numbers from 0 to ${N - 1}.`, 'err'); return null; } return [x, y]; };
  root.append(h('div', { class: 'controls' }, field('Element A', a), field('Element B', b),
    btn('Union (join groups)', () => { const e = g(); if (!e) return; const r = d.union(e[0], e[1], byRank, compress); hl = new Set([...r.A.path, ...r.B.path]); msg.textContent = r.merged ? `Joined the group of ${e[0]} (root ${r.A.root}) with the group of ${e[1]} (root ${r.B.root}). Root ${r.into} became the new root${byRank ? ' (the taller tree stays on top)' : ''}.` : `${e[0]} and ${e[1]} are already in the same group (root ${r.A.root}).`; draw(); }, 'primary'),
    btn('Find (who is the leader?)', () => { const e = g(); if (!e) return; const r = d.find(e[0], compress); hl = new Set(r.path); msg.textContent = `Following parents from ${e[0]}: ${r.path.join(' → ')}. The root ${r.root} is the group's leader.${compress && r.path.length > 2 ? ' Path compression then pointed every visited element straight at the root.' : ''}`; draw(); }),
    btn('Connected?', () => { const e = g(); if (!e) return; const x = d.find(e[0], false).root, y = d.find(e[1], false).root; hl = new Set(); msg.textContent = x === y ? `Yes: ${e[0]} and ${e[1]} share leader ${x}.` : `No: leaders are ${x} and ${y}.`; draw(); }),
    btn('Reset', () => { d = new A.DSU(N); hl = new Set(); msg.textContent = 'Reset: every element is alone.'; draw(); }, 'ghost'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: true, onchange: e => { byRank = e.target.checked; } }), 'Union by rank'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: true, onchange: e => { compress = e.target.checked; } }), 'Path compression')), host, msg,
    rules(['Disjoint set union (union-find) tracks which items belong to the same group.', 'Each group is a tree; the root is the leader. Two items are in the same group if they have the same leader.', 'Union by rank keeps trees short and path compression flattens them while searching, so operations are almost O(1).', 'Used in Kruskal\'s minimum spanning tree, network connectivity and detecting cycles.']));
  [[0, 1], [2, 3], [1, 3]].forEach(([x, y]) => d.union(x, y, true, true)); msg.textContent = 'Example: 0–1, 2–3 and 1–3 were joined, so 0, 1, 2 and 3 form one group. Try Union 4 and 5, or Find 3.'; draw();
}
