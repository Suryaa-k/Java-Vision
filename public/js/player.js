import { h } from './dom.js';

/**
 * Playback controller shared by the code visualizer, memory visualizer and DSA laboratory.
 * opts: { total, onChange(index), shouldPause(index) -> bool, label(index) -> string }
 */
export function createPlayer({ total = 0, onChange, shouldPause, label } = {}) {
  let idx = 0, timer = null, n = total, speed = 700;
  const status = h('span', { class: 'p-status', 'aria-live': 'polite' });
  const slider = h('input', { type: 'range', min: 0, max: Math.max(0, n - 1), value: 0, 'aria-label': 'Execution position', oninput: e => go(+e.target.value) });
  const btn = (txt, title, fn, cls = '') => h('button', { class: 'btn small ' + cls, type: 'button', title, 'aria-label': title, onclick: fn }, txt);
  const playBtn = btn('Play', 'Play (Space)', toggle, 'primary');
  const speedSel = h('select', { 'aria-label': 'Playback speed', onchange: e => { speed = +e.target.value; if (timer) { pause(); play(); } } },
    ...[['Slow', 1400], ['Normal', 700], ['Fast', 250], ['Very fast', 80]].map(([t, v]) => h('option', { value: v, selected: v === 700 }, t)));
  const el = h('div', { class: 'player', role: 'group', 'aria-label': 'Playback controls' },
    btn('⏮', 'Restart', () => { pause(); go(0); }), btn('◀ Back', 'Step back (←)', () => { pause(); go(idx - 1); }), playBtn,
    btn('Next ▶', 'Step forward (→)', () => { pause(); go(idx + 1); }), btn('⏭', 'Jump to end', () => { pause(); go(n - 1); }),
    h('label', { class: 'speed' }, 'Speed', speedSel), slider, status);

  function render() {
    slider.max = Math.max(0, n - 1); slider.value = idx;
    status.textContent = n ? (label ? label(idx) : `Step ${idx + 1} of ${n}`) : 'No steps';
    playBtn.textContent = timer ? 'Pause' : 'Play';
    playBtn.title = timer ? 'Pause (Space)' : 'Play (Space)';
  }
  function go(i, silent) {
    if (!n) return render();
    idx = Math.max(0, Math.min(n - 1, i)); render();
    if (!silent && onChange) onChange(idx);
  }
  function play() {
    if (!n) return;
    if (idx >= n - 1) go(0);
    timer = setInterval(() => {
      if (idx >= n - 1) return pause();
      go(idx + 1);
      if (shouldPause && shouldPause(idx)) pause();
    }, speed); render();
  }
  function pause() { clearInterval(timer); timer = null; render(); }
  function toggle() { timer ? pause() : play(); }
  function key(e) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.closest('.monaco-editor')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); pause(); go(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); pause(); go(idx - 1); }
    else if (e.key === ' ') { e.preventDefault(); toggle(); }
  }
  window.addEventListener('keydown', key);
  render();
  return {
    el, go, play, pause, get index() { return idx; }, get total() { return n; },
    setTotal(t, keep) { n = t; idx = keep ? Math.min(idx, n - 1) : 0; render(); },
    destroy() { clearInterval(timer); window.removeEventListener('keydown', key); }
  };
}
