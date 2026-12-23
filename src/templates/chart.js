'use strict';
const { esc } = require('./html');

/*
 * The illustration in the home page hero: candles in a range, then a breakout with entry, stop and target lines.
 * Candles are drawn in neutral blue-grey (hollow = up, filled = down), so red and green only mean stop-loss and take-profit.
 * The candles stay left of a margin on the right, where the three line labels sit.
 * Returns the content of <svg viewBox="0 0 520 330">. `labels` = { entry, stop, target, range } in the page's language.
 * It sits in a dark panel (.chart in assets/site.css): colours for the dark background, the one-time fade-in (.cdl, .lvl)
 * and the reduced-motion rule (final state at once) are all in the stylesheet.
 */
function chartSvg(labels) {
  const W = 520, H = 330, n = 34, LEFT = 10, PLOT = 398, cw = (PLOT - LEFT) / n;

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
  const hi = Math.max(target, ...bars.map(b => b.h)) + 5, lo = Math.min(stop, ...bars.map(b => b.l)) - 9;
  const Y = v => 14 + (hi - v) / (hi - lo) * (H - 28), X = i => LEFT + i * cw + cw / 2;
  const f = v => v.toFixed(1);

  let g = '';
  for (let k = 0; k < 5; k++) { const y = 14 + k * (H - 28) / 4; g += `<line x1="0" x2="${W}" y1="${f(y)}" y2="${f(y)}" class="gl" stroke-width="1"/>`; }
  // The range box and its label (inside the box, bottom left, clear of the stop line below it)
  g += `<rect class="lvl box" style="animation-delay:.2s" x="${f(X(4) - cw / 2)}" y="${f(Y(rangeHi))}" width="${f(X(21) - X(4) + cw)}" height="${f(Y(rangeLo) - Y(rangeHi))}" rx="4"/>`;
  // Candles: hollow when the close is higher than the open, filled when lower
  bars.forEach((b, i) => {
    const col = b.c >= b.o ? 'u' : 'd', x = X(i), y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c));
    g += `<g class="cdl" style="animation-delay:${(i * 0.045).toFixed(2)}s"><line x1="${f(x)}" x2="${f(x)}" y1="${f(Y(b.h))}" y2="${f(Y(b.l))}" class="${col}" stroke-width="1.4"/><rect class="${col}" x="${f(x - cw * 0.3)}" y="${f(y1)}" width="${f(cw * 0.6)}" height="${f(Math.max(1.5, y2 - y1))}" rx="1" stroke-width="1.2"/></g>`;
  });
  // Entry, stop and target lines; their labels sit in the free margin on the right
  const t0 = n * 0.045 + 0.15;
  const line = (val, cls, dash, txt, delay, below) => `<g class="lvl" style="animation-delay:${delay.toFixed(2)}s"><line x1="${f(X(4) - cw / 2)}" x2="${W - 4}" y1="${f(Y(val))}" y2="${f(Y(val))}" class="${cls}" stroke-width="1.6"${dash ? ' stroke-dasharray="5 4"' : ''}/><text x="${W - 6}" y="${f(Y(val) + (below ? 17 : -7))}" text-anchor="end" font-size="13" class="t-${cls}" font-weight="600">${esc(txt)}</text></g>`;
  g += line(entry, 'ent', true, labels.entry, t0) + line(stop, 'stp', false, labels.stop, t0 + 0.25, true) + line(target, 'tgt', true, labels.target, t0 + 0.5);
  g += `<text class="lvl t-rng" style="animation-delay:.3s" x="${f(X(4))}" y="${f(Y(stop) + 17)}" font-size="12">${esc(labels.range)}</text>`;
  return g;
}

module.exports = { chartSvg };
