// Pure algorithm "frame generators" used by the DSA laboratory. Each returns an array of frames to replay.
const MAX_FRAMES = 1500;

// ---------------------------------------------------------------- sorting
function recorder(src) {
  const a = [...src], frames = [], done = new Set(); let c = 0, s = 0;
  const snap = (o = {}) => { if (frames.length < MAX_FRAMES) frames.push({ arr: [...a], cmp: o.cmp || [], swap: o.swap || [], sorted: [...done], c, s, note: o.note || '' }); };
  return {
    a, frames, snap, done: i => done.add(i),
    cmp(i, j, note) { c++; snap({ cmp: [i, j], note: note || `Compare positions ${i} and ${j}: ${a[i]} vs ${a[j]}` }); },
    swap(i, j) { [a[i], a[j]] = [a[j], a[i]]; s++; snap({ swap: [i, j], note: `Swap positions ${i} and ${j}` }); },
    put(i, v, note) { a[i] = v; s++; snap({ swap: [i], note: note || `Write ${v} to position ${i}` }); },
    finish() { for (let i = 0; i < a.length; i++) done.add(i); snap({ note: 'Sorted.' }); return frames; }
  };
}

export const SORTS = {
  bubble: { name: 'Bubble Sort', time: 'O(n²)', best: 'O(n)', space: 'O(1)', stable: true,
    run(src) { const r = recorder(src), a = r.a, n = a.length; r.snap({ note: 'Initial array.' });
      for (let i = 0; i < n - 1; i++) { for (let j = 0; j < n - 1 - i; j++) { r.cmp(j, j + 1); if (a[j] > a[j + 1]) r.swap(j, j + 1); } r.done(n - 1 - i); } return r.finish(); } },
  selection: { name: 'Selection Sort', time: 'O(n²)', best: 'O(n²)', space: 'O(1)', stable: false,
    run(src) { const r = recorder(src), a = r.a, n = a.length; r.snap({ note: 'Initial array.' });
      for (let i = 0; i < n - 1; i++) { let m = i; for (let j = i + 1; j < n; j++) { r.cmp(j, m, `Is ${a[j]} smaller than the current minimum ${a[m]}?`); if (a[j] < a[m]) m = j; } if (m !== i) r.swap(i, m); r.done(i); } return r.finish(); } },
  insertion: { name: 'Insertion Sort', time: 'O(n²)', best: 'O(n)', space: 'O(1)', stable: true,
    run(src) { const r = recorder(src), a = r.a, n = a.length; r.snap({ note: 'Initial array.' });
      for (let i = 1; i < n; i++) { let j = i; while (j > 0) { r.cmp(j - 1, j); if (a[j - 1] > a[j]) { r.swap(j - 1, j); j--; } else break; } } return r.finish(); } },
  shell: { name: 'Shell Sort', time: 'O(n^1.5) typical', best: 'O(n log n)', space: 'O(1)', stable: false,
    run(src) { const r = recorder(src), a = r.a, n = a.length; r.snap({ note: 'Initial array.' });
      for (let g = Math.floor(n / 2); g > 0; g = Math.floor(g / 2)) for (let i = g; i < n; i++) { let j = i; while (j >= g) { r.cmp(j - g, j, `Gap ${g}: compare ${a[j - g]} and ${a[j]}`); if (a[j - g] > a[j]) { r.swap(j - g, j); j -= g; } else break; } } return r.finish(); } },
  merge: { name: 'Merge Sort', time: 'O(n log n)', best: 'O(n log n)', space: 'O(n)', stable: true,
    run(src) { const r = recorder(src), a = r.a; r.snap({ note: 'Initial array.' });
      (function ms(l, h) { if (h <= l) return; const m = (l + h) >> 1; ms(l, m); ms(m + 1, h);
        const L = a.slice(l, m + 1), R = a.slice(m + 1, h + 1); let i = 0, j = 0, k = l;
        while (i < L.length && j < R.length) { r.cmp(l + i, m + 1 + j, `Merge: compare ${L[i]} and ${R[j]}`); r.put(k++, L[i] <= R[j] ? L[i++] : R[j++]); }
        while (i < L.length) r.put(k++, L[i++]); while (j < R.length) r.put(k++, R[j++]); })(0, a.length - 1); return r.finish(); } },
  quick: { name: 'Quick Sort', time: 'O(n log n) average', best: 'O(n log n)', space: 'O(log n)', stable: false,
    run(src) { const r = recorder(src), a = r.a; r.snap({ note: 'Initial array. The last element of each range is the pivot.' });
      (function qs(lo, hi) { if (lo >= hi) { if (lo === hi) r.done(lo); return; } let i = lo;
        for (let j = lo; j < hi; j++) { r.cmp(j, hi, `Compare ${a[j]} with pivot ${a[hi]}`); if (a[j] < a[hi]) { if (i !== j) r.swap(i, j); i++; } }
        if (i !== hi) r.swap(i, hi); r.done(i); qs(lo, i - 1); qs(i + 1, hi); })(0, a.length - 1); return r.finish(); } },
  heap: { name: 'Heap Sort', time: 'O(n log n)', best: 'O(n log n)', space: 'O(1)', stable: false,
    run(src) { const r = recorder(src), a = r.a, n = a.length; r.snap({ note: 'Initial array. Build a max-heap, then move the maximum to the end repeatedly.' });
      const sift = (i, size) => { for (;;) { let m = i; const l = 2 * i + 1, rr = l + 1;
        if (l < size) { r.cmp(l, m, 'Compare child with parent'); if (a[l] > a[m]) m = l; }
        if (rr < size) { r.cmp(rr, m, 'Compare child with parent'); if (a[rr] > a[m]) m = rr; }
        if (m === i) return; r.swap(i, m); i = m; } };
      for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
      for (let e = n - 1; e > 0; e--) { r.swap(0, e); r.done(e); sift(0, e); } return r.finish(); } },
  counting: { name: 'Counting Sort', time: 'O(n + k)', best: 'O(n + k)', space: 'O(k)', stable: true,
    run(src) { const r = recorder(src), a = r.a, mx = Math.max(...a); r.snap({ note: 'Initial array. Count how often each value occurs.' });
      const cnt = new Array(mx + 1).fill(0); a.forEach((v, i) => { cnt[v]++; r.snap({ cmp: [i], note: `Count value ${v} (now ${cnt[v]} time${cnt[v] > 1 ? 's' : ''})` }); });
      let k = 0; for (let v = 0; v <= mx; v++) for (let c = 0; c < cnt[v]; c++) r.put(k++, v, `Write ${v} (it occurs ${cnt[v]} time${cnt[v] > 1 ? 's' : ''})`); return r.finish(); } },
  radix: { name: 'Radix Sort (LSD)', time: 'O(d · (n + k))', best: 'O(d · (n + k))', space: 'O(n + k)', stable: true,
    run(src) { const r = recorder(src), a = r.a, mx = Math.max(...a); r.snap({ note: 'Initial array. Sort by one decimal digit at a time, least significant first.' });
      for (let e = 1; Math.floor(mx / e) > 0; e *= 10) { const b = Array.from({ length: 10 }, () => []); a.slice().forEach(v => b[Math.floor(v / e) % 10].push(v));
        let k = 0; b.flat().forEach(v => r.put(k++, v, `Digit place ${e}: write ${v}`)); } return r.finish(); } },
  bucket: { name: 'Bucket Sort', time: 'O(n + k) average', best: 'O(n + k)', space: 'O(n + k)', stable: true,
    run(src) { const r = recorder(src), a = r.a, mx = Math.max(...a) + 1; r.snap({ note: 'Initial array. Spread values into 5 buckets by range, sort each bucket, then concatenate.' });
      const nb = 5, b = Array.from({ length: nb }, () => []); a.forEach(v => b[Math.min(nb - 1, Math.floor(v * nb / mx))].push(v));
      let k = 0; b.forEach((bk, bi) => { bk.sort((x, y) => x - y); bk.forEach(v => r.put(k++, v, `Bucket ${bi + 1}: write ${v}`)); }); return r.finish(); } }
};

