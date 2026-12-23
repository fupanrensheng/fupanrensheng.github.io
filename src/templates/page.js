'use strict';
const { fmt, shortText } = require('./html');
const { performanceOf, summaryOf, fmtCagr, fmtDd, fmtYears } = require('./perf-rules');

/*
 * The "page" object that every template receives as `p`:
 * the page's language, its texts and data, and URLs that are relative to this page.
 *
 *   p.lang                    'zh-Hant' | 'zh-Hans' | 'en' | 'ko' | 'ja'  (also the <html lang>)
 *   p.t('nav_library')        a text from src/data/i18n.js (+ ui-site.js) in this page's language (the build fails if it is missing)
 *   p.tf('lib_count', {n: 5}) the same, with {placeholders} filled in
 *   p.pt('risk_title')        a text from PERF_TEXT in src/data/perf.js
 *   p.url.home()              this language's home page, e.g. './' or '../'   (add '#pricing' yourself)
 *   p.url.strategy('G1')      a strategy page in this language
 *   p.url.guide()  p.url.terms()  p.url.asset('site.css')
 *   p.abs(sitePath)           the absolute address of a site path (canonical links, sitemap, social previews)
 *   p.sitePath                this page's own site path ('' for the zh-Hant home page, 'en/s/g1.html', ...)
 *   p.alternates              { language: URL of this same page in that language }, or null when the page has one language only
 *   p.buy(plan, option, opts) Gumroad checkout link; option = strategy code / category id; opts.yearly
 *   p.perfOf(code)            { state, rows } after the publishing rules (src/templates/perf-rules.js)
 *   p.summary(code)           { years, rows (+ cagr), best } of the shown rows: the headline numbers (perf-rules.js summaryOf)
 *   p.fmtCagr(x) p.fmtDd(x) p.fmtYears(x)   display formats of those numbers ("+56.3%", "−7.3%", "3.9")
 *   p.lead(s)                 the one-sentence summary of a strategy
 *   p.paramText(kind, text)   a settings group title (kind 'g') or description ('c') in this page's language
 */

// Site paths, relative to the site root. A path that ends with "/" (or the empty path) is a directory and means its index.html.
function createRoutes(config) {
  const dirOf = lang => config.LANGS.find(l => l.key === lang).dir;
  return {
    home: lang => dirOf(lang),
    strategy: (lang, code) => dirOf(lang) + 's/' + code.toLowerCase() + '.html',
    guide: lang => dirOf(lang) + 'guide.html',
    terms: lang => (lang === config.DEFAULT_LANG ? 'terms.html' : dirOf(lang) + 'terms.html'),
    asset: name => 'assets/' + name,
  };
}

// The output file of a site path ('en/' -> 'en/index.html').
const fileOf = sitePath => (sitePath === '' || sitePath.endsWith('/') ? sitePath + 'index.html' : sitePath);

// The relative URL from the page file `from` to the site path `to`. Directories keep their trailing slash; never "index.html".
function relativeUrl(from, to) {
  const fromDirs = from.split('/').slice(0, -1);
  const toDirs = to.split('/').slice(0, -1);
  const toFile = to.split('/').pop();
  let same = 0;
  while (same < fromDirs.length && same < toDirs.length && fromDirs[same] === toDirs[same]) same++;
  const up = '../'.repeat(fromDirs.length - same);
  const down = toDirs.slice(same).map(dir => dir + '/').join('');
  return up + down + toFile || './';
}

/*
 * site: { config, routes, data: { I18N, PERF, PERF_TEXT, PARAMS, PARAMS_I18N, MARKETS }, assetVersion, problem(message) }
 * options: path (output file), lang, sitePath (for canonical links; defaults to the path),
 *          and for a page that exists in every language: route = language => site path of this page.
 */
