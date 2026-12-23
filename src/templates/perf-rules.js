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

/*
 * The rows the home library table shows for a strategy. Every number is the original perf.js text, unchanged.
 *
 * summaryOf(perf, fit) -> { rows, main }
 *   perf    the result of performanceOf() (only rows that are shown on the site)
 *   fit     the strategy's suitable markets (markets.js), which set the row order, as on the strategy page's table
 *   rows    the shown rows in that order; each gets retNum / ddNum (plain numbers read from "+474.4%" / "7.3%") for sorting only
 *   main    the first row: the same row that heads the strategy page's performance table, or null when none is shown
 */
const number = value => {
  const n = Number(String(value == null ? "" : value).replace(/[+,%\s]/g, "").replace("\u2212", "-"));
  return Number.isFinite(n) && String(value).trim() !== "" ? n : null;
};

function summaryOf(perf, fit) {
  const order = fit || [];
  const rows = (perf && perf.state === "published" ? perf.rows : [])
    .slice()
    .sort((a, b) => order.indexOf(a.m) - order.indexOf(b.m))
    .map(row => Object.assign({}, row, { retNum: number(row.ret), ddNum: number(row.dd) }));
  return { rows, main: rows[0] || null };
}

module.exports = { performanceOf, spanOf, summaryOf };