// ---------------------------------------------------------------- searching
export const SEARCHES = {
  linear: { name: 'Linear Search', time: 'O(n)', space: 'O(1)', sorted: false },
  binary: { name: 'Binary Search', time: 'O(log n)', space: 'O(1)', sorted: true },
  recursive: { name: 'Recursive Binary Search', time: 'O(log n)', space: 'O(log n) call stack', sorted: true },
  jump: { name: 'Jump Search', time: 'O(√n)', space: 'O(1)', sorted: true },
  interpolation: { name: 'Interpolation Search', time: 'O(log log n) on uniform data', space: 'O(1)', sorted: true }
};
export function search(kind, arr, t) {
  const f = [], a = arr, n = a.length; const F = (o, note) => f.push({ arr: a, lo: null, hi: null, mid: null, tried: [], found: -1, ...o, note });
  const tried = [];
  if (kind === 'linear') { for (let i = 0; i < n; i++) { tried.push(i); if (a[i] === t) { F({ mid: i, tried: [...tried], found: i }, `a[${i}] = ${a[i]} equals ${t}. Found at index ${i}.`); return f; } F({ mid: i, tried: [...tried] }, `a[${i}] = ${a[i]} is not ${t}.`); } F({ tried: [...tried] }, `${t} is not in the array.`); return f; }
  if (kind === 'binary' || kind === 'recursive') { let lo = 0, hi = n - 1, depth = 0; while (lo <= hi) { const mid = (lo + hi) >> 1; tried.push(mid); const pre = kind === 'recursive' ? `Call ${++depth}: ` : '';
      if (a[mid] === t) { F({ lo, hi, mid, tried: [...tried], found: mid }, `${pre}a[${mid}] = ${a[mid]} equals ${t}. Found at index ${mid}.`); return f; }
      F({ lo, hi, mid, tried: [...tried] }, `${pre}Middle a[${mid}] = ${a[mid]} is ${a[mid] < t ? 'less' : 'greater'} than ${t}, so discard the ${a[mid] < t ? 'left' : 'right'} half.`); if (a[mid] < t) lo = mid + 1; else hi = mid - 1; }
    F({ tried: [...tried] }, `The window is empty. ${t} is not in the array.`); return f; }
  if (kind === 'jump') { const step = Math.max(1, Math.floor(Math.sqrt(n))); let prev = 0, cur = step;
    while (prev < n && a[Math.min(cur, n) - 1] < t) { tried.push(Math.min(cur, n) - 1); F({ lo: prev, hi: Math.min(cur, n) - 1, mid: Math.min(cur, n) - 1, tried: [...tried] }, `Jump by ${step}: block ends at ${a[Math.min(cur, n) - 1]}, which is less than ${t}.`); prev = cur; cur += step; }
    for (let i = prev; i < Math.min(cur, n); i++) { tried.push(i); if (a[i] === t) { F({ lo: prev, hi: Math.min(cur, n) - 1, mid: i, tried: [...tried], found: i }, `Scanning the block: a[${i}] = ${t}. Found.`); return f; } F({ lo: prev, hi: Math.min(cur, n) - 1, mid: i, tried: [...tried] }, `Scanning the block: a[${i}] = ${a[i]}.`); }
    F({ tried: [...tried] }, `${t} is not in the array.`); return f; }
  let lo = 0, hi = n - 1; // interpolation
  while (lo <= hi && t >= a[lo] && t <= a[hi]) { const mid = a[hi] === a[lo] ? lo : lo + Math.floor((t - a[lo]) * (hi - lo) / (a[hi] - a[lo])); tried.push(mid);
    if (a[mid] === t) { F({ lo, hi, mid, tried: [...tried], found: mid }, `Estimated position ${mid}: a[${mid}] = ${t}. Found.`); return f; }
    F({ lo, hi, mid, tried: [...tried] }, `Estimated position ${mid} from the value range; a[${mid}] = ${a[mid]}.`); if (a[mid] < t) lo = mid + 1; else hi = mid - 1; }
  F({ tried: [...tried] }, `${t} is outside the remaining range, so it is not in the array.`); return f;
}

