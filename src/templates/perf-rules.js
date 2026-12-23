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
 * The headline numbers of a strategy, shared by the home library table and the strategy page.
 *
 * summaryOf(perf, period) -> { years, rows, best }
 *   perf    the result of performanceOf() (only rows that are shown on the site)
 *   years   backtest length in years: inclusive months of the period ("2023.01–2026.11" = 47 months) / 12
 *   rows    the shown rows, each with `cagr` added (annualized return as a fraction, or null when it cannot be computed)
 *   best    the shown row with the highest annualized return, or null when there is none
 * Annualized return (CAGR) = (1 + total return) ^ (1 / years) - 1, with the total return read from "+1,190.7%".
 */
function yearsOf(period) {
  const m = String(period || '').match(/(\d{4})\.(\d{2})\s*[–-]\s*(\d{4})\.(\d{2})/);
  if (!m) return null;
  const months = (+m[3] - +m[1]) * 12 + (+m[4] - +m[2]) + 1;
  return months > 0 ? months / 12 : null;
}

const fraction = value => {
  const n = Number(String(value == null ? '' : value).replace(/[+,%\s]/g, '').replace('−', '-'));
  return Number.isFinite(n) && String(value).trim() !== '' ? n / 100 : null;
};

function summaryOf(perf, period) {
  const years = yearsOf(period);
  const rows = (perf && perf.state === 'published' ? perf.rows : []).map(row => {
    const ret = fraction(row.ret);
    const cagr = years && ret != null && ret > -1 ? Math.pow(1 + ret, 1 / years) - 1 : null;
    return Object.assign({}, row, { cagr });
  });
  let best = null;
  for (const row of rows) if (row.cagr != null && (!best || row.cagr > best.cagr)) best = row;
  return { years, rows, best };
}

// Display formats: annualized return "+56.3%", drawdown "−7.3%" (true minus sign), years "3.9".
const MINUS = '−';
const fmtCagr = cagr => (cagr == null ? '' : (cagr < 0 ? MINUS : '+') + Math.abs(cagr * 100).toFixed(1) + '%');
const fmtDd = dd => { const f = fraction(dd); return f == null ? '' : MINUS + Math.abs(f * 100).toFixed(1) + '%'; };
const fmtYears = years => (years == null ? '' : years.toFixed(1));

module.exports = { performanceOf, spanOf, yearsOf, summaryOf, fmtCagr, fmtDd, fmtYears };
