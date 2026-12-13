'use strict';
const { esc, lines } = require('./html');
const { sitePage } = require('./layout');

/*
 * One strategy page, one function per section, in page order:
 * breadcrumb · hero (with the performance card) · performance · what is this · settings + parameters · version notes ·
 * related strategies · final call to action.
 *
 * `s` is the strategy from src/data/i18n.js (code, group, file, name, tf, how, suits, freq, risk).
 * Its backtest figures come from src/data/perf.js: { period, rows: [{ m, trades, tpwin, avg, ret, dd, streak, pf }] }.
 * A strategy without rows shows the "pending" state; the single-figure fields (P.tpwin, P.market, P.deposit, P.version …)
 * are the older format that the page still understands.
 */

const PERF_COLUMNS = ['trades', 'tpwin', 'avg', 'ret', 'dd', 'streak', 'pf'];

// The first sentence of a text (the whole text when the first sentence is very short).
function firstSentence(x) {
  const m = String(x || '').match(/^[\s\S]*?(?:[。！？]|[.!?](?=\s|$))/);
  const f = m ? m[0].trim() : String(x || '');
  return f.length > 12 ? f : String(x || '');
}

// A market's name: from src/data/markets.js, else from PERF_TEXT.mk (test instruments such as QQQ), else its id.
function marketName(p, id) {
  const market = p.markets.find(x => x.id === id);
  return market ? (market[p.lang] || market.en || id) : ((p.pt('mk') || {})[id] || id);
}

// ---- Hero ----

function breadcrumb(p, s) {
  return `<div class="wrap crumb"><a href="${esc(p.url.home())}#library">${esc(p.t('nav_library'))}</a><span>/</span>${esc(p.t('group_' + s.group))}<span>/</span>${esc(s.name)}</div>`;
}

// The markets this strategy fits, as small chips.
function marketChips(p, s) {
  const ids = p.fit(s.code);
  if (!ids) return '';
  const chips = ids.map(id => {
    const market = p.markets.find(x => x.id === id);
    return `<span>${esc(market ? p.marketLabel(market) : id)}</span>`;
  });
  return `<div class="chips" aria-label="${esc(p.t('sp_markets'))}">${chips.join('')}</div>`;
}

const kpi = (value, label) => `<div><b>${esc(value)}</b><span>${esc(label)}</span></div>`;

// The three big numbers of the performance card, with the lines under them. assets/site.js shrinks the numbers to fit.
function perfCardBody(p, P, rows, hasPerf) {
  const R0 = rows[0];
  if (R0) {
    return `<div class="kpis">${kpi(R0.tpwin, p.t('sp_perf_tpwin'))}${kpi(R0.avg, p.t('sp_perf_avg'))}${kpi(R0.dd, p.t('sp_perf_dd'))}</div>
       <p class="meta">${esc(p.t('sp_perf_period'))}：${esc(P.period)}　${esc(p.t('sp_perf_market'))}：${esc(marketName(p, R0.m))}${rows.length > 1 ? '<br>' + esc(p.pt('more').replace('{n}', rows.length - 1)) : ''}<br>${esc(p.t('sp_perf_source'))}：${esc(p.pt('source'))}</p>
       <p class="meta warn">${esc(p.pt('card'))}</p>`;
  }
  if (hasPerf) {
    return `<div class="kpis">${kpi(P.tpwin || '—', p.t('sp_perf_tpwin'))}${kpi(P.avg || P.ret || '—', P.avg ? p.t('sp_perf_avg') : p.t('sp_perf_ret'))}${kpi(P.dd || '—', p.t('sp_perf_dd'))}</div>
       <p class="meta">${P.period ? esc(p.t('sp_perf_period')) + '：' + esc(P.period) + '　' : ''}${P.market ? esc(p.t('sp_perf_market')) + '：' + esc(P.market) : ''}<br>${esc(p.t('sp_perf_source'))}：${esc(P.source || p.t('sp_perf_nosource'))}</p>`;
  }
  return `<div class="pending">${esc(p.t('sp_perf_pending'))}</div>`;
}

function hero(p, s, P, rows, hasPerf) {
  const home = p.url.home();
  return `<header class="sp-hero">
  <div class="wrap">
    <div>
      <span class="tag ${esc(s.group)}">${esc(p.t('group_' + s.group))}</span>
      <h1>${esc(s.name)}</h1>
      <p class="lead">${esc(firstSentence(s.how))}</p>
      <div class="facts">
        <div><b>${esc(s.tf)}</b><span>${esc(p.t('sp_tf'))}</span></div>
        <div><b>${esc(p.t('sp_stop'))}</b><span>${esc(p.t('sp_stop_sub'))}</span></div>
        <div><b>${esc(p.t('sp_demo'))}</b><span>${esc(p.t('sp_demo_sub'))}</span></div>
      </div>
      ${marketChips(p, s)}
      <a class="cta" href="${esc(p.config.GUMROAD.single)}">${esc(p.t('lib_subscribe'))}</a><a class="cta ghost" href="${esc(home)}#pricing">${esc(p.t('sp_try'))}</a>
      <p class="buy-note">${esc(p.t('sp_buy_note'))}</p>
    </div>
    <aside class="perf-card" aria-labelledby="pcT">
      <h2 id="pcT">${esc(p.t('sp_perf'))}</h2>
      ${perfCardBody(p, P, rows, hasPerf)}
      <p class="meta"><a href="#perf">${esc(p.t('sp_perf_more'))}</a></p>
    </aside>
  </div>
</header>`;
}

