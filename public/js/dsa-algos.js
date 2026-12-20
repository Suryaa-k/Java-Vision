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
export const GRAPH_ALGOS = { bfs: 'Breadth-First Search', dfs: 'Depth-First Search', dijkstra: "Dijkstra's shortest paths", bellman: 'Bellman-Ford shortest paths', floyd: 'Floyd-Warshall (all pairs)', prim: "Prim's minimum spanning tree", kruskal: "Kruskal's minimum spanning tree", topo: 'Topological sort', cycle: 'Cycle detection', scc: 'Strongly connected components' };
export const NEEDS_DIRECTED = new Set(['topo', 'scc']);
export function graphFrames(kind, g, start) {
  if (['bellman', 'floyd', 'topo', 'cycle', 'scc'].includes(kind)) return graphFramesExt(kind, g, start);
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

// ---------------------------------------------------------------- extra graph algorithms
function graphFramesExt(kind, g, start) {
  const adj = adjacency(g), f = [], visited = [], tree = [];
  const F = (o, note) => f.push({ visited: [...visited], current: null, frontier: [], tree: tree.map(t => [...t]), dist: null, note, ...o });
  const ids = g.nodes.map(n => n.id), idx = new Map(ids.map((id, i) => [id, i]));
  const arcs = []; g.edges.forEach(e => { arcs.push([e.a, e.b, e.w]); if (!g.directed) arcs.push([e.b, e.a, e.w]); });

  if (kind === 'bellman') {
    const dist = {}, par = {}; ids.forEach(i => dist[i] = Infinity); dist[start] = 0;
    const rebuild = () => { tree.length = 0; Object.entries(par).forEach(([to, from]) => tree.push([from, +to])); };
    F({ dist: { ...dist }, current: start }, `Start: distance to ${start} is 0, everything else is ∞. We will relax every edge up to ${ids.length - 1} times.`);
    let changed = true;
    for (let pass = 1; pass < ids.length && changed; pass++) { changed = false;
      for (const [a, b, w] of arcs) if (dist[a] !== Infinity && dist[a] + w < dist[b]) { dist[b] = dist[a] + w; par[b] = a; changed = true; rebuild(); visited.includes(b) || visited.push(b); F({ dist: { ...dist }, current: b }, `Pass ${pass}: edge ${a}→${b} (weight ${w}) gives a shorter route to ${b}: ${dist[b]}.`); } 
      if (!changed) F({ dist: { ...dist } }, `Pass ${pass}: nothing improved, so we can stop early.`); }
    const neg = arcs.find(([a, b, w]) => dist[a] !== Infinity && dist[a] + w < dist[b]);
    F({ dist: { ...dist } }, neg ? `Edge ${neg[0]}→${neg[1]} can still be improved, so there is a negative cycle and shortest paths are undefined.` : 'One more check pass finds no improvement: no negative cycle. Done.');
    return f;
  }
  if (kind === 'floyd') {
    const n = ids.length, d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : Infinity));
    arcs.forEach(([a, b, w]) => { d[idx.get(a)][idx.get(b)] = Math.min(d[idx.get(a)][idx.get(b)], w); });
    const M = (cell, k, note) => F({ matrix: { labels: ids, d: d.map(r => [...r]), cell, k } }, note);
    M(null, null, 'Start: the table holds direct edge weights (0 on the diagonal, ∞ where there is no edge).');
    for (let k = 0; k < n; k++) { M(null, k, `Allow node ${ids[k]} as an intermediate stop.`);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) { d[i][j] = d[i][k] + d[k][j]; M([i, j], k, `Going ${ids[i]}→${ids[k]}→${ids[j]} costs ${d[i][j]}, which beats the old route. Update.`); } }
    M(null, null, 'Done: each cell is the shortest distance from the row node to the column node.'); return f;
  }
  if (kind === 'topo') {
    const indeg = {}; ids.forEach(i => indeg[i] = 0); arcs.forEach(([, b]) => indeg[b]++);
    const q = ids.filter(i => indeg[i] === 0).sort((a, b) => a - b), order = [];
    F({ frontier: [...q], order: [] }, `Nodes with no incoming edges can go first: [${q.join(', ')}].`);
    while (q.length) { q.sort((a, b) => a - b); const u = q.shift(); order.push(u); visited.push(u);
      for (const { to } of adj.get(u)) { indeg[to]--; if (indeg[to] === 0) q.push(to); }
      F({ current: u, frontier: [...q], order: [...order] }, `Take ${u}, remove its outgoing edges. Order so far: ${order.join(' → ')}.`); }
    F({ order: [...order] }, order.length === ids.length ? `Topological order: ${order.join(' → ')}.` : 'Some nodes were never freed: the graph has a cycle, so no topological order exists.'); return f;
  }
  if (kind === 'cycle') {
    const color = {}; ids.forEach(i => color[i] = 0); let found = null; const stack = [];
    (function dfs(u, p) { if (found) return; color[u] = 1; stack.push(u); visited.push(u); F({ current: u }, `Enter ${u} (it is now "on the current path").`);
      for (const { to } of adj.get(u)) { if (found) return;
        if (!g.directed && to === p) continue;
        if (color[to] === 1) { const cyc = stack.slice(stack.indexOf(to)); found = cyc; for (let i = 0; i < cyc.length; i++) tree.push([cyc[i], cyc[(i + 1) % cyc.length]]); F({ current: to }, `Edge ${u}→${to} leads back to a node on the current path: cycle ${cyc.join(' → ')} → ${to}.`); return; }
        if (color[to] === 0) dfs(to, u); }
      if (found) return; stack.pop(); color[u] = 2; F({ current: u }, `${u} is finished (no cycle through it so far).`); })(start, null);
    if (!found) F({}, 'No cycle was found from this start node. (Pick another start node to check the rest of the graph.)'); return f;
  }
  // scc: Kosaraju
  const seen = new Set(), finish = [];
  F({}, 'Step 1: run a depth-first search and note the order in which nodes finish.');
  (function go(u) { seen.add(u); visited.push(u); F({ current: u }, `Visit ${u}.`); for (const { to } of adj.get(u)) if (!seen.has(to)) go(to); finish.push(u); F({ current: u }, `${u} finished. Finish order: ${finish.join(', ')}.`); })(start);
  ids.forEach(i => { if (!seen.has(i)) (function go(u) { seen.add(u); visited.push(u); for (const { to } of adj.get(u)) if (!seen.has(to)) go(to); finish.push(u); })(i); });
  const radj = new Map(ids.map(i => [i, []])); g.edges.forEach(e => radj.get(e.b)?.push(e.a)); if (!g.directed) g.edges.forEach(e => radj.get(e.a)?.push(e.b));
  const comp = {}; let c = 0; visited.length = 0;
  F({ comp: {} }, 'Step 2: reverse every edge, then explore from nodes in reverse finish order. Each exploration is one strongly connected component.');
  for (const u of [...finish].reverse()) if (comp[u] === undefined) { const stk = [u]; comp[u] = c; while (stk.length) { const x = stk.pop(); for (const y of radj.get(x)) if (comp[y] === undefined) { comp[y] = c; stk.push(y); } }
    F({ comp: { ...comp }, current: u }, `Component ${c + 1}: ${ids.filter(i => comp[i] === c).join(', ')}.`); c++; }
  F({ comp: { ...comp } }, `Found ${c} strongly connected component${c === 1 ? '' : 's'}. Nodes of the same colour can all reach each other.`); return f;
}

