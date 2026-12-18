// Small DOM + storage helpers shared by every page.
// append/prepend/replaceChildren would print the text "null"/"false" for conditional children; skip those instead.
for (const m of ['append', 'prepend', 'replaceChildren']) {
  const orig = Element.prototype[m];
  Element.prototype[m] = function (...nodes) { return orig.apply(this, nodes.filter(n => n != null && n !== false)); };
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const store = {
  get(key, fallback) { try { const v = localStorage.getItem('jv:' + key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('jv:' + key, JSON.stringify(value)); } catch { /* storage unavailable */ } },
  del(key) { try { localStorage.removeItem('jv:' + key); } catch { /* ignore */ } }
};

export function handoff(key, value) { try { sessionStorage.setItem('jv:h:' + key, JSON.stringify(value)); } catch { /* ignore */ } }
export function takeHandoff(key) {
  try { const v = sessionStorage.getItem('jv:h:' + key); sessionStorage.removeItem('jv:h:' + key); return v ? JSON.parse(v) : null; } catch { return null; }
}

let toastTimer;
export function toast(msg, kind = '') {
  let t = $('#toast');
  if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.className = 'show ' + kind; t.textContent = msg;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ''; }, 2600);
}

export async function api(path, body) {
  const opt = body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  let res;
  try { res = await fetch('/api' + path, opt); } catch { throw new Error('Cannot reach the server. Is it running?'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// learning progress + counters
export const progress = {
  all() { return store.get('progress', { solved: {}, lessons: {}, runs: 0, traces: 0, attempts: {} }); },
  save(p) { store.set('progress', p); },
  bump(key) { const p = this.all(); p[key] = (p[key] || 0) + 1; this.save(p); },
  solve(id) { const p = this.all(); p.solved[id] = Date.now(); this.save(p); },
  attempt(id) { const p = this.all(); p.attempts[id] = (p.attempts[id] || 0) + 1; this.save(p); },
  lesson(id, done) { const p = this.all(); if (done) p.lessons[id] = Date.now(); else delete p.lessons[id]; this.save(p); }
};

export const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
