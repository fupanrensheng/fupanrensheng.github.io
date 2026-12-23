'use strict';
const { esc, lines, icon, richText, fmt, shortText } = require('./html');
const { sitePage } = require('./layout');
const { pcNote } = require('./pc-note');

/*
 * One strategy page, one function per section, in page order:
 * breadcrumb · hero (with the performance card or the status card) · in-page bar · performance + risk ·
 * what it does · before you start + settings · other strategies of the category · closing panel · phone buy bar.
 *
 * `s` is the strategy from src/data/i18n.js (code, group, file, name, tf, how, suits, freq, risk, lead).
 * Backtest rows come from src/data/perf.js and only appear when they pass the rules in src/templates/perf-rules.js.
 */

// The columns of the per-market table. 'cagr' (annualized return) is computed from 'ret' and the period (perf-rules.js summaryOf).
const PERF_COLUMNS = ['trades', 'tpwin', 'avg', 'ret', 'cagr', 'dd', 'streak', 'pf'];

// A market's name: from src/data/markets.js, else from PERF_TEXT.mk (test instruments such as QQQ), else its id.
function marketName(p, id) {
  const market = p.markets.find(x => x.id === id);
  return market ? (market[p.lang] || market.en || id) : ((p.pt('mk') || {})[id] || id);
}

// The backtest period in the reader's format ("2023.01–2026.11" stays as it is for Chinese and Japanese).
function periodText(p, period) {
  const m = String(period || '').match(/^(\d{4})\.(\d{2})\s*[–-]\s*(\d{4})\.(\d{2})$/);
  if (!m) return String(period || '');
  if (p.lang === 'en') {
    const mon = i => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+i - 1];
    return `${mon(m[2])} ${m[1]} – ${mon(m[4])} ${m[3]}`;
  }
  if (p.lang === 'ko') return `${m[1]}년 ${+m[2]}월 ~ ${m[3]}년 ${+m[4]}월`;
  return `${m[1]}.${m[2]}–${m[3]}.${m[4]}`;
}

// ---- Hero ----

// The library on the home page, filtered to this strategy's category.
const categoryUrl = (p, s) => p.url.home() + '?cat=' + encodeURIComponent(s.group) + '#library';

// Published rows ordered like the strategy's suitable markets (its main market first).
function byFit(p, s, rows) {
  const fit = p.fit(s.code) || [];
  return rows.slice().sort((a, b) => fit.indexOf(a.m) - fit.indexOf(b.m));
}

// A text that contains the strategy's Chinese name: on other-language pages the name is marked as Traditional Chinese.
function withZhName(p, text, vars) {
  const parts = String(text).split('{name}');
  const name = p.lang === 'zh-Hant' ? esc(vars.name) : `<span lang="zh-Hant">${esc(vars.name)}</span>`;
  return parts.map(part => esc(fmt(part, vars))).join(name);
}

function breadcrumb(p, s) {
  return `<nav class="wrap crumb" aria-label="${esc(p.t('crumb_label'))}"><ol>
  <li><a href="${esc(p.url.home())}#library">${esc(p.t('nav_library'))}</a></li>
  <li><a href="${esc(categoryUrl(p, s))}">${esc(p.t('group_' + s.group))}</a></li>
  <li><span aria-current="page">${esc(s.name)}</span></li>
</ol></nav>`;
}

function marketChips(p, s) {
  const ids = p.fit(s.code);
  if (!ids || !ids.length) return '';
  const chips = ids.map(id => {
    const market = p.markets.find(x => x.id === id);
    return `<span>${esc(market ? p.marketLabel(market) : id)}</span>`;
  });
  return `<p class="fits"><b>${esc(p.t('sp_markets'))}</b>${chips.join('')}</p>`;
}

// "1 more test market below" / "{n} more test markets below" (PERF_TEXT more_1 / more).
const moreText = (p, n) => (n === 1 ? p.pt('more_1') : p.pt('more').replace('{n}', n));

const kpi = (value, label, cls) => `<div><b${cls ? ` class="${cls}"` : ''}>${esc(value)}</b><span>${esc(label)}</span></div>`;

/*
 * The navy card: annualized return, max drawdown and backtest length of the best shown market (the same numbers as the
 * home library table, from perf-rules.js summaryOf), with that market named; take-profit hit rate and average per trade
 * below them. The status card when nothing is published.
 */
