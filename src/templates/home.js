'use strict';
const { esc, lines, icon } = require('./html');
const { sitePage } = require('./layout');
const { chartSvg } = require('./chart');
const { pcNote } = require('./pc-note');

/*
 * The home page, one function per section, in page order:
 * hero (+ entry cards) · library · pricing (+ "before you subscribe") · how to start (+ what happens after payment) ·
 * journal · FAQ · closing band.
 */

function hero(p) {
  const chart = chartSvg({ entry: p.t('chart_entry'), stop: p.t('chart_stop'), target: p.t('chart_target'), range: p.t('chart_range') });
  const facts = [p.t('hero_fact_1'), p.tf('hero_fact_2', { price: p.price('single') }), p.t('hero_fact_3')];
  return `<section class="hero" aria-labelledby="h-hero">
  <div class="wrap hero-in">
    <div>
      <h1 id="h-hero"><span>${esc(p.tf('hero_title_1', { n: p.strategies.length }))}</span><span>${esc(p.t('hero_title_2'))}</span></h1>
      <p class="intro">${esc(p.t('hero_desc'))}</p>
      <div class="btns"><a class="cta" href="#library">${esc(p.t('hero_cta_library'))}</a><a class="cta ghost" href="#pricing">${esc(p.t('hero_cta_trial'))}</a></div>
      ${pcNote(p)}
      <ul class="facts-list">${facts.map(x => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>
      <p class="risk-line">${icon('alert')}<span>${esc(p.t('hero_risk'))} <a href="${esc(p.url.terms())}">${esc(p.t('footer_terms'))}</a></span></p>
    </div>
    <figure class="chart">
      <p class="chart-tag" aria-hidden="true">${esc(p.t('chart_tag'))}</p>
      <svg viewBox="0 0 520 330" role="img" aria-labelledby="chartCap">${chart}</svg>
      <ul class="legend" aria-label="${esc(p.t('chart_legend'))}"><li class="l-tgt">${esc(p.t('chart_target'))}</li><li class="l-ent">${esc(p.t('chart_entry'))}</li><li class="l-stp">${esc(p.t('chart_stop'))}</li><li class="l-rng">${esc(p.t('chart_range'))}</li></ul>
      <figcaption id="chartCap">${esc(p.t('chart_caption'))}</figcaption>
    </figure>
  </div>
  ${entryCards(p)}
</section>`;
}

// ---- Entry cards under the hero: four links to the main areas. Every number comes from the data, never typed in. ----

// What kind of instrument each market is (for the "markets" card). Markets not listed here are counted but not named.
const MARKET_KIND = {
  XAUUSD: 'gold', XAGUSD: 'silver', NAS100: 'index', US500: 'index', DAX: 'index', NIKKEI: 'index',
  EURUSD: 'fx', GBPUSD: 'fx', USDJPY: 'fx', WTI: 'oil', BTC: 'crypto', ETH: 'crypto', QQQ: 'stock', AAPL: 'stock',
};
const KIND_ORDER = ['gold', 'silver', 'index', 'fx', 'oil', 'crypto', 'stock'];

// A list in this language: "A、B、C" (Chinese, Japanese) or "A, B, C" (English, Korean).
const listOf = (p, items) => items.join(p.lang === 'en' || p.lang === 'ko' ? ', ' : '、');

function entryCards(p) {
  // The markets that at least one strategy is designed for (src/data/markets.js "fit").
  const offered = new Set();
  for (const s of p.strategies) for (const id of (p.fit(s.code) || [])) offered.add(id);
  const kinds = KIND_ORDER.filter(kind => [...offered].some(id => MARKET_KIND[id] === kind));
  let kindText = listOf(p, kinds.map(kind => p.t('mk_kind_' + kind)));
  if (p.lang === 'en') kindText = kindText.charAt(0).toUpperCase() + kindText.slice(1);
  const plans = listOf(p, ['single', 'pack', 'all'].map(id => p.t('plan_' + id)));
  const cards = [
    ['#library', 'chart', p.tf('entry_lib_t', { n: p.strategies.length }), p.tf('entry_lib_d', { g: p.groups.length }), ''],
    ['#pricing', 'card', p.tf('entry_price_t', { price: p.price('single') }), plans, ''],
    [p.url.guide() + '#s1', 'monitor', p.t('entry_need_t'), p.t('entry_need_d'), ''],
    ['#library', 'globe', p.tf('entry_mkt_t', { n: offered.size }), kindText, ' data-focus="mkt"'],
  ].map(([href, ic, title, sub, extra]) =>
    `<li><a href="${esc(href)}"${extra}><span class="ic">${icon(ic)}</span><span class="tx"><b>${esc(title)}</b><span>${esc(sub)}</span></span><span class="go" aria-hidden="true"></span></a></li>`);
  return `<nav class="wrap entry" aria-label="${esc(p.t('entry_label'))}">
    <ul>
${lines(cards, 6)}
    </ul>
  </nav>`;
}

