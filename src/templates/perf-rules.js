'use strict';
/*
 * Which backtest figures may be published (see PERF_RULES in src/config.js).
 *
 * performanceOf(config, code, P, fit) -> { state, rows }
 *   state: 'published'  rows = the rows that pass every rule (at least one)
 *          'untested'   the strategy's own text says it has not been backtested
 *          'weak'       the strategy's own text says it did poorly in our own tests
 *          'checking'   the figures contradict other statements on the site, or no row passes the rules
 * A row passes when (1) its market is one the strategy is designed for (markets.js "fit") and
 * (2) its number of trades does not exceed the strategy's own trade limit for the backtest period.
 */

// Weekdays and weeks in a period written as "2023.01–2026.11".
function spanOf(period) {
  const m = String(period || '').match(/(\d{4})\.(\d{2})\s*[–-]\s*(\d{4})\.(\d{2})/);
  if (!m) return null;
  const from = Date.UTC(+m[1], +m[2] - 1, 1), to = Date.UTC(+m[3], +m[4], 0);
  let weekdays = 0, days = 0;
  for (let t = from; t <= to; t += 86400000) { days++; const d = new Date(t).getUTCDay(); if (d >= 1 && d <= 5) weekdays++; }
  return { weekdays, weeks: days / 7 };
}

const count = value => Number(String(value).replace(/[^\d.]/g, ''));

function performanceOf(config, code, P, fit) {
  const rules = config.PERF_RULES || {};
  if (!config.SHOW_PERF) return { state: 'checking', rows: [] };
  if ((rules.UNTESTED || []).includes(code)) return { state: 'untested', rows: [] };
  if ((rules.WEAK || []).includes(code)) return { state: 'weak', rows: [] };
  if ((rules.CHECKING || []).includes(code)) return { state: 'checking', rows: [] };
  const rows = Array.isArray(P && P.rows) ? P.rows : [];
  const span = spanOf(P && P.period);
  const cap = (rules.TRADE_CAPS || {})[code];
  const ok = rows.filter(row => {
    if (!(fit || []).includes(row.m)) return false;
    if (cap) {
      if (!span) return false;
      const max = cap[0] === 'week' ? span.weeks * cap[1] : span.weekdays * cap[1];
      if (count(row.trades) > max) return false;
    }
    return true;
  });
  return ok.length ? { state: 'published', rows: ok } : { state: 'checking', rows: [] };
}

module.exports = { performanceOf, spanOf };