// ---- Performance section ----

// The table with one row per tested market.
function perfTable(p, rows) {
  const head = `<th>${esc(p.t('sp_perf_market'))}</th>${PERF_COLUMNS.map(k => `<th>${esc(p.t('sp_perf_' + k))}</th>`).join('')}`;
  const body = rows.map(r => `<tr><td>${esc(marketName(p, r.m))}</td>${PERF_COLUMNS.map(k => `<td>${esc(r[k])}</td>`).join('')}</tr>`);
  return `<div class="ptable-wrap"><table class="ptable perf-table"><thead><tr>${head}</tr></thead><tbody>
${lines(body, 6)}
    </tbody></table></div>`;
}

// The risk statement under the table, with the link to the terms.
function riskBox(p) {
  const paragraphs = (p.pt('risk') || []).map(x => `<p>${esc(x)}</p>`);
  return `<div class="risk-box" role="note">
      <h3>${esc(p.pt('risk_title'))}</h3>
${lines(paragraphs, 6)}
      <p><a href="${esc(p.url.terms())}">${esc(p.pt('terms'))}</a></p>
    </div>`;
}

// One cell of the older single-figure grid.
const cell = (p, value, label) => `<div><span>${esc(label)}</span>${value ? `<b>${esc(value)}</b>` : `<b class="empty">${esc(p.t('sp_perf_none'))}</b>`}</div>`;

// What the performance section shows when a strategy has no rows: the single-figure grid, or "none yet" cells.
function perfWithoutRows(p, P, hasPerf) {
  return `<div class="perf-grid">
      ${cell(p, P.period, p.t('sp_perf_period'))}${cell(p, P.market, p.t('sp_perf_market'))}${cell(p, P.trades, p.t('sp_perf_trades'))}
      ${cell(p, P.tpwin, p.t('sp_perf_tpwin'))}${cell(p, P.avg, p.t('sp_perf_avg'))}${cell(p, P.ret, p.t('sp_perf_ret'))}
      ${cell(p, P.dd, p.t('sp_perf_dd'))}${cell(p, P.streak, p.t('sp_perf_streak'))}${cell(p, P.pf, p.t('sp_perf_pf'))}
    </div>
    ${P.curve ? `<figure class="curve"><img src="${esc(p.url.to('perf/' + P.curve))}" alt="${esc(p.t('sp_perf_curve'))}" loading="lazy"></figure>` : ''}
    <p class="fine">${hasPerf ? esc(p.t('sp_perf_source')) + '：' + esc(P.source || p.t('sp_perf_nosource')) + '<br>' : ''}${esc(p.t('sp_perf_disclaimer'))}${P.note ? '<br>' + esc(P.note).replace(/\n/g, '<br>') : ''}</p>`;
}

function perfSection(p, P, rows, hasPerf) {
  return `<section class="band mist" id="perf">
  <div class="wrap">
    <h2>${esc(p.t('sp_perf'))}</h2>
    <p class="lead">${esc(p.t('sp_tpwin_note'))}</p>
    ${rows.length ? `<p class="perf-period">${esc(p.t('sp_perf_period'))}：${esc(P.period)}</p>
    ${perfTable(p, rows)}
    <p class="fine">${esc(p.t('sp_perf_source'))}：${esc(p.pt('source'))}<br>${esc(p.pt('picked'))}</p>
    ${riskBox(p)}` : perfWithoutRows(p, P, hasPerf)}
  </div>
</section>`;
}

// ---- What is this ----

function explain(p, s) {
  return `<section class="band">
  <div class="wrap">
    <h2>${esc(p.t('sp_what'))}</h2>
    <div class="explain" style="margin-top:28px">
      <h3>${esc(p.t('lib_how'))}</h3><p>${esc(s.how)}</p>
      ${s.suits ? `<h3>${esc(p.t('lib_suits'))}</h3><p>${esc(s.suits)}</p>` : ''}
      ${s.freq ? `<h3>${esc(p.t('lib_freq'))}</h3><p>${esc(s.freq)}</p>` : ''}
      ${s.risk ? `<h3>${esc(p.t('lib_risk'))}</h3><p>${esc(s.risk)}</p>` : ''}
      <h3>${esc(p.t('lib_file'))}</h3><p><code>${esc(s.file)}</code></p>
    </div>
  </div>
</section>`;
}

// ---- Recommended settings + parameter tables ----

// One "recommended" card: the value, or "to be added" when there is none.
const recCard = (p, label, value) => `<div><span>${esc(label)}</span>${value ? `<b>${esc(value)}</b>` : `<b class="empty">${esc(p.t('sp_rec_pending'))}</b>`}</div>`;