// ---- Library: filters + the strategies grouped by category. assets/site.js shows / hides rows and categories. ----

function filters(p) {
  const button = (id, label, count, pressed) =>
    `<button type="button" data-g="${esc(id)}" aria-pressed="${pressed}">${esc(label)}<span class="num">${count}</span></button>`;
  const buttons = [button('all', p.t('filter_all'), p.strategies.length, true)]
    .concat(p.groups.map(group => button(group.id, p.t('group_' + group.id), group.count, false)));
  const options = [`<option value="all">${esc(p.t('filter_market_all'))}</option>`]
    .concat(p.markets.map(market => `<option value="${esc(market.id)}">${esc(p.marketLabel(market))}</option>`));
  return `<div class="lib-tools" id="libTools" hidden>
      <div class="chips-row" id="filters" role="group" aria-label="${esc(p.t('lib_title'))}">
${lines(buttons, 8)}
      </div>
      <div class="tools-row">
        <span class="tool"><label for="mkt">${esc(p.t('filter_market'))}</label>
        <select class="lang" id="mkt">${options.join('')}</select></span>
        <span class="tool"><label for="sort">${esc(p.t('sort_label'))}</label>
        <select class="lang" id="sort"><option value="group">${esc(p.t('sort_group'))}</option><option value="ret">${esc(p.t('sort_ret'))}</option><option value="dd">${esc(p.t('sort_dd'))}</option></select></span>
        <span class="count" id="libCount" aria-live="polite" data-tpl="${esc(p.t('lib_count'))}">${esc(p.tf('lib_count', { n: p.strategies.length }))}</span>
        <span class="sr" id="libSortLive" aria-live="polite"></span>
      </div>
    </div>
    <p class="tools-note">${esc(p.t('filter_market_note'))}</p>`;
}

const STATUS_CLASS = { untested: 'untested', weak: 'weak', checking: 'checking' };

// A market's name in this language (markets.js, else PERF_TEXT.mk for test instruments such as QQQ, else its id).
function marketName(p, id) {
  const market = p.markets.find(x => x.id === id);
  return market ? p.marketLabel(market) : ((p.pt('mk') || {})[id] || id);
}

// The column header of the library table. Screen readers get the same labels inside every row instead.
function tableHead(p) {
  return `<div class="tbl-head" aria-hidden="true"><span class="h-name">${esc(p.t('lib_c_name'))}</span><span class="h-ret">${esc(p.t('sp_perf_ret'))}</span><span class="h-dd">${esc(p.t('sp_perf_dd'))}</span><span class="h-per">${esc(p.t('sp_perf_period'))}</span><span class="h-tf">${esc(p.t('sp_tf'))}</span></div>`;
}

/*
 * One strategy row: name and summary, then the original perf.js numbers of its main shown market (the row that heads
 * the strategy page's performance table): return, max drawdown and backtest period, printed exactly as written in perf.js.
 * data-m (the markets it fits) and data-g (its category) are what the filters look at; data-ret / data-dd are what sorting uses.
 * data-pm holds the original texts of every shown market ({"XAUUSD":["+474.4%","7.3%",474.4,7.3]}): with an instrument picked,
 * site.js shows and sorts by that instrument's numbers, or the hidden "not published" cell (.c-none.alt) when it has none.
 * The small labels (.lbl) are visible on phones and read by screen readers; on wide screens the header row shows them.
 */
