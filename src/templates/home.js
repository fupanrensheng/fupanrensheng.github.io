'use strict';
const { esc, lines } = require('./html');
const { sitePage } = require('./layout');
const { chartSvg } = require('./chart');

/*
 * The home page, one function per section, in page order:
 * hero · stats · markets strip · library · pricing · "auto" band · how to start · journal band · FAQ.
 */

const FAQ_COUNT = 7;                // faq_1_q / faq_1_a … faq_7_q / faq_7_a in i18n.js
// The symbols shown in the strip under the stats (the names next to them are translated).
const MARKET_STRIP = [['market_gold', 'XAUUSD'], ['market_nas', 'NAS100'], ['market_spx', 'US500'], ['market_btc', 'BTCUSD'], ['market_fx', 'EURUSD…']];

function hero(p) {
  const chart = chartSvg({ entry: p.t('chart_entry'), stop: p.t('chart_stop'), target: p.t('chart_target'), range: p.t('chart_range') });
  return `<header class="hero">
  <div class="wrap">
    <div>
      <h1><span id="heroT1">${esc(p.t('hero_title_1').replace('{n}', p.strategies.length))}</span><br><span>${esc(p.t('hero_title_2'))}</span></h1>
      <p>${esc(p.t('hero_desc'))}</p>
      <a class="cta" href="#library">${esc(p.t('hero_cta_library'))}</a>
      <a class="cta ghost" href="#pricing">${esc(p.t('hero_cta_trial'))}</a>
    </div>
    <figure class="chart">
      <svg id="heroChart" viewBox="0 0 520 330" role="img" aria-labelledby="chartCap">${chart}</svg>
      <figcaption id="chartCap">${esc(p.t('chart_caption'))}</figcaption>
    </figure>
  </div>
</header>`;
}

function stats(p) {
  return `<div class="figures">
  <div class="wrap">
    <div class="stats">
      <div><b id="statN">${p.strategies.length}</b><span>${esc(p.t('stat_strategies'))}</span></div>
      <div><b id="statG">${p.groups.length}</b><span>${esc(p.t('stat_groups'))}</span></div>
      <div><b>${p.config.LANGS.length}</b><span>${esc(p.t('stat_langs'))}</span></div>
      <div><b>${esc(p.price('single'))}</b><span>${esc(p.t('stat_demo'))}</span></div>
    </div>
  </div>
</div>`;
}

function marketsStrip(p) {
  const items = MARKET_STRIP.map(([key, symbol]) => `    <span><strong>${esc(p.t(key))}</strong>${esc(symbol)}</span>`);
  return `<div class="wrap">
  <div class="markets">
${items.join('\n')}
    <span>${esc(p.t('markets_note'))}</span>
  </div>
</div>`;
}

// ---- Library: filters + one row per strategy. assets/site.js shows / hides the rows. ----

// The category buttons: "all" first, then the categories that have strategies.
function categoryFilters(p) {
  const button = (id, label, count, pressed) =>
    `<button type="button" data-g="${esc(id)}" aria-pressed="${pressed}">${esc(label)} ${count}</button>`;
  const buttons = [button('all', p.t('filter_all'), p.strategies.length, true)]
    .concat(p.groups.map(group => button(group.id, p.t('group_' + group.id), group.count, false)));
  return `<div class="filters" id="filters" role="group" aria-label="${esc(p.t('lib_title'))}">
${lines(buttons, 6)}
    </div>`;
}

// The "by market" select and its note.
function marketFilter(p) {
  const options = [`<option value="all">${esc(p.t('filter_market_all'))}</option>`]
    .concat(p.markets.map(market => `<option value="${esc(market.id)}">${esc(p.marketLabel(market))}</option>`));
  return `<div class="mkt-row" id="mktRow">
      <label for="mkt">${esc(p.t('filter_market'))}</label>
      <select class="lang" id="mkt">
${lines(options, 8)}
      </select>
      <span class="small" id="mktNote">${esc(p.t('filter_market_note'))}</span>
    </div>`;
}

// One strategy row. data-g (category) and data-m (the markets it fits) are what the filters look at.
function libraryRow(p, s) {
  return `<li data-g="${esc(s.group)}" data-m="${esc((p.fit(s.code) || []).join(' '))}"><a class="row" href="${esc(p.url.strategy(s.code))}"><span class="tag ${esc(s.group)}">${esc(p.t('group_' + s.group))}</span><span class="nm">${esc(s.name)}<small>${esc(s.how)}</small></span><span class="tf">${esc(s.tf)}</span><span class="go" aria-hidden="true"></span></a></li>`;
}

function library(p) {
  // Rows are grouped by category, in the configured category order (a stable sort, as before).
  const order = {}; p.config.GROUPS.forEach((id, i) => { order[id] = i; });
  const rows = p.strategies.slice().sort((a, b) => order[a.group] - order[b.group]).map(s => libraryRow(p, s));
  return `<section id="library" class="band mist">
  <div class="wrap">
    <h2>${esc(p.t('lib_title'))}</h2>
    <p class="lead">${esc(p.t('lib_lead'))}</p>
    ${categoryFilters(p)}
    ${marketFilter(p)}
    <ul class="lib" id="lib">
${lines(rows, 6)}
    </ul>
    <p class="note">${esc(p.t('lib_note'))}</p>
  </div>
</section>`;
}