function createPage(site, { path, lang, route, sitePath }) {
  const { config, routes, data } = site;
  const pack = data.I18N[lang] || { ui: {}, strategies: [] };
  const perfText = (data.PERF_TEXT || {})[lang] || {};
  const paramsText = (data.PARAMS_I18N || {})[lang] || null;
  const to = target => relativeUrl(path, target);

  const t = key => {
    if (pack.ui[key] == null) { site.problem(`ui text "${key}" is used by a template but missing in language "${lang}" (src/data/i18n.js or ui-site.js)`); return ''; }
    return pack.ui[key];
  };
  const pt = key => {
    if (perfText[key] == null) { site.problem(`PERF_TEXT "${key}" is used by a template but missing in language "${lang}" (src/data/perf.js)`); return ''; }
    return perfText[key];
  };

  const strategies = pack.strategies;
  const markets = data.MARKETS.markets;
  // The categories that have at least one strategy, in the configured order, with their number of strategies.
  const groups = config.GROUPS
    .map(id => ({ id, count: strategies.filter(s => s.group === id).length }))
    .filter(group => group.count > 0);

  let alternates = null, alternatePaths = null;
  if (route) {
    alternates = {}; alternatePaths = {};
    for (const l of config.LANGS) { alternatePaths[l.key] = route(l.key); alternates[l.key] = to(route(l.key)); }
  }
  const money = n => config.CURRENCY + Number(n).toLocaleString('en-US');
  const zhNames = {};
  for (const s of (data.I18N[config.DEFAULT_LANG] || { strategies: [] }).strategies) zhNames[s.code] = s.name;

  return {
    path, lang, config, t, pt,
    tf: (key, vars) => fmt(t(key), vars),
    isDefaultLang: lang === config.DEFAULT_LANG,
    langInfo: config.LANGS.find(l => l.key === lang),
    brand: config.BRAND[lang] || config.BRAND[config.DEFAULT_LANG],
    sitePath: sitePath != null ? sitePath : (route ? route(lang) : path),
    alternates, alternatePaths,
    abs: target => config.SITE_URL + '/' + target,
    url: {
      to,
      home: (l = lang) => to(routes.home(l)),
      strategy: (code, l = lang) => to(routes.strategy(l, code)),
      guide: (l = lang) => to(routes.guide(l)),
      terms: (l = lang) => to(routes.terms(l)),
      termsOriginal: () => to(routes.terms(config.DEFAULT_LANG)),
      asset: name => to(routes.asset(name)) + (site.assetVersion && site.assetVersion[name] ? '?v=' + site.assetVersion[name] : ''),
    },
    price: plan => money(config.PRICES[plan]),
    priceYearly: plan => money(config.PRICES_YEARLY[plan]),
    // Gumroad checkout link. Every link carries the launch code: checkout has no code field, and Gumroad discounts the first payment, monthly or yearly.
    buy: (plan, option, opts = {}) => {
      const ids = (config.GUMROAD_OPTIONS || {})[plan] || {};
      const id = option ? ids[option] : null;
      const code = config.LAUNCH_CODE ? '/' + encodeURIComponent(config.LAUNCH_CODE) : '';
      const query = [];
      if (id) query.push('option=' + encodeURIComponent(id));
      if (opts.yearly) query.push('recurrence=yearly');
      return config.GUMROAD[plan] + code + (query.length ? '?' + query.join('&') : '');
    },
    zhName: code => zhNames[code] || code,
    strategies, groups, markets,
    perf: code => data.PERF[code] || {},
    perfOf: code => performanceOf(config, code, data.PERF[code] || {}, data.MARKETS.fit[code]),
    summary: code => summaryOf(performanceOf(config, code, data.PERF[code] || {}, data.MARKETS.fit[code]), (data.PERF[code] || {}).period),
    fmtCagr, fmtDd, fmtYears,
    params: code => data.PARAMS[code] || [],
    coreParams: data.PARAMS._core || [],
    paramText: (kind, text) => (paramsText && paramsText[kind] && paramsText[kind][text]) || null,
    hasParamTranslation: !!paramsText,
    fit: code => data.MARKETS.fit[code],        // the market ids a strategy fits (undefined when it has no entry)
    // A market's name in this language (same fallbacks as the old pages).
    marketLabel: market => market[lang] || market.en || market.id,
    // The one-sentence summary: the written "lead" when there is one, else the first sentence of "how".
    lead: s => (s.lead && String(s.lead).trim()) || shortText(s.how, lang === 'en' ? 150 : lang === 'ko' ? 90 : 60),
    // Punctuation that differs between languages.
    colon: lang === 'zh-Hant' || lang === 'zh-Hans' || lang === 'ja' ? '：' : ': ',
  };
}

module.exports = { createRoutes, createPage, relativeUrl, fileOf };