// Table rows for a list of parameters { g: group heading, n: name, v: default, c: comment }.
// A row with the group heading is added whenever the group changes.
function paramRows(list) {
  let g = null;
  const rows = [];
  list.forEach(param => {
    if (param.g && param.g !== g) { g = param.g; rows.push(`<tr><td class="g" colspan="3">${esc(g)}</td></tr>`); }
    rows.push(`<tr><td><code>${esc(param.n)}</code></td><td>${esc(param.v)}</td><td>${esc(param.c)}</td></tr>`);
  });
  return rows;
}

function paramTable(p, list) {
  return `<table class="ptable"><thead><tr><th>${esc(p.t('sp_param_name'))}</th><th>${esc(p.t('sp_param_default'))}</th><th>${esc(p.t('sp_param_desc'))}</th></tr></thead><tbody>
${lines(paramRows(list), 6)}
    </tbody></table>`;
}

function settings(p, s, P) {
  const own = p.params(s.code), core = p.coreParams;
  // The parameter comments are written in Chinese; the other languages get a short note about that.
  const chinese = p.lang === 'zh-Hant' || p.lang === 'zh-Hans';
  return `<section class="band mist">
  <div class="wrap">
    <h2>${esc(p.t('sp_rec'))}</h2>
    <p class="lead">${esc(p.t('sp_rec_lead'))}</p>
    <div class="rec">
      <div><span>${esc(p.t('sp_rec_tf'))}</span><b>${esc(s.tf)}</b></div>
      ${recCard(p, p.t('sp_rec_deposit'), P.deposit)}
      ${recCard(p, p.t('sp_rec_leverage'), P.leverage)}
      ${recCard(p, p.t('sp_rec_account'), P.account)}
    </div>
    <div class="h2-row"><h2 style="font-size:24px">${esc(p.t('sp_params'))}</h2><a href="${esc(p.url.guide())}">${esc(p.t('btn_guide'))}</a></div>
    <p class="lead" style="margin-bottom:20px">${esc(p.t('sp_params_lead'))}${chinese ? '' : ' ' + esc(p.t('sp_params_lang_note'))}</p>
    ${own.length ? paramTable(p, own) : `<p>${esc(p.t('sp_params_none'))}</p>`}
    ${core.length ? `<details class="core"><summary>${esc(p.t('sp_params_core'))}</summary>${paramTable(p, core)}</details>` : ''}
  </div>
</section>`;
}

// ---- The bottom of the page ----

const versionNotes = (p, P) => (P.version
  ? `<section class="band"><div class="wrap"><h2>${esc(p.t('sp_version'))}</h2><p class="ver">${esc(P.version)}</p></div></section>`
  : '');

// The first three other strategies of the same category.
function related(p, s) {
  const others = p.strategies.filter(x => x.group === s.group && x.code !== s.code).slice(0, 3);
  if (!others.length) return '';
  const group = p.t('group_' + s.group);
  const items = others.map(r => `<li><a href="${esc(p.url.strategy(r.code))}"><span class="tag ${esc(r.group)}">${esc(group)}</span><b>${esc(r.name)}</b><span class="tf">${esc(r.tf)}</span></a></li>`);
  return `<section class="band"><div class="wrap"><div class="h2-row"><h2>${esc(p.t('sp_related'))}</h2><a href="${esc(p.url.home())}#library">${esc(p.t('sp_back'))}</a></div>
  <ul class="related" style="margin-top:24px">
${lines(items, 4)}
  </ul></div></section>`;
}

function ctaBand(p) {
  return `<section class="band navy cta-band">
  <div class="wrap">
    <div><h2>${esc(p.t('sp_cta_title'))}</h2><p>${esc(p.t('sp_cta_desc'))}</p></div>
    <div><a class="cta gold" href="${esc(p.url.home())}#pricing">${esc(p.t('nav_pricing'))}</a></div>
  </div>
</section>`;
}

// The top bar of the strategy pages (also used by the old strategy.html address).
function strategyBar(p) {
  const home = p.url.home();
  return {
    brandHref: home,
    brandId: 'homeLink',
    nav: [
      { href: home + '#library', text: p.t('nav_library'), keep: true, id: 'libLink' },
      { href: home + '#pricing', text: p.t('nav_pricing'), id: 'priceLink' },
    ],
  };
}

function strategy(p, s) {
  const P = p.perf(s.code);
  const rows = Array.isArray(P.rows) ? P.rows : [];
  const hasPerf = rows.length > 0 || ['tpwin', 'avg', 'ret', 'dd', 'trades', 'pf', 'streak'].some(k => P[k]);
  return sitePage(p, {
    title: s.name + '｜' + p.t('brand'),
    description: s.how,
    bar: strategyBar(p),
    content: `<main id="app">
${breadcrumb(p, s)}
${hero(p, s, P, rows, hasPerf)}

${perfSection(p, P, rows, hasPerf)}

${explain(p, s)}

${settings(p, s, P)}

${versionNotes(p, P)}

${related(p, s)}

${ctaBand(p)}
</main>`,
  });
}

module.exports = { strategy, strategyBar, firstSentence };