function perfCard(p, s, P, perf) {
  const { years, best } = p.summary(s.code);
  if (perf.state === 'published') {
    // best is null only when no shown row has a readable return; then the main market's row is used with dashes.
    const R0 = best || byFit(p, s, perf.rows)[0], c = p.colon;
    return `<aside class="perf-card on-dark" aria-labelledby="pcT">
      <h2 id="pcT">${esc(p.t('sp_perf'))}</h2>
      <p class="pc-mkt">${esc(p.t('sp_perf_market'))}${c}<b>${esc(marketName(p, R0.m))}</b></p>
      <div class="kpis">${kpi(best ? p.fmtCagr(best.cagr) : '—', p.t('lib_c_cagr'), 'pos')}${kpi(p.fmtDd(R0.dd) || '—', p.t('sp_perf_dd'), 'neg')}${kpi(years ? p.tf('yrs', { n: p.fmtYears(years) }) : '—', p.t('lib_c_years'))}</div>
      <dl class="kpis-2"><div><dt>${esc(p.t('sp_perf_tpwin'))}</dt><dd>${esc(R0.tpwin)}</dd></div><div><dt>${esc(p.t('sp_perf_avg'))}</dt><dd>${esc(R0.avg)}</dd></div></dl>
      <p class="meta">${esc(p.t('sp_perf_period'))}${c}${esc(periodText(p, P.period))}${perf.rows.length > 1 ? '<br>' + esc(moreText(p, perf.rows.length - 1)) : ''}<br>${esc(p.t('sp_perf_source'))}${c}${esc(p.pt('source'))}</p>
      <p class="meta warn">${esc(p.pt('card'))}</p>
      <p class="meta"><a href="#perf">${esc(p.t('sp_perf_more'))}</a></p>
    </aside>`;
  }
  return `<aside class="status-card" aria-labelledby="pcT">
      <h2 id="pcT">${esc(p.t('sp_perf'))}</h2>
      <p><span class="st ${esc(perf.state)}">${esc(p.t('st_' + perf.state))}</span></p>
      <p>${esc(p.t('st_' + perf.state + '_d'))}</p>
      <a href="#risk-text">${esc(p.t('lib_risk'))}</a>
    </aside>`;
}

function hero(p, s, P, perf) {
  const buyUrl = p.buy('single', s.code);
  const facts = [
    [s.tf, p.t('sp_tf')],
    [p.t('sp_stop'), p.t('sp_stop_sub')],
    [p.t('sp_demo'), p.t('sp_demo_sub')],
  ].map(([value, label]) => `<li><b>${esc(value)}</b><span>${esc(label)}</span></li>`);
  const group = p.t('group_' + s.group);
  const buyNote = withZhName(p, p.t('sp_buy_note'), { name: p.zhName(s.code), code: s.code, price: p.price('single') });
  return `<section class="sp-hero" aria-labelledby="h-name">
  <div class="wrap sp-hero-in">
    <div>
      <div class="sp-tags"><span class="code" title="${esc(p.t('sp_code'))}">${esc(s.code)}</span><a class="tag" href="${esc(categoryUrl(p, s))}">${esc(group)}</a>${perf.state !== 'published' ? `<span class="st ${esc(perf.state)}">${esc(p.t('st_' + perf.state))}</span>` : ''}</div>
      <h1 id="h-name">${esc(s.name)}</h1>
      <p class="intro">${esc(p.lead(s))}</p>
      ${pcNote(p)}
      <ul class="facts">${facts.join('')}</ul>
      ${marketChips(p, s)}
      <div class="btns" id="heroBuy"><a class="cta" href="${esc(buyUrl)}">${esc(p.t('lib_subscribe'))}</a><a class="cta ghost" href="${esc(p.buy('pack', s.group))}">${esc(p.tf('sp_pack_btn', { group }))}</a></div>
      <ul class="buy-notes">
        <li>${buyNote}</li>
        ${p.config.LAUNCH_CODE ? `<li class="launch-note">${esc(p.t('sp_launch'))}</li>` : ''}
        <li>${esc(p.t('pre_4'))} <a href="${esc(p.url.home())}#pricing">${esc(p.t('sp_try'))}</a></li>
      </ul>
    </div>
    ${perfCard(p, s, P, perf)}
  </div>
</section>`;
}