// ---------------------------------------------------------------- graphs
// g = { nodes: [{id,x,y}], edges: [{a,b,w}], directed }
function adjacency(g) { const m = new Map(g.nodes.map(n => [n.id, []])); g.edges.forEach(e => { m.get(e.a)?.push({ to: e.b, w: e.w }); if (!g.directed) m.get(e.b)?.push({ to: e.a, w: e.w }); }); m.forEach(l => l.sort((x, y) => x.to - y.to)); return m; }
export const GRAPH_ALGOS = { bfs: 'Breadth-First Search', dfs: 'Depth-First Search', dijkstra: "Dijkstra's shortest paths", prim: "Prim's minimum spanning tree", kruskal: "Kruskal's minimum spanning tree" };
export function graphFrames(kind, g, start) {
  const adj = adjacency(g), f = [], visited = [], tree = [];
  const F = (o, note) => f.push({ visited: [...visited], current: null, frontier: [], tree: tree.map(t => [...t]), dist: null, note, ...o });
  F({}, `Start at node ${start}.`);
  if (kind === 'bfs') { const q = [start], seen = new Set([start]);
    while (q.length) { const u = q.shift(); visited.push(u); F({ current: u, frontier: [...q] }, `Dequeue ${u} and visit it. Queue: [${q.join(', ')}]`);
      for (const { to } of adj.get(u)) if (!seen.has(to)) { seen.add(to); q.push(to); tree.push([u, to]); F({ current: u, frontier: [...q] }, `Discover ${to} from ${u} and enqueue it.`); } } }
  else if (kind === 'dfs') { const seen = new Set();
    (function go(u, p) { seen.add(u); visited.push(u); if (p != null) tree.push([p, u]); F({ current: u, frontier: [] }, `Visit ${u}${p != null ? ` (from ${p})` : ''}.`);
      for (const { to } of adj.get(u)) if (!seen.has(to)) go(to, u); else F({ current: u }, `${to} was already visited, skip it.`); F({ current: p }, `Backtrack from ${u}.`); })(start, null); }
  else if (kind === 'dijkstra') { const dist = {}; g.nodes.forEach(n => dist[n.id] = Infinity); dist[start] = 0; const done = new Set(), pq = [[0, start]];
    while (pq.length) { pq.sort((x, y) => x[0] - y[0]); const [d, u] = pq.shift(); if (done.has(u)) continue; done.add(u); visited.push(u); F({ current: u, frontier: pq.map(x => x[1]), dist: { ...dist } }, `Settle node ${u} with distance ${d}.`);
      for (const { to, w } of adj.get(u)) if (d + w < dist[to]) { dist[to] = d + w; tree.push([u, to]); const k = tree.findIndex((t, i) => t[1] === to && i < tree.length - 1); if (k >= 0) tree.splice(k, 1); pq.push([dist[to], to]); F({ current: u, frontier: pq.map(x => x[1]), dist: { ...dist } }, `Relax ${u}→${to}: new distance ${dist[to]}.`); } } }
  else if (kind === 'prim') { const inT = new Set([start]); visited.push(start); F({ current: start }, `Start the tree at ${start}.`);
    while (inT.size < g.nodes.length) { let best = null; g.edges.forEach(e => { const a = inT.has(e.a), b = inT.has(e.b); if (a !== b && (!best || e.w < best.w)) best = e; }); if (!best) { F({}, 'The remaining nodes are not connected.'); break; }
      const nw = inT.has(best.a) ? best.b : best.a; inT.add(nw); visited.push(nw); tree.push([best.a, best.b]); F({ current: nw }, `Cheapest edge leaving the tree: ${best.a}–${best.b} (weight ${best.w}). Add node ${nw}.`); } }
  else if (kind === 'kruskal') { const p = {}; g.nodes.forEach(n => p[n.id] = n.id); const find = x => p[x] === x ? x : (p[x] = find(p[x]));
    [...g.edges].sort((a, b) => a.w - b.w).forEach(e => { if (find(e.a) !== find(e.b)) { p[find(e.a)] = find(e.b); tree.push([e.a, e.b]); if (!visited.includes(e.a)) visited.push(e.a); if (!visited.includes(e.b)) visited.push(e.b); F({ current: e.a }, `Edge ${e.a}–${e.b} (weight ${e.w}) joins two components. Keep it.`); } else F({ current: e.a }, `Edge ${e.a}–${e.b} (weight ${e.w}) would form a cycle. Skip it.`); }); }
  F({ dist: kind === 'dijkstra' ? f[f.length - 1].dist : null }, 'Done.'); return f;
}