// ---------------------------------------------------------------- red-black tree (CLRS) with an event log
export class RBTree {
  constructor() { this.NIL = { c: 'B', nil: true }; this.NIL.l = this.NIL.r = this.NIL.p = this.NIL; this.root = this.NIL; this.log = []; }
  _rotL(x) { const N = this.NIL, y = x.r; x.r = y.l; if (y.l !== N) y.l.p = x; y.p = x.p; if (x.p === N) this.root = y; else if (x === x.p.l) x.p.l = y; else x.p.r = y; y.l = x; x.p = y; this.log.push(`Rotate left around ${x.v}`); }
  _rotR(x) { const N = this.NIL, y = x.l; x.l = y.r; if (y.r !== N) y.r.p = x; y.p = x.p; if (x.p === N) this.root = y; else if (x === x.p.r) x.p.r = y; else x.p.l = y; y.r = x; x.p = y; this.log.push(`Rotate right around ${x.v}`); }
  find(v) { let n = this.root; const path = []; while (n !== this.NIL) { path.push(n.v); if (v === n.v) return { node: n, path }; n = v < n.v ? n.l : n.r; } return { node: null, path }; }
  insert(v) {
    const N = this.NIL; this.log = [];
    if (this.find(v).node) { this.log.push(`${v} is already in the tree`); return false; }
    let y = N, x = this.root; while (x !== N) { y = x; x = v < x.v ? x.l : x.r; }
    const z = { v, c: 'R', l: N, r: N, p: y }; if (y === N) this.root = z; else if (v < y.v) y.l = z; else y.r = z;
    this.log.push(`Insert ${v} as a RED leaf`);
    while (z.p.c === 'R') {
      const gp = z.p.p, left = z.p === gp.l, u = left ? gp.r : gp.l;
      if (u.c === 'R') { z.p.c = 'B'; u.c = 'B'; gp.c = 'R'; this.log.push(`Parent and uncle are red: recolor them black and grandparent ${gp.v} red`); z.p === gp && 0; return this._cont(gp); }
      if (left) { let zz = z; if (z === z.p.r) { zz = z.p; this._rotL(zz); } zz.p.c = 'B'; zz.p.p.c = 'R'; this._rotR(zz.p.p); }
      else { let zz = z; if (z === z.p.l) { zz = z.p; this._rotR(zz); } zz.p.c = 'B'; zz.p.p.c = 'R'; this._rotL(zz.p.p); }
      break;
    }
    this.root.c = 'B'; return true;
  }
  _cont(z) { // continue the fix-up loop from node z (after a recolor)
    while (z.p.c === 'R') {
      const gp = z.p.p, left = z.p === gp.l, u = left ? gp.r : gp.l;
      if (u.c === 'R') { z.p.c = 'B'; u.c = 'B'; gp.c = 'R'; this.log.push(`Parent and uncle are red: recolor them black and grandparent ${gp.v} red`); z = gp; continue; }
      if (left) { if (z === z.p.r) { z = z.p; this._rotL(z); } z.p.c = 'B'; z.p.p.c = 'R'; this._rotR(z.p.p); }
      else { if (z === z.p.l) { z = z.p; this._rotR(z); } z.p.c = 'B'; z.p.p.c = 'R'; this._rotL(z.p.p); }
      break;
    }
    this.root.c = 'B'; return true;
  }
  _tr(u, v) { if (u.p === this.NIL) this.root = v; else if (u === u.p.l) u.p.l = v; else u.p.r = v; v.p = u.p; }
  _min(n) { while (n.l !== this.NIL) n = n.l; return n; }
  delete(v) {
    const N = this.NIL; this.log = []; const z = this.find(v).node; if (!z) { this.log.push(`${v} is not in the tree`); return false; }
    let y = z, yc = y.c, x; this.log.push(`Delete ${v}`);
    if (z.l === N) { x = z.r; this._tr(z, z.r); } else if (z.r === N) { x = z.l; this._tr(z, z.l); }
    else { y = this._min(z.r); yc = y.c; x = y.r; this.log.push(`Two children: replace with in-order successor ${y.v}`);
      if (y.p === z) x.p = y; else { this._tr(y, y.r); y.r = z.r; y.r.p = y; } this._tr(z, y); y.l = z.l; y.l.p = y; y.c = z.c; }
    if (yc === 'B') { this.log.push('A black node was removed, so some paths are one black node short. Fix up:'); this._fixDel(x); }
    N.p = N; N.l = N; N.r = N; N.c = 'B'; return true;
  }
  _fixDel(x) {
    while (x !== this.root && x.c === 'B') {
      const left = x === x.p.l; let w = left ? x.p.r : x.p.l; const rot1 = left ? '_rotL' : '_rotR', rot2 = left ? '_rotR' : '_rotL', near = left ? 'l' : 'r', far = left ? 'r' : 'l';
      if (w.c === 'R') { w.c = 'B'; x.p.c = 'R'; this[rot1](x.p); w = left ? x.p.r : x.p.l; this.log.push('Sibling is red: recolor and rotate to make it black'); }
      if (w[near].c === 'B' && w[far].c === 'B') { w.c = 'R'; x = x.p; this.log.push('Sibling and its children are black: recolor sibling red and move up'); }
      else { if (w[far].c === 'B') { w[near].c = 'B'; w.c = 'R'; this[rot2](w); w = left ? x.p.r : x.p.l; }
        w.c = x.p.c; x.p.c = 'B'; w[far].c = 'B'; this[rot1](x.p); x = this.root; this.log.push('Rotate and recolor to restore the black height'); }
    }
    x.c = 'B';
  }
  // validation used by tests: BST order, no red-red, equal black height, black root
  validate() {
    const N = this.NIL; if (this.root.c !== 'B') return 'root is not black';
    let err = null; const walk = (n, lo, hi) => { if (n === N) return 1; if (n.v <= lo || n.v >= hi) err = 'BST order broken'; if (n.c === 'R' && (n.l.c === 'R' || n.r.c === 'R')) err = 'red node with red child';
      const a = walk(n.l, lo, n.v), b = walk(n.r, n.v, hi); if (a !== b) err = 'black heights differ'; return a + (n.c === 'B' ? 1 : 0); };
    walk(this.root, -Infinity, Infinity); return err;
  }
}

