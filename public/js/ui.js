import { h } from './dom.js';
import { hintBox } from './help.js';

/** Drag handle that resizes a CSS variable on `container` (pixels). axis 'x' = columns, 'y' = rows. */
export function splitter(container, varName, { axis = 'x', min = 220, max = 900, initial } = {}) {
  const handle = h('div', { class: 'splitter ' + axis, role: 'separator', tabindex: '0', 'aria-orientation': axis === 'x' ? 'vertical' : 'horizontal', 'aria-label': 'Resize panels' });
  if (initial) container.style.setProperty(varName, initial + 'px');
  let start, base;
  const cur = () => parseFloat(getComputedStyle(container).getPropertyValue(varName)) || initial || 400;
  const move = e => { const d = (axis === 'x' ? e.clientX : e.clientY) - start; container.style.setProperty(varName, Math.max(min, Math.min(max, base + d)) + 'px'); };
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.body.classList.remove('dragging'); };
  handle.addEventListener('pointerdown', e => { e.preventDefault(); start = axis === 'x' ? e.clientX : e.clientY; base = cur(); document.body.classList.add('dragging'); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); });
  handle.addEventListener('keydown', e => {
    const step = e.shiftKey ? 60 : 20;
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (dir) { e.preventDefault(); container.style.setProperty(varName, Math.max(min, Math.min(max, cur() + dir * step)) + 'px'); }
  });
  return handle;
}

/** Writes the result of /api/run into a console element. */
export function showRun(el, r) {
  el.replaceChildren();
  const line = (cls, text) => el.append(h('pre', { class: 'out ' + cls }, text));
  if (r.phase === 'compile') { line('err', r.compileOutput || 'Compilation failed.'); line('status err', 'Compilation failed. Nothing ran, because the compiler found a mistake in the code.'); el.append(hintBox(r.compileOutput)); return; }
  if (r.stdout) line('', r.stdout);
  if (r.stderr) { line('err', r.stderr); el.append(hintBox(r.stderr)); }
  if (r.truncated) line('warn', 'Output was cut at 64 KB.');
  if (r.timedOut) line('status err', 'Stopped: time limit exceeded (' + (r.ms / 1000).toFixed(1) + ' s). Check for an infinite loop.');
  else line('status ' + (r.exitCode === 0 ? 'ok' : 'err'), (r.exitCode === 0 ? 'Process finished successfully' : 'Process exited with code ' + r.exitCode) + ` · ${r.ms} ms`);
}

export function spinner(text = 'Working…') { return h('div', { class: 'working' }, h('span', { class: 'spin' }), text); }

export function badge(difficulty) { return h('span', { class: 'badge ' + difficulty.toLowerCase() }, difficulty); }