// The bar under the hero: jump links + subscribe (desktop). Phones get the buy bar at the bottom instead.
function subnav(p, s) {
  return `<nav class="subnav" aria-label="${esc(s.name)}">
  <div class="wrap subnav-in">
    <a class="jump" href="#perf">${esc(p.t('sp_perf'))}</a>
    <a class="jump" href="#how">${esc(p.t('sp_what'))}</a>
    <a class="jump" href="#settings">${esc(p.t('sp_params'))}</a>
    <span class="price-note">${esc(p.price('single'))}${esc(p.t('per_month'))}</span>
    <a class="cta sm" href="${esc(p.buy('single', s.code))}">${esc(p.t('lib_subscribe'))}</a>
  </div>
</nav>`;
}

// ---- Performance section ----

const columnLabel = (p, k) => p.t(k === 'cagr' ? 'lib_c_cagr' : 'sp_perf_' + k);

// rows: the shown rows with `cagr` added (p.summary(code).rows), in the order of the strategy's suitable markets.
// Annual return and drawdown use the same format and colours as the performance card and the home table (+56.3% green, −7.3% red).
const CELL_CLASS = { cagr: 'hl', dd: 'neg' };
function perfTable(p, P, rows) {
  const value = (r, k) => (k === 'cagr' ? p.fmtCagr(r.cagr) || '—' : k === 'dd' ? p.fmtDd(r.dd) || r.dd : r[k]);
  const head = `<th scope="col">${esc(p.t('sp_perf_market'))}</th>${PERF_COLUMNS.map(k => `<th scope="col"${k === 'cagr' ? ' class="hl"' : ''}>${esc(columnLabel(p, k))}</th>`).join('')}`;
  const body = rows.map(r => `<tr><th scope="row">${esc(marketName(p, r.m))}</th>${PERF_COLUMNS.map(k => `<td data-label="${esc(columnLabel(p, k))}"${CELL_CLASS[k] ? ` class="${CELL_CLASS[k]}"` : ''}>${esc(value(r, k))}</td>`).join('')}</tr>`);
  return `<div class="table-scroll cards" role="region" aria-labelledby="perfCap" tabindex="0"><table class="data perf">
      <caption id="perfCap">${esc(p.t('sp_perf_period'))}${esc(p.colon)}${esc(periodText(p, P.period))}</caption>
      <thead><tr>${head}</tr></thead>
      <tbody>
${lines(body, 6)}
      </tbody>
    </table></div>`;
}

// The risk statement, shown in every state, with the link to the terms.
function riskBox(p, perf) {
  // The first paragraph talks about "the figures above"; without published figures it is replaced.
  const risk = (p.pt('risk') || []).slice();
  if (perf.state !== 'published' && risk.length) risk[0] = p.t('risk_nofig');
  const paragraphs = risk.map(x => `<p>${esc(x)}</p>`);
  return `<div class="risk-box" role="note">
      <h3>${icon('alert')}${esc(p.pt('risk_title'))}</h3>
${lines(paragraphs, 6)}
      <p><a href="${esc(p.url.terms())}">${esc(p.pt('terms'))}</a></p>
    </div>`;
}

function perfSection(p, s, P, perf) {
  const body = perf.state === 'published'
    ? `<p class="lead">${esc(p.t('sp_tpwin_note'))}</p>
    ${perfTable(p, P, byFit(p, s, p.summary(s.code).rows))}
    <p class="fine">${esc(p.t('sp_perf_source'))}${esc(p.colon)}${esc(p.pt('source'))}<br>${esc(p.pt('picked'))}</p>`
    : `<p class="lead"><span class="st ${esc(perf.state)}">${esc(p.t('st_' + perf.state))}</span> ${esc(p.t('sp_perf_pending'))}</p>`;
  return `<section class="band mist" id="perf" aria-labelledby="h-perf">
  <div class="wrap">
    <h2 id="h-perf">${esc(p.t('sp_perf'))}</h2>
    ${body}
    ${riskBox(p, perf)}
  </div>
</section>`;
}

// ---- What it does ----

function explain(p, s) {
  const block = (title, text, id) => `<h3${id ? ` id="${id}"` : ''}>${esc(title)}</h3><div class="body">${richText(text)}</div>`;
  return `<section class="band" id="how" aria-labelledby="h-how">
  <div class="wrap">
    <h2 id="h-how">${esc(p.t('sp_what'))}</h2>
    <div class="explain">
      ${block(p.t('lib_how'), s.how)}
      ${s.suits ? block(p.t('lib_suits'), s.suits) : ''}
      ${s.freq ? block(p.t('lib_freq'), s.freq) : ''}
      ${s.risk ? block(p.t('lib_risk'), s.risk, 'risk-text') : ''}
      <h3>${esc(p.t('lib_file'))}</h3><div class="body"><p><code>${esc(s.file)}</code></p></div>
    </div>
  </div>
</section>`;
}