function row(p, s) {
  const state = p.perfOf(s.code).state;
  const status = STATUS_CLASS[state] ? `<span class="st ${STATUS_CLASS[state]}">${esc(p.t('st_' + state))}</span>` : '';
  const { rows, main } = p.summary(s.code);
  const period = (p.perf(s.code) || {}).period || '';
  const lbl = key => `<span class="lbl">${esc(p.t(key))}</span>`;
  const none = cls => `<span class="c-none${cls}"><span class="dash" aria-hidden="true">—</span><span><span class="alt-mk"></span>${esc(p.t('sp_perf_none'))}</span></span>`;
  const numbers = main
    ? `<span class="c-ret">${lbl('sp_perf_ret')}<b class="${main.retNum < 0 ? 'neg' : 'pos'}">${esc(main.ret)}</b><span class="mk"><span class="sr">${esc(p.t('sp_perf_market'))} </span><span class="mkn">${esc(marketName(p, main.m))}</span></span></span><span class="c-dd">${lbl('sp_perf_dd')}<b class="neg">${esc(main.dd)}</b></span><span class="c-per">${lbl('sp_perf_period')}<b>${esc(period)}</b></span>${none(' alt')}`
    : none('');
  const perMarket = {};
  for (const r of rows) perMarket[r.m] = [r.ret, r.dd, r.retNum, r.ddNum];
  const data = main ? ` data-ret="${esc(main.retNum)}" data-dd="${esc(main.ddNum)}" data-pm="${esc(JSON.stringify(perMarket))}"` : '';
  return `<li data-m="${esc((p.fit(s.code) || []).join(' '))}" data-g="${esc(s.group)}"${data}><a href="${esc(p.url.strategy(s.code))}"><span class="code">${esc(s.code)}</span><span class="txt"><span class="nm">${esc(s.name)}${status}</span><span class="ld">${esc(p.lead(s))}</span></span>${numbers}<span class="tf"><span class="sr">${esc(p.t('sp_tf'))} </span>${esc(s.tf)}</span><span class="go" aria-hidden="true"></span></a></li>`;
}

function category(p, group) {
  const list = p.strategies.filter(s => s.group === group.id);
  return `<section class="cat" data-g="${esc(group.id)}" aria-labelledby="cat-${esc(group.id)}">
      <div class="cat-head">
        <h3 id="cat-${esc(group.id)}">${esc(p.t('group_' + group.id))}</h3><span class="num">${list.length}</span>
        <p>${esc(p.t('group_' + group.id + '_d'))}</p>
        <a class="pack-link" href="${esc(p.buy('pack', group.id))}">${esc(p.tf('lib_pack', { price: p.price('pack') }))}</a>
      </div>
      <div class="tbl">
        ${tableHead(p)}
        <ul class="rows">
${lines(list.map(s => row(p, s)), 10)}
        </ul>
      </div>
      <button type="button" class="more" hidden>${esc(p.tf('lib_more', { n: list.length }))}</button>
    </section>`;
}

// The note under the table: how the numbers were chosen, then the existing backtest wording and its source (src/data/perf.js).
function tableNote(p) {
  const spaced = p.lang === 'en' || p.lang === 'ko';
  const source = p.t('sp_perf_source') + p.colon + p.pt('source') + (spaced ? '.' : '。');
  return esc([p.t('lib_tbl_note'), p.pt('card'), source].join(spaced ? ' ' : ''));
}

function library(p) {
  return `<section id="library" class="band mist" aria-labelledby="h-lib">
  <div class="wrap">
    <h2 id="h-lib">${esc(p.t('lib_title'))}</h2>
    <p class="lead">${esc(p.t('lib_lead'))}</p>
    ${filters(p)}
    <div id="lib" data-colon="${esc(p.colon)}">
${p.groups.map(group => '    ' + category(p, group)).join('\n')}
      <section class="cat flat" id="libFlat" hidden aria-label="${esc(p.t('lib_title'))}">
        <div class="tbl">
          ${tableHead(p)}
          <ul class="rows" id="flatRows"></ul>
        </div>
      </section>
    </div>
    <div class="empty" id="libEmpty" hidden><span>${esc(p.t('lib_empty'))}</span><button type="button" class="cta ghost sm" id="libReset">${esc(p.t('lib_reset'))}</button></div>
    <p class="tbl-note">${tableNote(p)}</p>
    <p class="lib-note">${esc(p.t('lib_note'))}</p>
  </div>
</section>`;
}

// ---- Pricing ----

const feature = text => `<li>${icon('check')}<span>${esc(text)}</span></li>`;

