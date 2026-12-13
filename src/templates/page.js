'use strict';
/*
 * The "page" object that every template receives as `p`:
 * the page's language, its texts and data, and URLs that are relative to this page.
 *
 *   p.lang                    'zh-Hant' | 'zh-Hans' | 'en' | 'ko' | 'ja'  (also the <html lang>)
 *   p.t('nav_library')        a text from src/data/i18n.js in this page's language (the build fails if it is missing)
 *   p.pt('risk_title')        a text from PERF_TEXT in src/data/perf.js
 *   p.url.home()              this language's home page, e.g. './' or '../'   (add '#pricing' yourself)
 *   p.url.strategy('G1')      a strategy page in this language
 *   p.url.guide()  p.url.terms()  p.url.asset('site.css')
 *   p.alternates              { language: URL of this same page in that language }, or null when the page has one language only
 *   p.strategies  p.groups  p.perf(code)  p.params(code)  p.coreParams  p.markets  p.fit(code)
 */

// Site paths, relative to the site root. A path that ends with "/" (or the empty path) is a directory and means its index.html.
function createRoutes(config) {
  const dirOf = lang => config.LANGS.find(l => l.key === lang).dir;
  return {
    home: lang => dirOf(lang),
    strategy: (lang, code) => dirOf(lang) + 's/' + code.toLowerCase() + '.html',
    guide: lang => dirOf(lang) + 'guide.html',
    terms: () => 'terms.html',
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
 * site: { config, routes, data: { I18N, PERF, PERF_TEXT, PARAMS, MARKETS }, problem(message) }
 * options: path (output file), lang, and for a page that exists in every language: route = language => site path of this page.
 */
function createPage(site, { path, lang, route }) {
  const { config, routes, data } = site;
  const pack = data.I18N[lang] || { ui: {}, strategies: [] };
  const perfText = (data.PERF_TEXT || {})[lang] || {};
  const to = sitePath => relativeUrl(path, sitePath);

  const t = key => {
    if (pack.ui[key] == null) { site.problem(`ui text "${key}" is used by a template but missing in language "${lang}" (src/data/i18n.js)`); return ''; }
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

  let alternates = null;
  if (route) {
    alternates = {};
    for (const l of config.LANGS) alternates[l.key] = to(route(l.key));
  }

  return {
    path, lang, config, t, pt,
    isDefaultLang: lang === config.DEFAULT_LANG,
    alternates,
    url: {
      to,
      home: (l = lang) => to(routes.home(l)),
      strategy: (code, l = lang) => to(routes.strategy(l, code)),
      guide: (l = lang) => to(routes.guide(l)),
      terms: () => to(routes.terms()),
      asset: name => to(routes.asset(name)),
    },
    price: plan => config.CURRENCY + config.PRICES[plan],
    strategies, groups, markets,
    perf: code => data.PERF[code] || {},
    params: code => data.PARAMS[code] || [],
    coreParams: data.PARAMS._core || [],
    fit: code => data.MARKETS.fit[code],        // the market ids a strategy fits (undefined when it has no entry)
    // A market's name in this language (same fallbacks as the old pages).
    marketLabel: market => market[lang] || market.en || market.id,
  };
}

module.exports = { createRoutes, createPage, relativeUrl, fileOf };