// ---------------------------------------------------------------- recursion and backtracking
export function hanoi(n) {
  const pegs = [Array.from({ length: n }, (_, i) => n - i), [], []], f = []; let moves = 0;
  const snap = (note, mv) => f.push({ pegs: pegs.map(p => [...p]), note, mv, moves });
  snap('Start: move all disks from peg A to peg C using peg B.');
  (function go(k, a, b, c) { if (!k) return; go(k - 1, a, c, b); pegs[c].push(pegs[a].pop()); moves++; snap(`Move disk ${k} from ${'ABC'[a]} to ${'ABC'[c]}.`, [a, c]); go(k - 1, b, a, c); })(n, 0, 1, 2);
  snap(`Solved in ${moves} moves (2ⁿ − 1).`); return f;
}
export function nqueens(n) {
  const f = [], q = []; let sols = 0;
  const snap = (note, bad = false) => { if (f.length < MAX_FRAMES) f.push({ n, q: [...q], note, bad, sols }); };
  snap(`Place ${n} queens so none attack each other, one row at a time.`);
  (function go(r) { if (r === n) { sols++; snap(`Solution ${sols} found.`); return; }
    for (let c = 0; c < n; c++) { const ok = q.every((qc, qr) => qc !== c && Math.abs(qc - c) !== r - qr); q.push(c);
      if (ok) { snap(`Row ${r}: column ${c} is safe. Place a queen.`); go(r + 1); } else snap(`Row ${r}: column ${c} is attacked.`, true);
      q.pop(); if (ok) snap(`Backtrack from row ${r}, column ${c}.`); } })(0);
  snap(`Finished: ${sols} solution${sols === 1 ? '' : 's'}.`); return f;
}
export function permutations(items) {
  const f = [], path = [], used = new Set(), res = [];
  const snap = note => f.push({ path: [...path], items, res: res.map(r => [...r]), note });
  snap('Build every ordering by choosing an unused item at each position.');
  (function go() { if (path.length === items.length) { res.push([...path]); snap(`Complete: ${path.join('')}. Save it.`); return; }
    items.forEach((it, i) => { if (used.has(i)) return; used.add(i); path.push(it); snap(`Choose ${it}.`); go(); path.pop(); used.delete(i); snap(`Un-choose ${it} (backtrack).`); }); })();
  snap(`Finished: ${res.length} permutations.`); return f;
}
export function subsets(items) {
  const f = [], path = [], res = [];
  const snap = note => f.push({ path: [...path], items, res: res.map(r => [...r]), note });
  snap('For each item decide: include it or skip it.');
  (function go(i) { if (i === items.length) { res.push([...path]); snap(`Leaf reached. Save {${path.join(', ')}}.`); return; }
    path.push(items[i]); snap(`Include ${items[i]}.`); go(i + 1); path.pop(); snap(`Skip ${items[i]}.`); go(i + 1); })(0);
  snap(`Finished: ${res.length} subsets (2ⁿ).`); return f;
}
export function fibCalls(n) {
  const f = [], log = [], memo = new Map(); let calls = 0;
  const snap = note => f.push({ log: log.map(l => ({ ...l })), note, calls });
  (function fib(k, d) { calls++; const e = { d, k, ret: null }; log.push(e); snap(`Call fib(${k}).`); let r;
    if (k <= 1) r = k; else r = fib(k - 1, d + 1) + fib(k - 2, d + 1); e.ret = r; snap(`fib(${k}) returns ${r}.`); return r; })(n, 0);
  snap(`Finished with ${calls} calls. Without memoization the same subproblems repeat.`); return f;
}

