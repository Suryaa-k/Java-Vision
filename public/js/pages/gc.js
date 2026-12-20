import { h } from '../dom.js';
import { createPlayer } from '../player.js';

// A conceptual model of mark-and-sweep garbage collection. Objects, roots and references are editable.
const SCENARIOS = {
  reassign: { title: 'Reassigning a variable', code: 'Person a = new Person("Asha");\na = new Person("Ravi");   // the first object is now unreachable',
    roots: { a: 'P2' }, objs: { P1: { label: 'Person("Asha")', refs: [] }, P2: { label: 'Person("Ravi")', refs: [] } }, tip: 'Asha has no variable pointing to it any more. Press "Run garbage collection" to see it removed.' },
  list: { title: 'A linked list', code: 'Node head = new Node(1);\nhead.next = new Node(2);\nhead.next.next = new Node(3);\nhead.next.next.next = new Node(4);',
    roots: { head: 'N1' }, objs: { N1: { label: 'Node 1', refs: ['N2'] }, N2: { label: 'Node 2', refs: ['N3'] }, N3: { label: 'Node 3', refs: ['N4'] }, N4: { label: 'Node 4', refs: [] } }, tip: 'Try "head = null": the whole chain becomes garbage. Or cut the link N2 → N3 to free only the tail.' },
  shared: { title: 'A shared object', code: 'Shape x = new Shape();\nShape y = x;               // two variables, one object',
    roots: { x: 'S', y: 'S' }, objs: { S: { label: 'Shape', refs: ['D'] }, D: { label: 'Color', refs: [] } }, tip: 'Set x = null and run GC: nothing is freed because y still reaches the object. Then set y = null too.' },
  cycle: { title: 'Objects that point at each other', code: 'A a = new A();\nB b = new B();\na.other = b;\nb.other = a;               // a cycle\na = null; b = null;',
    roots: { r: 'A' }, objs: { A: { label: 'A', refs: ['B'] }, B: { label: 'B', refs: ['A'] } }, tip: 'Set r = null. A and B still point at each other, yet Java frees both, because GC asks "can the program still reach it?", not "does anything point at it?".' }
};

