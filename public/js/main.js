import { $, $$, h, store } from './dom.js';
import { insertGuide, setHelpPage, setupHelpButton, maybeTour, pageKey } from './help.js';

// Grouped navigation. Each entry has a plain-language subtitle so newcomers know what it is for.
const GROUPS = [
  ['Start', [
    { path: '', title: 'Dashboard', sub: 'Home base and checklist', icon: '▦', mod: 'home' },
    { path: 'help', title: 'Help & Glossary', sub: 'New to coding? Start here', icon: '?', mod: 'help' }]],
  ['Learn', [
    { path: 'learn', title: 'Java Learning Library', sub: 'Lessons from zero up', icon: '☰', mod: 'learn' }]],
  ['Watch code run', [
    { path: 'visualizer', title: 'Code Visualizer', sub: 'Run code line by line', icon: '◧', mod: 'visualizer' },
    { path: 'memory', title: 'Memory Visualizer', sub: 'See memory as boxes', icon: '▤', mod: 'memory' },
    { path: 'dsa', title: 'DSA Visualizer', sub: 'Animated algorithms', icon: '⌥', mod: 'dsa' },
    { path: 'gc', title: 'Garbage Collection', sub: 'How Java cleans up memory', icon: '♻', mod: 'gc' }]],
  ['Practice', [
    { path: 'playground', title: 'Java Playground', sub: 'Write and run code', icon: '▶', mod: 'playground' },
    { path: 'problems', title: 'Problem Solving', sub: 'Auto-checked challenges', icon: '✓', mod: 'problems' },
    { path: 'compare', title: 'Compare Programs', sub: 'Race two solutions', icon: '⇄', mod: 'compare' }]],
  ['You', [
    { path: 'progress', title: 'Progress & Settings', sub: 'Progress and preferences', icon: '◆', mod: 'progress' }]]
];
const ROUTES = GROUPS.flatMap(g => g[1]);

// theme
const root = document.documentElement;
function applyTheme(t) { root.dataset.theme = t; store.set('theme', t); window.dispatchEvent(new Event('themechange')); const b = $('#theme-btn'); if (b) b.textContent = t === 'light' ? 'Dark theme' : 'Light theme'; }
export function setTheme(t) { applyTheme(t); }
root.dataset.theme = store.get('theme', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

// shell
const nav = $('#nav');
GROUPS.forEach(([label, items]) => {
  nav.append(h('div', { class: 'navgroup', role: 'presentation' }, label));
  items.forEach(r => nav.append(h('a', { href: '#/' + r.path, 'data-path': r.path }, h('span', { class: 'ico', 'aria-hidden': 'true' }, r.icon), h('span', { class: 'nl' }, h('span', { class: 'nt' }, r.title), h('small', {}, r.sub)))));
});
$('#theme-btn').addEventListener('click', () => applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));
$('#theme-btn').textContent = root.dataset.theme === 'light' ? 'Dark theme' : 'Light theme';
$('#menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
$('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
setupHelpButton();

let cleanup = null, token = 0, toured = false;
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
  const key = pageKey(r.path, rest);
  setHelpPage(key);
  try {
    const mod = await import(`./pages/${r.mod}.js`);
    if (my !== token) return;
    view.replaceChildren();
    cleanup = (await mod.mount(view, { parts: rest, query: new URLSearchParams(query) })) || null;
    if (my !== token) return;
    const first = !store.get('guide:' + key, false);
    if (key !== 'problems/workspace' && key !== '') insertGuide(view, key, first);
    if (first) store.set('guide:' + key, true);
    store.set('visited:' + r.path, true);
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
    if (!toured) { toured = true; maybeTour(); }
  } catch (e) {
    console.error(e);
    view.replaceChildren(h('div', { class: 'empty' }, h('h2', {}, 'This page could not load'), h('p', {}, String(e.message || e)), h('p', {}, h('a', { href: '#/' }, 'Go to the Dashboard'))));
  }
}
window.addEventListener('hashchange', route);
route();
