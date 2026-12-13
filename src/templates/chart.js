'use strict';
const { esc } = require('./html');

/*
 * The illustration in the home page hero: candles in a range, then a breakout with entry, stop and target lines.
 * This is the old drawChart() moved to build time: same numbers, same classes, same animation delays.
 * Returns the content of <svg viewBox="0 0 520 330">. `labels` = { entry, stop, target, range } in the page's language.
 * Colours and the fade-in animation (.cdl, .lvl) are in assets/site.css.
 */
function chartSvg(labels) {
  const W = 520, H = 330, n = 34, cw = (W - 24) / (n + 3);

  // The same pseudo-random candles on every build.
  let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const bars = []; let px = 100;
  for (let i = 0; i < n; i++) {
    const drift = i < 22 ? (100 - px) * 0.35 : (i < 24 ? 3.4 : 1.7);
    const o = px, c = o + drift + (rnd() - 0.5) * (i < 22 ? 6 : 4.5);
    bars.push({ o, h: Math.max(o, c) + rnd() * 3, l: Math.min(o, c) - rnd() * 3, c });
    px = c;
  }

  const rangeHi = Math.max(...bars.slice(4, 22).map(b => b.h)), rangeLo = Math.min(...bars.slice(4, 22).map(b => b.l));
  const entry = rangeHi + 0.6, stop = rangeLo - 0.6, target = entry + (entry - stop) * 1.6;
  const hi = Math.max(target, ...bars.map(b => b.h)) + 4, lo = Math.min(stop, ...bars.map(b => b.l)) - 6;
  const Y = v => 16 + (hi - v) / (hi - lo) * (H - 40), X = i => 12 + i * cw + cw / 2;

  // Grid lines
  let g = '';
  for (let k = 0; k < 5; k++) { const y = 16 + k * (H - 40) / 4; g += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="gl" stroke-width="1"/>`; }
  // The range box
  g += `<rect class="lvl box" style="animation-delay:.2s" x="${X(4) - cw / 2}" y="${Y(rangeHi)}" width="${X(21) - X(4) + cw}" height="${Y(rangeLo) - Y(rangeHi)}" rx="4"/>`;
  // Candles
  bars.forEach((b, i) => {
    const col = b.c >= b.o ? 'u' : 'd', x = X(i), y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c));
    g += `<g class="cdl" style="animation-delay:${(i * 0.045).toFixed(2)}s"><line x1="${x}" x2="${x}" y1="${Y(b.h)}" y2="${Y(b.l)}" class="${col}" stroke-width="1.5"/><rect class="${col}" x="${x - cw * 0.32}" y="${y1}" width="${cw * 0.64}" height="${Math.max(1.5, y2 - y1)}" rx="1"/></g>`;
  });
  // Entry, stop and target lines with their labels
  const t0 = n * 0.045 + 0.15;
  const line = (val, cls, dash, txt, delay) => `<g class="lvl" style="animation-delay:${delay.toFixed(2)}s"><line x1="${X(4) - cw / 2}" x2="${W - 4}" y1="${Y(val)}" y2="${Y(val)}" class="${cls}" stroke-width="1.5" ${dash ? 'stroke-dasharray="5 4"' : ''}/><text x="${W - 6}" y="${Y(val) - 7}" text-anchor="end" font-size="13" class="t-${cls}" font-weight="600">${esc(txt)}</text></g>`;
  g += line(entry, 'ent', true, labels.entry, t0) + line(stop, 'stp', false, labels.stop, t0 + 0.25) + line(target, 'tgt', true, labels.target, t0 + 0.5);
  g += `<text class="lvl t-rng" style="animation-delay:.3s" x="${X(12)}" y="${Y(rangeLo) + 20}" text-anchor="middle" font-size="12">${esc(labels.range)}</text>`;
  return g;
}

module.exports = { chartSvg };