function plan(p, { id, hot, features, buyText }) {
  const option = id === 'all' ? 'ALL' : null;
  return `      <div class="plan${hot ? ' hot' : ''}">
        <h3>${esc(p.t('plan_' + id))}</h3>
        <div class="price">${esc(p.price(id))}<small>${esc(p.t('per_month'))}</small></div>
        <p class="yearly">${esc(p.tf('plan_yearly', { price: p.priceYearly(id) }))}<br><a href="${esc(p.buy(id, option, { yearly: true }))}">${esc(p.t('btn_yearly'))}</a></p>
        <p class="desc">${esc(p.t('plan_' + id + '_desc'))}</p>
        ${features}
        <a class="cta" href="${esc(p.buy(id, option))}">${esc(buyText)}</a>
      </div>`;
}

function pricing(p) {
  const n = p.strategies.length;
  const singleFeatures = `<ul>${[p.tf('plan_feat_one', { n }), p.t('plan_feat_auto'), p.t('plan_feat_journal')].map(feature).join('')}</ul>`;
  const packFeatures = `<ul class="packs">${p.groups.map(group => `<li><a href="${esc(p.buy('pack', group.id))}"><span>${esc(p.t('group_' + group.id))}</span><span class="num">${group.count}</span></a></li>`).join('')}</ul>`;
  const allFeatures = `<ul>${[p.tf('plan_feat_all', { n }), p.t('plan_feat_new'), p.t('plan_feat_auto'), p.t('plan_feat_journal')].map(feature).join('')}</ul>`;
  const pre = [1, 2, 3, 4, 5, 6].map(i => `<li>${icon(['monitor', 'refresh', 'key', 'card', 'doc', 'alert'][i - 1])}<span>${esc(p.t('pre_' + i))}</span></li>`);
  return `<section id="pricing" class="band" aria-labelledby="h-pricing">
  <div class="wrap">
    <h2 id="h-pricing">${esc(p.t('pricing_title'))}</h2>
    <p class="lead">${esc(p.t('pricing_lead'))}</p>
    <div class="offer">${p.config.LAUNCH_CODE ? `<span class="launch">${esc(p.tf('launch', { code: p.config.LAUNCH_CODE }))}</span>` : ''}<p class="plan-status">${esc(p.t('plan_status'))}</p></div>
    <div class="plans">
${plan(p, { id: 'single', features: singleFeatures, buyText: p.t('btn_single') })}
${plan(p, { id: 'pack', hot: true, features: packFeatures, buyText: p.t('btn_pack') })}
${plan(p, { id: 'all', features: allFeatures, buyText: p.t('btn_all') })}
    </div>
    <div class="pre">
      <h3>${esc(p.t('pre_title'))}</h3>
      <ul>
${lines(pre, 8)}
      </ul>
      <p><a href="${esc(p.url.terms())}">${esc(p.t('footer_terms'))}</a></p>
    </div>
  </div>
</section>`;
}

// ---- How to start + what happens after payment ----

function howToStart(p) {
  const steps = [1, 2, 3, 4].map(i => `<li>${esc(p.t('step_' + i))}</li>`);
  const after = [['key', 1], ['refresh', 2], ['shield', 3]].map(([ic, i]) =>
    `<div><span class="ic">${icon(ic)}</span><b>${esc(p.t(`auto_${i}_t`))}</b><p>${esc(p.t(`auto_${i}_d`))}</p></div>`);
  return `<section id="start" class="band mist" aria-labelledby="h-start">
  <div class="wrap">
    <h2 id="h-start">${esc(p.t('start_title'))}</h2>
    <p class="lead">${esc(p.t('start_lead'))}</p>
    <ol class="steps">
${lines(steps, 6)}
    </ol>
    <div class="after">
      <h3>${esc(p.t('auto_title'))}</h3>
      <div class="after-grid">
${lines(after, 8)}
      </div>
    </div>
    <div class="btns start-btns"><a class="cta" href="#pricing">${esc(p.t('nav_pricing'))}</a><a class="cta ghost" href="${esc(p.url.guide())}">${esc(p.t('btn_guide'))}</a></div>
  </div>
</section>`;
}

// ---- Journal: the claim, and a small labelled illustration of how the report counts wins ----