// ---------------------------------------------------------------- dynamic programming
export function lcs(A, B) {
  const m = A.length, n = B.length, t = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0)), f = [];
  const snap = (cell, deps, note) => f.push({ t: t.map(r => [...r]), cell, deps, note, rows: ['∅', ...A], cols: ['∅', ...B] });
  snap(null, [], 'Row i and column j hold the LCS length of the first i letters of A and the first j letters of B.');
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    if (A[i - 1] === B[j - 1]) { t[i][j] = t[i - 1][j - 1] + 1; snap([i, j], [[i - 1, j - 1]], `${A[i - 1]} = ${B[j - 1]}: take the diagonal value + 1 = ${t[i][j]}.`); }
    else { t[i][j] = Math.max(t[i - 1][j], t[i][j - 1]); snap([i, j], [[i - 1, j], [i, j - 1]], `${A[i - 1]} ≠ ${B[j - 1]}: take the larger of the cell above and the cell to the left = ${t[i][j]}.`); } }
  snap(null, [], `Result: the longest common subsequence has length ${t[m][n]}.`); return f;
}
export function editDistance(A, B) {
  const m = A.length, n = B.length, t = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0)), f = [];
  const snap = (cell, deps, note) => f.push({ t: t.map(r => [...r]), cell, deps, note, rows: ['∅', ...A], cols: ['∅', ...B] });
  snap(null, [], 'The first row and column hold the cost of building one string from an empty string.');
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    if (A[i - 1] === B[j - 1]) { t[i][j] = t[i - 1][j - 1]; snap([i, j], [[i - 1, j - 1]], `${A[i - 1]} = ${B[j - 1]}: no edit needed, copy the diagonal (${t[i][j]}).`); }
    else { t[i][j] = 1 + Math.min(t[i - 1][j - 1], t[i - 1][j], t[i][j - 1]); snap([i, j], [[i - 1, j - 1], [i - 1, j], [i, j - 1]], `${A[i - 1]} ≠ ${B[j - 1]}: 1 + the smallest of replace, delete and insert = ${t[i][j]}.`); } }
  snap(null, [], `Result: ${t[m][n]} edit${t[m][n] === 1 ? '' : 's'} turn "${A}" into "${B}".`); return f;
}
export function knapsack(w, v, W) {
  const n = w.length, t = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0)), f = [];
  const snap = (cell, deps, note) => f.push({ t: t.map(r => [...r]), cell, deps, note, rows: ['no items', ...w.map((x, i) => `item ${i + 1} (w${x}, v${v[i]})`)], cols: Array.from({ length: W + 1 }, (_, i) => i) });
  snap(null, [], 'Rows are items considered so far; columns are the capacity available.');
  for (let i = 1; i <= n; i++) for (let c = 0; c <= W; c++) {
    if (w[i - 1] > c) { t[i][c] = t[i - 1][c]; snap([i, c], [[i - 1, c]], `Item ${i} (weight ${w[i - 1]}) does not fit in ${c}. Copy the cell above.`); }
    else { const skip = t[i - 1][c], take = v[i - 1] + t[i - 1][c - w[i - 1]]; t[i][c] = Math.max(skip, take); snap([i, c], [[i - 1, c], [i - 1, c - w[i - 1]]], `Skip = ${skip}, take = ${v[i - 1]} + ${t[i - 1][c - w[i - 1]]} = ${take}. Keep ${t[i][c]}.`); } }
  snap(null, [], `Result: the best total value is ${t[n][W]}.`); return f;
}
export function coinChange(coins, amt) {
  const INF = 1e9, t = [new Array(amt + 1).fill(INF)]; t[0][0] = 0; const f = [];
  const show = () => t.map(r => r.map(x => x >= INF ? '∞' : x));
  const snap = (cell, deps, note) => f.push({ t: show(), cell, deps, note, rows: ['fewest coins'], cols: Array.from({ length: amt + 1 }, (_, i) => i) });
  snap(null, [], 'dp[x] is the fewest coins that make amount x. dp[0] = 0.');
  for (let x = 1; x <= amt; x++) { const deps = []; for (const c of coins) if (c <= x) { deps.push([0, x - c]); if (t[0][x - c] + 1 < t[0][x]) t[0][x] = t[0][x - c] + 1; }
    snap([0, x], deps, deps.length ? `Best of ${deps.map(d => 'dp[' + d[1] + ']').join(', ')} plus one coin = ${t[0][x] >= INF ? '∞' : t[0][x]}.` : `No coin fits ${x}.`); }
  snap(null, [], t[0][amt] >= INF ? `Result: ${amt} cannot be made.` : `Result: ${t[0][amt]} coin${t[0][amt] === 1 ? '' : 's'}.`); return f;
}