// ---- Before you start + settings ----

// The robot's default position size, read from its own settings (or the shared ones).
function defaultSize(p, s) {
  const own = p.params(s.code), core = p.coreParams;
  const val = name => { const row = own.find(x => x.n === name) || core.find(x => x.n === name); return row ? Number(row.v) : NaN; };
  const ownHas = name => own.some(x => x.n === name);
  const fixed = [val('InpFixedLot'), val('InpFixedLots')].find(v => v > 0);
  if (fixed) return fmt(p.t('sp_def_lots'), { lots: fixed });
  const risk = val('InpRiskPct');
  if (risk > 0 && (ownHas('InpRiskPct') || !ownHas('InpLots'))) return fmt(p.t('sp_def_risk'), { pct: risk, max: val('InpMaxLots') });
  const lots = val('InpLots');
  return lots > 0 ? fmt(p.t('sp_def_lots'), { lots }) : '—';
}

// Table rows for a list of parameters { g: group heading, n: name, v: default, c: comment }.
function paramRows(p, list) {
  let g = null;
  const rows = [];
  const translated = (kind, text) => p.paramText(kind, text);
  list.forEach(param => {
    if (param.g && param.g !== g) {
      g = param.g;
      const tg = p.lang === 'zh-Hant' ? null : translated('g', g);
      rows.push(`<tr class="grp"><td class="g" colspan="3"${tg ? '' : (p.lang === 'zh-Hant' ? '' : ' lang="zh-Hant"')}>${esc(tg || g)}</td></tr>`);
    }
    const value = /^TM_MAGIC/.test(String(param.v)) ? p.t('sp_magic_auto') : (param.v === '' ? '—' : param.v);
    const tc = p.lang === 'zh-Hant' ? null : translated('c', param.c);
    const desc = tc ? esc(tc) : `<span${p.lang === 'zh-Hant' ? '' : ' lang="zh-Hant"'}>${esc(param.c)}</span>`;
    rows.push(`<tr><td><code>${esc(param.n)}</code></td><td>${esc(value)}</td><td>${desc}</td></tr>`);
  });
  return rows;
}

function paramTable(p, list, label) {
  return `<div class="table-scroll"><table class="data params" aria-label="${esc(label)}"><colgroup><col class="n"><col class="v"><col></colgroup><thead><tr><th scope="col">${esc(p.t('sp_param_name'))}</th><th scope="col">${esc(p.t('sp_param_default'))}</th><th scope="col">${esc(p.t('sp_param_desc'))}</th></tr></thead><tbody>
${lines(paramRows(p, list), 6)}
    </tbody></table></div>`;
}

function settings(p, s) {
  const own = p.params(s.code);
  // The four gold robots have their own complete settings; the shared "core" settings are for the library robots.
  const usesCore = !/^G\d/.test(s.code);
  const core = usesCore ? p.coreParams.filter(c => !own.some(o => o.n === c.n)) : [];
  const note = p.lang === 'zh-Hant' ? '' : p.t('sp_params_lang_note');
  const sep = p.lang === 'en' || p.lang === 'ko' ? ', ' : '、';
  const fitNames = (p.fit(s.code) || []).map(id => { const m = p.markets.find(x => x.id === id); return m ? p.marketLabel(m) : id; }).join(sep);
  return `<section class="band mist" id="settings" aria-labelledby="h-rec">
  <div class="wrap">
    <h2 id="h-rec">${esc(p.t('sp_rec'))}</h2>
    <p class="lead">${esc(p.t('sp_rec_lead'))}</p>
    <dl class="rec">
      <div><dt>${esc(p.t('sp_rec_tf'))}</dt><dd>${esc(s.tf)}</dd></div>
      <div><dt>${esc(p.t('sp_def_size'))}</dt><dd>${esc(defaultSize(p, s))}</dd></div>
      <div><dt>${esc(p.t('sp_fits'))}</dt><dd>${esc(fitNames || '—')}</dd></div>
    </dl>
    <div class="h2-row"><h2 id="h-params">${esc(p.t('sp_params'))}</h2><a href="${esc(p.url.guide())}">${esc(p.t('btn_guide'))}</a></div>
    <p class="lead">${esc(p.t('sp_params_lead'))}${note ? ' ' + esc(note) : ''}</p>
    ${own.length ? paramTable(p, own, p.t('sp_params')) : `<p>${esc(p.t('sp_params_none'))}</p>`}
    ${core.length ? `<details class="core"><summary>${esc(p.t('sp_params_core'))}</summary>${paramTable(p, core, p.t('sp_params_core'))}</details>` : ''}
  </div>
</section>`;
}