// ---- Pricing ----

// One plan card. `features` is the <ul> of the card.
function plan(p, { hot, name, price, desc, features, buyUrl, buyText }) {
  return `      <div class="plan${hot ? ' hot' : ''}">${hot ? `
        <span class="badge">${esc(p.t('popular'))}</span>` : ''}
        <h3>${esc(name)}</h3>
        <div class="price">${esc(price)}<small>${esc(p.t('per_month'))}</small></div>
        <p>${esc(desc)}</p>
        ${features}
        <a class="cta" href="${esc(buyUrl)}">${esc(buyText)}</a>
      </div>`;
}

const featureList = (p, keys) => `<ul>${keys.map(key => `<li>${esc(p.t(key))}</li>`).join('')}</ul>`;

// The category pack lists every category with its number of strategies.
const packList = p => `<ul id="packList">${p.groups.map(group => `<li>${esc(p.t('group_' + group.id))} (${group.count})</li>`).join('')}</ul>`;

function pricing(p) {
  const { GUMROAD } = p.config;
  return `<section id="pricing" class="band">
  <div class="wrap">
    <h2>${esc(p.t('pricing_title'))}</h2>
    <p class="lead" style="margin-bottom:18px">${esc(p.t('pricing_lead'))}</p>
    <div class="launch">${esc(p.t('launch'))}</div>
    <div class="plans">
${plan(p, { name: p.t('plan_single'), price: p.price('single'), desc: p.t('plan_single_desc'), features: featureList(p, ['plan_feat_auto', 'plan_feat_multi', 'plan_feat_journal']), buyUrl: GUMROAD.single, buyText: p.t('btn_single') })}
${plan(p, { hot: true, name: p.t('plan_pack'), price: p.price('pack'), desc: p.t('plan_pack_desc'), features: packList(p), buyUrl: GUMROAD.pack, buyText: p.t('btn_pack') })}
${plan(p, { name: p.t('plan_all'), price: p.price('all'), desc: p.t('plan_all_desc'), features: featureList(p, ['plan_feat_new', 'plan_feat_auto', 'plan_feat_journal']), buyUrl: GUMROAD.all, buyText: p.t('btn_all') })}
    </div>
    <p class="small" style="margin-top:16px">${esc(p.t('per_year_note'))}</p>
  </div>
</section>`;
}

// ---- The rest of the page ----

function autoBand(p) {
  const items = [1, 2, 3, 4].map(i => `      <div><h3>${esc(p.t(`auto_${i}_t`))}</h3><p>${esc(p.t(`auto_${i}_d`))}</p></div>`);
  return `<section class="band navy">
  <div class="wrap">
    <h2>${esc(p.t('auto_title'))}</h2>
    <div class="auto">
${items.join('\n')}
    </div>
  </div>
</section>`;
}

function howToStart(p) {
  const steps = [1, 2, 3, 4].map(i => `<li>${esc(p.t('step_' + i))}</li>`);
  return `<section id="start" class="band mist">
  <div class="wrap">
    <h2>${esc(p.t('start_title'))}</h2>
    <p class="lead">${esc(p.t('start_lead'))}</p>
    <ol class="steps">
${lines(steps, 6)}
    </ol>
    <p style="margin:32px 0 0"><a class="cta" href="#pricing">${esc(p.t('btn_download'))}</a><a class="cta ghost" id="guideLink" href="${esc(p.url.guide())}">${esc(p.t('btn_guide'))}</a></p>
  </div>
</section>`;
}

function journalBand(p) {
  return `<section class="band navy">
  <div class="wrap journal">
    <div>
      <h2>${esc(p.t('journal_title'))}</h2>
      <p>${esc(p.t('journal_desc'))}</p>
      <a class="cta gold" href="#pricing">${esc(p.t('journal_btn'))}</a>
    </div>
    <div class="big"><span style="display:inline;font-size:inherit;color:inherit;margin:0;letter-spacing:inherit">${esc(p.t('journal_big'))}</span><span>${esc(p.t('journal_big_sub'))}</span></div>
  </div>
</section>`;
}

function faq(p) {
  const items = [];
  for (let i = 1; i <= FAQ_COUNT; i++) items.push(`<details><summary>${esc(p.t(`faq_${i}_q`))}</summary><p>${esc(p.t(`faq_${i}_a`))}</p></details>`);
  return `<section id="faq" class="band faq">
  <div class="wrap faq-wrap">
    <h2>${esc(p.t('faq_title'))}</h2>
    <div id="faqList">
${lines(items, 6)}
    </div>
  </div>
</section>`;
}

function home(p) {
  return sitePage(p, {
    title: p.t('meta_title'),
    description: p.t('meta_desc'),
    bar: {
      brandHref: '#',
      nav: [
        { href: '#library', text: p.t('nav_library') },
        { href: '#pricing', text: p.t('nav_pricing'), keep: true },
        { href: '#start', text: p.t('nav_start') },
        { href: '#faq', text: p.t('nav_faq') },
      ],
    },
    content: `${hero(p)}

<main>
${stats(p)}
${marketsStrip(p)}

${library(p)}

${pricing(p)}

${autoBand(p)}

${howToStart(p)}

${journalBand(p)}

${faq(p)}
</main>`,
  });
}

module.exports = { home };