export async function mount(view) {
  let key = 'reassign', st, player = null;
  const stage = h('div', {}), msg = h('p', { class: 'explain' }, ''), codeEl = h('pre', { class: 'codeblock' }), tipEl = h('p', { class: 'note' }), actions = h('div', { class: 'controls' }), host = h('div', {});
  const load = k => { key = k; const sc = SCENARIOS[k]; st = { roots: { ...sc.roots }, objs: Object.fromEntries(Object.entries(sc.objs).map(([i, o]) => [i, { ...o, refs: [...o.refs] }])) }; codeEl.textContent = sc.code; tipEl.textContent = sc.tip; msg.textContent = 'Roots are the variables your program is using right now. Anything reachable from a root is alive.'; stop(); draw(); buildActions(); };
  const stop = () => { player?.destroy(); player = null; host.replaceChildren(); };

  function reachable() { const seen = new Set(), q = Object.values(st.roots).filter(Boolean); while (q.length) { const x = q.shift(); if (seen.has(x) || !st.objs[x]) continue; seen.add(x); q.push(...st.objs[x].refs); } return seen; }

  function draw(frame) {
    const f = frame || { marked: new Set(), garbage: new Set(), removed: new Set(), current: null };
    const objs = f.objs || st.objs, ids = Object.keys(objs), svgNS = 'http://www.w3.org/2000/svg';
    const rootCol = h('div', { class: 'gcol' }, h('h3', {}, 'Roots (variables)'), ...Object.entries(st.roots).map(([n, t]) => h('div', { class: 'gc-root', 'data-root': n }, h('b', {}, n), t ? ' → ' + t : ' = null')));
    const heapCol = h('div', { class: 'gcol gheap' }, h('h3', {}, 'Heap'), ...ids.map(id => h('div', { class: 'gc-obj' + (f.marked.has(id) ? ' marked' : '') + (f.garbage.has(id) ? ' garbage' : '') + (f.removed.has(id) ? ' removed' : '') + (f.current === id ? ' cur' : ''), 'data-id': id }, h('b', {}, id), h('span', {}, objs[id].label), f.marked.has(id) ? h('em', {}, 'marked: alive') : f.garbage.has(id) ? h('em', {}, 'unreachable') : null)));
    const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class', 'arrows gcarrows'); svg.setAttribute('aria-hidden', 'true');
    const box = h('div', { class: 'gc-stage' }, svg, rootCol, heapCol); stage.replaceChildren(box);
    requestAnimationFrame(() => {
      const b = box.getBoundingClientRect(); svg.setAttribute('width', box.scrollWidth); svg.setAttribute('height', box.scrollHeight);
      svg.innerHTML = '<defs><marker id="gah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
      const rc = el => { const r = el.getBoundingClientRect(); return { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, b: r.bottom - b.top, cx: (r.left + r.right) / 2 - b.left, cy: (r.top + r.bottom) / 2 - b.top }; };
      const line = (A, B, cls) => { let x1 = A.r, y1 = A.cy, x2 = B.l, y2 = B.cy; if (B.l < A.r) { x1 = A.cx; y1 = A.b; x2 = B.cx; y2 = B.t; if (B.t < A.b) { y1 = A.t; y2 = B.b; } } const p = document.createElementNS(svgNS, 'path'); const dx = Math.abs(x2 - x1) / 2 + 20; p.setAttribute('d', x1 === A.r ? `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}` : `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`); p.setAttribute('class', 'arrow-path ' + cls); p.setAttribute('marker-end', 'url(#gah)'); svg.append(p); };
      Object.entries(st.roots).forEach(([n, t]) => { if (!t) return; const a = box.querySelector(`[data-root="${n}"]`), o = box.querySelector(`[data-id="${t}"]`); if (a && o) line(rc(a), rc(o), 'rootline'); });
      ids.forEach(id => objs[id].refs.forEach(t => { const a = box.querySelector(`[data-id="${id}"]`), o = box.querySelector(`[data-id="${t}"]`); if (a && o && a !== o) line(rc(a), rc(o), f.removed.has(id) ? 'dim' : ''); }));
    });
  }

  function buildActions() {
    actions.replaceChildren(...Object.keys(st.roots).filter(n => st.roots[n]).map(n => h('button', { class: 'btn small', type: 'button', onclick: () => { st.roots[n] = null; stop(); msg.textContent = `${n} = null. The variable no longer points at anything.`; draw(); buildActions(); } }, `Set ${n} = null`)),
      ...Object.entries(st.objs).flatMap(([id, o]) => o.refs.map(t => h('button', { class: 'btn small', type: 'button', onclick: () => { o.refs = o.refs.filter(x => x !== t); stop(); msg.textContent = `Removed the reference ${id} → ${t}.`; draw(); buildActions(); } }, `Cut ${id} → ${t}`))),
      h('button', { class: 'btn primary', type: 'button', onclick: runGC }, 'Run garbage collection'), h('button', { class: 'btn ghost', type: 'button', onclick: () => load(key) }, 'Reset scenario'));
  }

  function runGC() {
    stop(); const frames = [], live = reachable(), marked = new Set(), q = Object.values(st.roots).filter(Boolean), seen = new Set();
    const before = st.objs, F = (o, note) => frames.push({ marked: new Set(marked), garbage: new Set(), removed: new Set(), current: null, note, objs: before, ...o });
    F({}, 'Phase 1, MARK: start from the roots (the variables) and follow every reference. Everything we reach is alive.');
    while (q.length) { const x = q.shift(); if (seen.has(x) || !st.objs[x]) continue; seen.add(x); marked.add(x); F({ current: x }, `Mark ${x} (${st.objs[x].label}) as alive.`); q.push(...st.objs[x].refs); }
    const dead = Object.keys(st.objs).filter(i => !live.has(i));
    if (!dead.length) { F({}, 'Phase 2, SWEEP: every object was reached, so there is nothing to free. All memory stays in use.'); }
    else { F({ garbage: new Set(dead) }, `Phase 2, SWEEP: ${dead.join(', ')} ${dead.length === 1 ? 'was' : 'were'} never reached. ${dead.length === 1 ? 'It is' : 'They are'} garbage.`);
      const gone = new Set(); dead.forEach(d => { gone.add(d); F({ garbage: new Set(dead.filter(x => !gone.has(x))), removed: new Set(gone) }, `Free the memory used by ${d} (${st.objs[d].label}).`); });
      F({ removed: new Set(gone) }, `Done. ${dead.length} object${dead.length === 1 ? '' : 's'} freed. You never had to call free() or delete in Java.`); }
    const final = Object.fromEntries(Object.entries(st.objs).filter(([i]) => live.has(i)));
    player = createPlayer({ total: frames.length, onChange: i => { msg.textContent = frames[i].note; draw(frames[i]); if (i === frames.length - 1) { st.objs = final; Object.values(st.objs).forEach(o => { o.refs = o.refs.filter(r => st.objs[r]); }); setTimeout(() => { if (player && player.index === frames.length - 1) { buildActions(); } }, 0); } } });
    host.replaceChildren(player.el); msg.textContent = frames[0].note; draw(frames[0]); player.play();
  }

  view.append(h('div', { class: 'page-h' }, h('div', {}, h('h1', {}, 'Garbage Collection'), h('p', { class: 'sub' }, 'See how Java frees memory automatically: mark what is reachable, sweep away the rest.')),
    h('div', { class: 'toolbar' }, h('label', { class: 'field' }, h('span', {}, 'Scenario'), h('select', { 'aria-label': 'Scenario', onchange: e => load(e.target.value) }, ...Object.entries(SCENARIOS).map(([k, s]) => h('option', { value: k }, s.title)))))),
    h('div', { class: 'gc-grid' }, h('div', {}, h('h4', {}, 'The Java code behind this picture'), codeEl, tipEl), h('div', {}, actions, host, msg, stage)),
    h('div', { class: 'panel pad' }, h('h3', {}, 'How it works in real Java'), h('ul', { class: 'plain' },
      h('li', {}, 'You create objects with new. Java stores them on the heap and never asks you to free them.'),
      h('li', {}, 'The garbage collector periodically finds objects that no running code can reach any more, and reclaims their memory.'),
      h('li', {}, 'Real JVMs are more sophisticated: they split the heap into a young generation (new objects, collected often because most die quickly) and an old generation (survivors, collected rarely), and many collectors work while your program runs.'),
      h('li', {}, 'System.gc() is only a polite request, not a command, so do not rely on it.'),
      h('li', {}, 'A "memory leak" in Java usually means you are still holding a reference (for example in a list or static field) to something you no longer need, so it stays reachable.'))),
    h('p', { class: 'note' }, 'This is a teaching model with objects you can edit. It is not read from a running JVM, so it shows the idea of mark-and-sweep rather than the exact behaviour of a specific collector.'));
  load('reassign');
  return () => player?.destroy();
}