function journal(p) {
  const rows = [
    ['11-03 21:40', 'XAUUSD', 'tp', p.t('jr_tp'), '+2.0R'],
    ['11-04 16:05', 'NAS100', 'be', p.t('jr_be'), '0.0R'],
    ['11-05 22:30', 'XAUUSD', 'sl', p.t('jr_sl'), '−1.0R'],
    ['11-06 15:15', 'US500', 'sm', p.t('jr_small'), '+0.3R'],
  ].map(([time, sym, cls, text, r]) => `<tr><td class="num when">${time.split(' ').map(x => `<span>${esc(x)}</span>`).join(' ')}</td><td class="num">${esc(sym)}</td><td><span class="res ${cls}"><i></i>${esc(text)}</span></td><td class="num">${esc(r)}</td></tr>`);
  return `<section class="band navy on-dark" aria-labelledby="h-journal">
  <div class="wrap journal">
    <div>
      <h2 id="h-journal">${esc(p.t('journal_title'))}</h2>
      <p class="slogan">${esc(p.t('journal_big'))}<small>${esc(p.t('journal_big_sub'))}</small></p>
      <p>${esc(p.t('journal_desc'))}</p>
      <a class="cta gold" href="#pricing">${esc(p.t('journal_btn'))}</a>
    </div>
    <figure class="mock">
      <table>
        <thead><tr><th scope="col">${esc(p.t('jr_c_time'))}</th><th scope="col">${esc(p.t('jr_c_sym'))}</th><th scope="col">${esc(p.t('jr_c_res'))}</th><th scope="col">R</th></tr></thead>
        <tbody>
${lines(rows, 10)}
        </tbody>
      </table>
      <div class="rule"><span>${esc(p.t('jr_rule'))}</span><b>${esc(p.t('jr_example'))}</b></div>
      <figcaption>${esc(p.t('jr_caption'))}</figcaption>
    </figure>
  </div>
</section>`;
}

// ---- FAQ + contact ----

function faq(p, count) {
  const items = [];
  for (let i = 1; i <= count; i++) items.push(`<details><summary>${esc(p.t(`faq_${i}_q`))}</summary><p>${esc(p.t(`faq_${i}_a`))}</p></details>`);
  const email = p.config.CONTACT_EMAIL;
  return `<section id="faq" class="band" aria-labelledby="h-faq">
  <div class="wrap faq-wrap">
    <div class="faq-side">
      <h2 id="h-faq">${esc(p.t('faq_title'))}</h2>
      <div class="contact">
        <h3>${esc(p.t('contact_title'))}</h3>
        <p>${esc(p.t('contact_desc'))}</p>
        <a class="cta ghost sm" href="mailto:${esc(email)}">${icon('mail')}${esc(email)}</a>
      </div>
    </div>
    <div class="qa">
${lines(items, 6)}
    </div>
  </div>
</section>`;
}

// ---- Closing band: subscribe, watch it on a demo account, then go live. The two main actions again. ----

function closingBand(p) {
  return `<section class="end-band" aria-labelledby="h-end">
  <div class="wrap">
    <div class="end-in on-dark">
      <div>
        <h2 id="h-end">${esc(p.t('home_cta_title'))}</h2>
        <p>${esc(p.t('home_cta_desc'))}</p>
      </div>
      <div class="btns"><a class="cta gold" href="#library">${esc(p.t('hero_cta_library'))}</a><a class="cta ghost" href="#pricing">${esc(p.t('hero_cta_trial'))}</a></div>
    </div>
  </div>
</section>`;
}

// The number of FAQ questions that exist in this language pack.
const faqCount = pack => { let n = 0; while (pack.ui['faq_' + (n + 1) + '_q'] != null) n++; return n; };

function home(p, pack) {
  const n = faqCount(pack);
  const faqData = [];
  for (let i = 1; i <= n; i++) faqData.push({ '@type': 'Question', name: p.t(`faq_${i}_q`), acceptedAnswer: { '@type': 'Answer', text: p.t(`faq_${i}_a`) } });
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'Organization', name: p.brand.mark, alternateName: 'FuPan Life', url: p.abs(''), logo: p.abs('assets/icons/icon-512.png'), email: p.config.CONTACT_EMAIL },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: p.brand.latin || p.brand.mark, url: p.abs(p.sitePath), inLanguage: p.lang },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqData },
  ];
  return sitePage(p, {
    title: p.t('meta_title'),
    description: p.t('meta_desc'),
    ogTitle: p.t('og_title'),
    jsonLd,
    content: `${hero(p)}

${library(p)}

${pricing(p)}

${howToStart(p)}

${journal(p)}

${faq(p, n)}

${closingBand(p)}`,
  });
}

module.exports = { home };