// ---------------------------------------------------------------- heap (min or max) with step frames
export function heapOp(arr, op, value, isMin) {
  const a = [...arr], f = [], better = (x, y) => isMin ? x < y : x > y; const F = (hi, note) => f.push({ arr: [...a], hi: [...hi], note });
  const kind = isMin ? 'smaller' : 'larger';
  if (op === 'insert') { a.push(value); let i = a.length - 1; F([i], `Add ${value} at the end of the array (the next free slot in the tree).`);
    while (i > 0) { const p = (i - 1) >> 1; if (better(a[i], a[p])) { [a[i], a[p]] = [a[p], a[i]]; F([i, p], `${a[p]} is ${kind} than its parent ${a[i]}, so swap them (sift up).`); i = p; } else { F([i, p], `${a[i]} is not ${kind} than its parent ${a[p]}. It stays here.`); break; } } F([], 'Heap property restored.'); }
  else if (op === 'extract') { if (!a.length) { F([], 'The heap is empty.'); return f; } const top = a[0]; F([0], `The ${isMin ? 'minimum' : 'maximum'} is always at the root: ${top}.`);
    const last = a.pop(); if (a.length) { a[0] = last; F([0], `Move the last element ${last} to the root and remove ${top}.`); let i = 0;
      for (;;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < a.length && better(a[l], a[m])) m = l; if (r < a.length && better(a[r], a[m])) m = r; if (m === i) { F([i], `${a[i]} is in the right place.`); break; } [a[i], a[m]] = [a[m], a[i]]; F([i, m], `Swap with the ${kind} child (sift down).`); i = m; } }
    f.at(-1).note += ` Extracted ${top}.`; f.at(-1).extracted = top; }
  else if (op === 'build') { value.forEach(v => a.push(v)); F([], 'Numbers placed in the array in the order given. This is not a heap yet.');
    for (let s = (a.length >> 1) - 1; s >= 0; s--) { let i = s; for (;;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < a.length && better(a[l], a[m])) m = l; if (r < a.length && better(a[r], a[m])) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; F([i, m], `Sift down from position ${s}: swap ${a[m]} and ${a[i]}.`); i = m; } }
    F([], 'Every parent is now ' + (isMin ? 'smaller' : 'larger') + ' than its children: a valid heap.'); }
  return f;
}

