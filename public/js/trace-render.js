import { h, esc, api, progress } from './dom.js';

const KW = new Set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record true false null'.split(' '));

/** Tiny Java syntax highlighter for read-only code views. Returns an HTML string. */
export function highlightJava(line) {
  const re = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d[\d_]*(?:\.\d+)?[LlFfDd]?\b)|(\b[A-Za-z_]\w*\b)|([\s\S])/g;
  let out = '', m;
  while ((m = re.exec(line))) {
    if (m[1]) out += `<span class="tk-c">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="tk-s">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="tk-n">${esc(m[3])}</span>`;
    else if (m[4]) out += KW.has(m[4]) ? `<span class="tk-k">${m[4]}</span>` : /^[A-Z]/.test(m[4]) ? `<span class="tk-t">${m[4]}</span>` : esc(m[4]);
    else out += esc(m[5]);
  }
  return out;
}

/** Compact text for a value: primitives, null, strings, boxed values or a short object label. */
export function valueText(v, heap) {
  if (!v) return '?';
  if (v.n) return 'null';
  if (v.p !== undefined) return v.p;
  const o = heap[v.ref];
  if (!o) return '…';
  if (o.kind === 'string') return JSON.stringify(o.value);
  if (o.kind === 'boxed') return valueText(o.value, heap);
  if (o.kind === 'array') return `${o.cls.replace('[]', '')}[${o.len}]`;
  if (o.kind === 'list' || o.kind === 'set' || o.kind === 'map') return `${o.cls}(${o.len})`;
  return `${o.cls}@${String(v.ref).slice(-3)}`;
}

/** A value as DOM: plain text for primitives, a clickable pointer chip for object references. */
export function valueNode(v, heap, { inlineStrings = true } = {}) {
  if (v && v.ref !== undefined) {
    const o = heap[v.ref];
    if (o && inlineStrings && (o.kind === 'string' || o.kind === 'boxed')) return h('span', { class: 'val ptr', 'data-ref': v.ref, title: 'Reference to a heap object' }, valueText(v, heap));
    return h('span', { class: 'val ptr', 'data-ref': v.ref, title: 'Reference to a heap object' }, '→ ' + valueText(v, heap));
  }
  return h('span', { class: 'val' + (v && v.n ? ' null' : '') }, valueText(v, heap));
}

export function heapCard(id, o, heap) {
  const body = h('div', { class: 'hc-body' });
  const title = o.kind === 'array' || o.kind === 'list' || o.kind === 'set' || o.kind === 'map' ? o.cls : o.cls;
  if (!o) body.append('…');
  else if (o.kind === 'string') body.append(h('span', { class: 'str' }, JSON.stringify(o.value)));
  else if (o.kind === 'boxed') body.append(valueNode(o.value, heap));
  else if (o.kind === 'lib') body.append(h('span', { class: 'muted' }, 'library object'));
  else if (o.kind === 'array' || o.kind === 'list' || o.kind === 'set') {
    const row = h('div', { class: 'cells' });
    o.elems.forEach((e, i) => row.append(h('div', { class: 'cell' }, h('span', { class: 'ix' }, o.kind === 'set' ? '' : i), valueNode(e, heap))));
    if (o.len > o.elems.length) row.append(h('div', { class: 'cell more' }, `+${o.len - o.elems.length} more`));
    if (!o.elems.length) row.append(h('span', { class: 'muted' }, 'empty'));
    body.append(row);
  } else if (o.kind === 'map') {
    if (!o.entries.length) body.append(h('span', { class: 'muted' }, 'empty'));
    o.entries.forEach(en => body.append(h('div', { class: 'kv' }, valueNode(en.k, heap), h('span', { class: 'arrow' }, '⇒'), valueNode(en.v, heap))));
  } else {
    if (!o.fields || !o.fields.length) body.append(h('span', { class: 'muted' }, 'no instance fields'));
    (o.fields || []).forEach(f => body.append(h('div', { class: 'kv' }, h('span', { class: 'fname' }, f.name), valueNode(f.val, heap))));
  }
  return h('div', { class: 'heap-card', 'data-id': id, id: 'obj-' + id }, h('div', { class: 'hc-h' }, title, h('span', { class: 'hid' }, '#' + String(id).slice(-3))), body);
}

/** Hover a pointer chip to highlight its target object. Call once on a container. */
export function wirePointers(root) {
  root.addEventListener('mouseover', e => {
    const p = e.target.closest('[data-ref]'); root.querySelectorAll('.heap-card.hl').forEach(c => c.classList.remove('hl'));
    if (p) root.querySelector(`.heap-card[data-id="${p.dataset.ref}"]`)?.classList.add('hl');
  });
  root.addEventListener('mouseleave', () => root.querySelectorAll('.heap-card.hl').forEach(c => c.classList.remove('hl')));
  root.addEventListener('click', e => { const p = e.target.closest('[data-ref]'); if (p) root.querySelector(`.heap-card[data-id="${p.dataset.ref}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
}

export function frameLabel(f) {
  const args = (f.locals || []).filter(l => l.arg).map(l => l.name);
  const cls = f.cls.includes('$') ? f.cls.split('$').pop() : f.cls;
  return `${f.method === 'constructor' ? 'new ' + cls : f.method}(${args.join(', ')})`;
}

/** Requests a trace from the server. Returns { result } or throws with a readable message. */
export async function requestTrace(files, stdin) {
  const r = await api('/trace', { files, stdin });
  if (!r.ok) { const e = new Error(r.compileOutput || 'The program could not be traced.'); e.compile = true; throw e; }
  progress.bump('traces');
  return r;
}

/** Marks which locals and heap objects changed since the previous step. */
export function diffSteps(prev, cur) {
  const changed = { vars: new Set(), heap: new Set() };
  if (!prev) return changed;
  const key = (s, i, l) => `${s.frames.length - 1 - i}|${s.frames[i].method}|${l.name}`;
  const before = new Map();
  prev.frames.forEach((f, i) => f.locals.forEach(l => before.set(key(prev, i, l), valueText(l.val, prev.heap))));
  cur.frames.forEach((f, i) => f.locals.forEach(l => { const k = key(cur, i, l); if (!before.has(k) || before.get(k) !== valueText(l.val, cur.heap)) changed.vars.add(k); }));
  for (const [id, o] of Object.entries(cur.heap)) if (!prev.heap[id] || JSON.stringify(prev.heap[id]) !== JSON.stringify(o)) changed.heap.add(id);
  cur.statics.forEach(s => { const p = prev.statics.find(x => x.cls === s.cls && x.name === s.name); if (!p || valueText(p.val, prev.heap) !== valueText(s.val, cur.heap)) changed.vars.add('S|' + s.cls + '.' + s.name); });
  return { ...changed, key };
}