// ---- Bottom of the page ----

// The strategies next to this one in its category (previous, next, and one more), so every strategy is linked from two others.
function neighbors(p, s) {
  const list = p.strategies.filter(x => x.group === s.group);
  if (list.length < 2) return '';
  const at = list.findIndex(x => x.code === s.code);
  const picks = [];
  for (const d of [1, -1, 2, -2]) {
    const x = list[(at + d + list.length) % list.length];
    if (x.code !== s.code && !picks.includes(x)) picks.push(x);
    if (picks.length === 3) break;
  }
  const items = picks.map(r => `<li><a href="${esc(p.url.strategy(r.code))}"><span class="code">${esc(r.code)}</span><b>${esc(r.name)}</b><span class="tf">${esc(r.tf)}</span></a></li>`);
  return `<section class="band" aria-labelledby="h-nb"><div class="wrap"><div class="h2-row"><h2 id="h-nb">${esc(p.t('sp_neighbors'))}</h2><a href="${esc(p.url.home())}#library">${esc(p.t('sp_back'))}</a></div>
  <ul class="neighbors">
${lines(items, 4)}
  </ul></div></section>`;
}

function closing(p, s) {
  return `<section class="band mist" aria-labelledby="h-close">
  <div class="wrap">
    <div class="closing on-dark">
      <div><h2 id="h-close">${esc(p.t('sp_cta_title'))}</h2><p>${esc(p.t('sp_cta_desc'))}</p></div>
      <div class="btns"><a class="cta gold" href="${esc(p.buy('single', s.code))}">${esc(p.t('lib_subscribe'))}</a><a class="cta ghost" href="${esc(p.url.home())}#pricing">${esc(p.t('sp_try'))}</a></div>
    </div>
  </div>
</section>`;
}

function buyBar(p, s) {
  return `<div class="buybar" id="buybar"><div><b>${esc(s.name)}</b><span>${esc(p.price('single'))}${esc(p.t('per_month'))}</span></div><a class="cta sm" href="${esc(p.buy('single', s.code))}">${esc(p.t('lib_subscribe'))}</a></div>`;
}

function strategy(p, s) {
  const P = p.perf(s.code);
  const perf = p.perfOf(s.code);
  const suffix = p.t('sp_desc_suffix');
  const description = shortText(p.lead(s), 155 - suffix.length) + suffix;
  const longTitle = s.name + p.t('sp_title_suffix');
  const title = longTitle.length > 65 ? s.name + p.t('sp_title_suffix_short') : longTitle;
  const jsonLd = [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: p.t('nav_library'), item: p.abs(p.alternatePaths ? p.alternatePaths[p.lang].replace(/s\/[^/]+$/, '') : '') },
      { '@type': 'ListItem', position: 2, name: s.name, item: p.abs(p.sitePath) },
    ],
  }];
  return sitePage(p, {
    title,
    description,
    ogType: 'article',
    jsonLd,
    bodyClass: 'has-buybar',
    content: `${breadcrumb(p, s)}
${hero(p, s, P, perf)}
${subnav(p, s)}

${perfSection(p, s, P, perf)}

${explain(p, s)}

${settings(p, s)}

${neighbors(p, s)}

${closing(p, s)}`,
    after: buyBar(p, s),
  });
}

// The not-found view of the old strategy.html address.
function notFound(p, pEn) {
  return `<section class="nf"><div class="wrap"><h1>${esc(p.t('sp_notfound'))}</h1><p lang="${esc(pEn.lang)}">${esc(pEn.t('sp_notfound'))}</p><div class="btns"><a class="cta" href="${esc(p.url.home())}#library">${esc(p.t('sp_back'))}</a><a class="cta ghost" href="${esc(pEn.url.home())}#library" lang="${esc(pEn.lang)}">${esc(pEn.t('sp_back'))}</a></div></div></section>`;
}

module.exports = { strategy, notFound };