// ---------------------------------------------------------------- trie
export class Trie {
  constructor() { this.root = { ch: '', kids: {}, end: false }; }
  insert(w) { let n = this.root; const path = [n]; for (const c of w) { n = n.kids[c] ||= { ch: c, kids: {}, end: false }; path.push(n); } n.end = true; return path; }
  walk(w) { let n = this.root; const path = [n]; for (const c of w) { n = n.kids[c]; if (!n) return { path, node: null }; path.push(n); } return { path, node: n }; }
  words(node = this.root, pre = '', out = []) { if (node.end) out.push(pre); Object.keys(node.kids).sort().forEach(c => this.words(node.kids[c], pre + c, out)); return out; }
  remove(w) { const { path, node } = this.walk(w); if (!node || !node.end) return false; node.end = false; for (let i = path.length - 1; i > 0; i--) { if (path[i].end || Object.keys(path[i].kids).length) break; delete path[i - 1].kids[path[i].ch]; } return true; }
}

// ---------------------------------------------------------------- segment tree (sum), Fenwick tree, disjoint set
export class SegTree {
  constructor(a) { this.n = a.length; this.t = new Array(4 * this.n).fill(0); this.a = [...a]; this._build(1, 0, this.n - 1); }
  _build(i, l, r) { if (l === r) { this.t[i] = this.a[l]; return; } const m = (l + r) >> 1; this._build(2 * i, l, m); this._build(2 * i + 1, m + 1, r); this.t[i] = this.t[2 * i] + this.t[2 * i + 1]; }
  nodes() { const out = []; (function go(s, i, l, r, d) { out.push({ i, l, r, d, v: s.t[i] }); if (l === r) return; const m = (l + r) >> 1; go(s, 2 * i, l, m, d + 1); go(s, 2 * i + 1, m + 1, r, d + 1); })(this, 1, 0, this.n - 1, 0); return out; }
  query(ql, qr) { const visits = []; const go = (i, l, r) => { if (qr < l || r < ql) { visits.push({ i, s: 'out' }); return 0; } if (ql <= l && r <= qr) { visits.push({ i, s: 'in' }); return this.t[i]; } visits.push({ i, s: 'part' }); const m = (l + r) >> 1; return go(2 * i, l, m) + go(2 * i + 1, m + 1, r); }; return { sum: go(1, 0, this.n - 1), visits }; }
  update(p, v) { const path = []; const go = (i, l, r) => { path.push(i); if (l === r) { this.t[i] = v; this.a[l] = v; return; } const m = (l + r) >> 1; if (p <= m) go(2 * i, l, m); else go(2 * i + 1, m + 1, r); this.t[i] = this.t[2 * i] + this.t[2 * i + 1]; }; go(1, 0, this.n - 1); return path; }
}
export class Fenwick {
  constructor(a) { this.n = a.length; this.a = [...a]; this.t = new Array(this.n + 1).fill(0); a.forEach((v, i) => this.add(i + 1, v)); }
  add(i, d) { const path = []; for (; i <= this.n; i += i & -i) { this.t[i] += d; path.push(i); } return path; }
  prefix(i) { const path = []; let s = 0; for (; i > 0; i -= i & -i) { s += this.t[i]; path.push(i); } return { sum: s, path }; }
}
export class DSU {
  constructor(n) { this.p = Array.from({ length: n }, (_, i) => i); this.r = new Array(n).fill(0); }
  find(x, compress) { const path = [x]; while (this.p[x] !== x) { x = this.p[x]; path.push(x); } if (compress) for (const y of path) this.p[y] = x; return { root: x, path }; }
  union(a, b, byRank, compress) { const A = this.find(a, compress), B = this.find(b, compress); if (A.root === B.root) return { merged: false, A, B }; let ra = A.root, rb = B.root;
    if (byRank) { if (this.r[ra] < this.r[rb]) [ra, rb] = [rb, ra]; this.p[rb] = ra; if (this.r[ra] === this.r[rb]) this.r[ra]++; } else this.p[ra] = rb; return { merged: true, A, B, into: byRank ? ra : rb }; }
}
