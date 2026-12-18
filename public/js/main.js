import { $, $$, h, store } from './dom.js';

const ROUTES = [
  { path: '', title: 'Dashboard', icon: '▦', mod: 'home' },
  { path: 'playground', title: 'Java Playground', icon: '▶', mod: 'playground' },
  { path: 'visualizer', title: 'Code Visualizer', icon: '◧', mod: 'visualizer' },
  { path: 'memory', title: 'Memory Visualizer', icon: '▤', mod: 'memory' },
  { path: 'dsa', title: 'DSA Visualizer', icon: '⌥', mod: 'dsa' },
  { path: 'learn', title: 'Java Learning Library', icon: '☰', mod: 'learn' },
  { path: 'problems', title: 'Problem Solving', icon: '✓', mod: 'problems' },
  { path: 'progress', title: 'Progress & Settings', icon: '◆', mod: 'progress' }
];

// theme
const root = document.documentElement;
function applyTheme(t) { root.dataset.theme = t; store.set('theme', t); window.dispatchEvent(new Event('themechange')); const b = $('#theme-btn'); if (b) b.textContent = t === 'light' ? 'Dark theme' : 'Light theme'; }
export function setTheme(t) { applyTheme(t); }
root.dataset.theme = store.get('theme', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

// shell
const nav = $('#nav');
ROUTES.forEach(r => nav.append(h('a', { href: '#/' + r.path, 'data-path': r.path }, h('span', { class: 'ico', 'aria-hidden': 'true' }, r.icon), r.title)));
$('#theme-btn').addEventListener('click', () => applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));
$('#theme-btn').textContent = root.dataset.theme === 'light' ? 'Dark theme' : 'Light theme';
$('#menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
$('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));

let cleanup = null, token = 0;
async function route() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, query = ''] = raw.split('?');
  const [path, ...rest] = pathPart.split('/');
  const r = ROUTES.find(x => x.path === path) || ROUTES[0];
  const my = ++token;
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  $$('#nav a').forEach(a => { const on = a.dataset.path === r.path; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = `${r.title} · JAVA VISION`;
  document.body.classList.remove('nav-open');
  const view = $('#view');
  view.className = 'view';
  view.replaceChildren(h('div', { class: 'loading' }, 'Loading…'));
  try {
    const mod = await import(`./pages/${r.mod}.js`);
    if (my !== token) return;
    view.replaceChildren();
    cleanup = (await mod.mount(view, { parts: rest, query: new URLSearchParams(query) })) || null;
    view.scrollTop = 0; window.scrollTo(0, 0);
    $('#view').focus({ preventScroll: true });
  } catch (e) {
    console.error(e);
    view.replaceChildren(h('div', { class: 'empty' }, h('h2', {}, 'This page could not load'), h('p', {}, String(e.message || e))));
  }
}
window.addEventListener('hashchange', route);
route();
