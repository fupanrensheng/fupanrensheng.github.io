'use strict';
/*
 * Builds the whole website from src/ into static pages. No dependencies: plain Node.js.
 *
 *   node src/build.js            write the pages (only files whose content changed are touched)
 *   node src/build.js --check    write nothing; exit with an error if the pages on disk are out of date
 *
 * Steps: load the data -> check it -> render every page in memory -> write.
 * If the data is inconsistent the build stops with a list of problems and writes nothing.
 */
const fs = require('fs');
const path = require('path');

const config = require('./config');
const { createRoutes, createPage, fileOf } = require('./templates/page');
const { GENERATED } = require('./templates/layout');
const { home } = require('./templates/home');
const { strategy } = require('./templates/strategy');
const { guide, terms, titleOf } = require('./templates/doc');
const { notFoundPage } = require('./templates/notfound');
const crypto = require('crypto');
const { strategyRedirect, guideRedirect } = require('./templates/legacy');

const ROOT = path.resolve(__dirname, '..');
const DATA_FILES = ['i18n.js', 'perf.js', 'params.js', 'markets.js', 'ui-site.js'];
const OPTIONAL_DATA = ['params-i18n.js'];               // translations of the settings tables (may be missing)
const ASSETS = ['site.css', 'site.js'];                              // hand-written, referenced by the pages
const oldGuidePath = lang => `guide-${lang}.html`;                   // where the translated manuals used to live

const readText = file => fs.readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');

// ---------------------------------------------------------------- load

// The data files keep their browser format ("window.I18N = {...}"); run them against a stand-in for `window`.
function loadData() {
  const window = {};
  for (const name of DATA_FILES) {
    const file = path.join(__dirname, 'data', name);
    try { new Function('window', fs.readFileSync(file, 'utf8'))(window); }
    catch (e) { throw new Error(`cannot load src/data/${name}: ${e.message}`); }
  }
  for (const name of OPTIONAL_DATA) {
    const file = path.join(__dirname, 'data', name);
    if (!fs.existsSync(file)) continue;
    try { new Function('window', fs.readFileSync(file, 'utf8'))(window); }
    catch (e) { throw new Error(`cannot load src/data/${name}: ${e.message}`); }
  }
  // The interface texts of the new design (ui-site.js) replace / extend the ones in i18n.js.
  for (const lang of Object.keys(window.UI_SITE || {})) {
    if (window.I18N && window.I18N[lang]) Object.assign(window.I18N[lang].ui, window.UI_SITE[lang]);
  }
  return {
    I18N: window.I18N || {},
    PERF: window.PERF || {},
    PERF_TEXT: window.PERF_TEXT || {},
    PARAMS: window.PARAMS || {},
    PARAMS_I18N: window.PARAMS_I18N || {},
    MARKETS: window.MARKETS || {},
  };
}

// The body text of the manual / terms pages.
function loadContent(name, lang, problems) {
  const file = path.join(__dirname, 'content', `${name}.${lang}.html`);
  if (!fs.existsSync(file)) { problems.add(`src/content/${name}.${lang}.html is missing`); return ''; }
  const content = readText(file);
  if (!titleOf(content)) problems.add(`src/content/${name}.${lang}.html has no <h1> (the page title is taken from it)`);
  return content;
}

// ---------------------------------------------------------------- check

const isText = value => typeof value === 'string' && value.trim() !== '';

function checkConfig(problems) {
  const keys = config.LANGS.map(l => l.key), dirs = config.LANGS.map(l => l.dir);
  if (new Set(keys).size !== keys.length) problems.add('config: a language key is listed twice in LANGS');
  if (new Set(dirs).size !== dirs.length) problems.add('config: two languages share the same directory in LANGS');
  for (const lang of config.LANGS) {
    if (lang.key === config.DEFAULT_LANG ? lang.dir !== '' : !/^[a-z0-9-]+\/$/.test(lang.dir)) {
      problems.add(`config: language "${lang.key}" needs ${lang.key === config.DEFAULT_LANG ? 'an empty dir (it is the default language)' : 'a dir like "en/"'}`);
    }
  }
  if (!keys.includes(config.DEFAULT_LANG)) problems.add(`config: DEFAULT_LANG "${config.DEFAULT_LANG}" is not in LANGS`);
  if (!keys.includes(config.FALLBACK_LANG)) problems.add(`config: FALLBACK_LANG "${config.FALLBACK_LANG}" is not in LANGS`);
  if (new Set(config.GROUPS).size !== config.GROUPS.length) problems.add('config: a category is listed twice in GROUPS');
}

// Problems stop the build; warnings are only printed.
function checkData(data, problems, warnings) {
  const { I18N, PERF, PERF_TEXT, PARAMS, MARKETS } = data;
  const langs = config.LANGS.map(l => l.key);

  for (const lang of langs) {
    const pack = I18N[lang];
    if (!pack || typeof pack.ui !== 'object' || !Array.isArray(pack.strategies)) problems.add(`language "${lang}" is missing in src/data/i18n.js (it needs "ui" and "strategies")`);
  }
  for (const lang of Object.keys(I18N)) if (!langs.includes(lang)) warnings.add(`src/data/i18n.js has language "${lang}", which is not in config LANGS (no pages are built for it)`);
  const base = I18N[config.DEFAULT_LANG];
  if (!base || !Array.isArray(base.strategies)) return;

  // Strategies of the default language: complete, known category, unique code.
  const seen = new Set();
  for (const s of base.strategies) {
    const code = s && s.code;
    if (!isText(code) || !/^[A-Za-z0-9]+$/.test(code)) { problems.add(`a strategy has a missing or unusable code: ${JSON.stringify(code)} (letters and digits only)`); continue; }
    if (seen.has(code.toLowerCase())) problems.add(`strategy code "${code}" is used twice (codes are compared without upper/lower case)`);
    seen.add(code.toLowerCase());
  }
  const codes = base.strategies.map(s => s && s.code).filter(isText);

  // Every language has the same strategies, each complete and in a known category.
  for (const lang of langs) {
    const list = (I18N[lang] && I18N[lang].strategies) || [];
    for (const code of codes) if (!list.some(s => s.code === code)) problems.add(`strategy "${code}" is missing in language "${lang}" (src/data/i18n.js)`);
    for (const s of list) {
      if (!codes.includes(s.code)) { problems.add(`language "${lang}" has strategy "${s.code}", which the default language "${config.DEFAULT_LANG}" does not have`); continue; }
      for (const field of ['group', 'file', 'name', 'tf', 'how']) if (!isText(s[field])) problems.add(`strategy "${s.code}" has no "${field}" in language "${lang}"`);
      if (isText(s.group) && !config.GROUPS.includes(s.group)) problems.add(`strategy "${s.code}" (${lang}) is in the unknown category "${s.group}" (known: ${config.GROUPS.join(', ')})`);
      const ref = base.strategies.find(x => x.code === s.code);
      if (ref && ref.group !== s.group) problems.add(`strategy "${s.code}" is in category "${s.group}" in language "${lang}" but in "${ref.group}" in "${config.DEFAULT_LANG}"`);
    }
    if (list.length === codes.length && list.some((s, i) => s.code !== codes[i])) warnings.add(`the strategies of language "${lang}" are in a different order than in "${config.DEFAULT_LANG}"`);
  }

  // Markets.
  const markets = Array.isArray(MARKETS.markets) ? MARKETS.markets : null;
  if (!markets || !MARKETS.fit || typeof MARKETS.fit !== 'object') { problems.add('src/data/markets.js needs "markets" (a list) and "fit" (strategy code -> market ids)'); return; }
  const marketIds = markets.map(m => m.id);
  if (new Set(marketIds).size !== marketIds.length || !marketIds.every(isText)) problems.add('src/data/markets.js: every market needs its own "id"');

  for (const code of codes) {
    // A strategy without params / markets.
    if (!Array.isArray(PARAMS[code])) problems.add(`strategy "${code}" has no parameters in src/data/params.js`);
    const fit = MARKETS.fit[code];
    if (!Array.isArray(fit)) problems.add(`strategy "${code}" has no markets in src/data/markets.js ("fit")`);
    else for (const id of fit) if (!marketIds.includes(id)) problems.add(`strategy "${code}" fits the unknown market "${id}" (src/data/markets.js "fit")`);

    // Backtest rows may also use the test instruments named in PERF_TEXT[language].mk (QQQ, AAPL …).
    const rows = PERF[code] && Array.isArray(PERF[code].rows) ? PERF[code].rows : [];
    for (const row of rows) {
      if (marketIds.includes(row.m)) continue;
      for (const lang of langs) {
        const named = PERF_TEXT[lang] && PERF_TEXT[lang].mk && PERF_TEXT[lang].mk[row.m];
        if (!named) problems.add(`the backtest of "${code}" uses the unknown market "${row.m}": it is not in src/data/markets.js and has no name in PERF_TEXT["${lang}"].mk (src/data/perf.js)`);
      }
    }
  }

  // Entries for strategies that do not exist are harmless, but probably a typo.
  const orphans = (name, object) => Object.keys(object || {}).filter(code => code !== '_core' && !codes.includes(code))
    .forEach(code => warnings.add(`${name} has an entry for "${code}", which is not a strategy`));
  orphans('src/data/perf.js', PERF); orphans('src/data/params.js', PARAMS); orphans('src/data/markets.js "fit"', MARKETS.fit);
}

// ---------------------------------------------------------------- render

// Returns a Map: output file (relative to the site root) -> content.
function renderSite(data, problems) {
  // Languages that have their own translation of the terms (src/content/terms.<lang>.html); the others link to the original.
  const termsLangs = new Set(config.LANGS.map(l => l.key).filter(lang => fs.existsSync(path.join(__dirname, 'content', `terms.${lang}.html`))));
  const baseRoutes = createRoutes(config);
  const routes = Object.assign({}, baseRoutes, { terms: lang => (termsLangs.has(lang) ? baseRoutes.terms(lang) : baseRoutes.terms(config.DEFAULT_LANG)) });
  const site = { config, data, routes, assetVersion: assetVersions(), problem: message => problems.add(message) };
  const pages = new Map();
  const add = (file, content) => {
    if (pages.has(file)) problems.add(`two pages want to be written to ${file}`);
    pages.set(file, content);
  };
  // A page that exists in every language: `route` gives its site path for a language.
  const localized = (lang, route) => createPage(site, { path: fileOf(route(lang)), lang, route });
  const sitemap = [];

  const guideTitles = {};
  for (const { key: lang } of config.LANGS) {
    const homePage = localized(lang, l => routes.home(l));
    add(homePage.path, home(homePage, data.I18N[lang]));
    sitemap.push({ route: l => routes.home(l), priority: '1.0' });

    for (const s of homePage.strategies) {
      const page = localized(lang, l => routes.strategy(l, s.code));
      add(page.path, strategy(page, s));
    }

    const guidePage = localized(lang, l => routes.guide(l));
    const content = loadContent('guide', lang, problems);
    guideTitles[lang] = titleOf(content);
    add(guidePage.path, guide(guidePage, content, problems));

    if (termsLangs.has(lang)) {
      const termsPage = createPage(site, { path: routes.terms(lang), lang, route: termsLangs.size === config.LANGS.length ? l => routes.terms(l) : undefined });
      add(termsPage.path, terms(termsPage, loadContent('terms', lang, problems), problems));
    }
  }
  if (!termsLangs.has(config.DEFAULT_LANG)) problems.add(`src/content/terms.${config.DEFAULT_LANG}.html is missing`);

  // One-language pages and old addresses, all at the site root.
  const def = config.DEFAULT_LANG;
  const single = (file, lang) => createPage(site, { path: file, lang });
  add('strategy.html', strategyRedirect(single('strategy.html', def), single('strategy.html', config.FALLBACK_LANG)));
  for (const { key: lang } of config.LANGS) {
    if (lang !== def) add(oldGuidePath(lang), guideRedirect(single(oldGuidePath(lang), lang), guideTitles[lang]));
  }
  add('404.html', notFoundPage(single('404.html', def), single('404.html', config.FALLBACK_LANG)));

  // sitemap.xml and robots.txt
  const urls = [];
  const codes = data.I18N[def].strategies.map(s => s.code);
  const groupsOfPages = [l => routes.home(l), l => routes.guide(l)].concat(codes.map(code => l => routes.strategy(l, code)));
  if (termsLangs.size === config.LANGS.length) groupsOfPages.push(l => routes.terms(l));
  for (const route of groupsOfPages) {
    for (const { key: lang } of config.LANGS) {
      const alts = config.LANGS.map(x => `    <xhtml:link rel="alternate" hreflang="${x.hreflang}" href="${config.SITE_URL}/${route(x.key)}"/>`).join('\n');
      urls.push(`  <url>\n    <loc>${config.SITE_URL}/${route(lang)}</loc>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${config.SITE_URL}/${route(def)}"/>\n  </url>`);
    }
  }
  if (termsLangs.size !== config.LANGS.length) urls.push(`  <url>\n    <loc>${config.SITE_URL}/${routes.terms(def)}</loc>\n  </url>`);
  add('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
  add('robots.txt', `User-agent: *\nAllow: /\nDisallow: /src/\n\nSitemap: ${config.SITE_URL}/sitemap.xml\nSitemap: ${config.SITE_URL}/realtor-exam/sitemap.xml\n`);
  void sitemap;
  return pages;
}

// A short fingerprint of each asset, added to its address (site.css?v=…) so browsers fetch a changed file at once.
function assetVersions() {
  const out = {};
  for (const name of ASSETS) {
    const file = path.join(ROOT, 'assets', name);
    if (fs.existsSync(file)) out[name] = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
  }
  return out;
}

// ---------------------------------------------------------------- write

// Generated files that are on disk but no longer part of the site (for example the page of a removed strategy).
function findStale(pages) {
  const stale = [];
  const isGenerated = file => {
    const fd = fs.openSync(file, 'r'), buffer = Buffer.alloc(300);
    const length = fs.readSync(fd, buffer, 0, 300, 0); fs.closeSync(fd);
    return buffer.toString('utf8', 0, length).includes(GENERATED);
  };
  const scan = (dir, recursive) => {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) return;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      const rel = dir + entry.name;
      if (entry.isDirectory()) { if (recursive) scan(rel + '/', true); }
      else if (entry.name.endsWith('.html') && !pages.has(rel) && isGenerated(path.join(ROOT, rel))) stale.push(rel);
    }
  };
  scan('', false);                                                   // the site root itself
  scan('s/', true);
  for (const lang of config.LANGS) if (lang.dir) scan(lang.dir, true);
  return stale.sort();
}

function removeEmptyDirs(files) {
  for (const file of files) {
    let dir = path.dirname(path.join(ROOT, file));
    while (dir.startsWith(ROOT + path.sep) && fs.readdirSync(dir).length === 0) { fs.rmdirSync(dir); dir = path.dirname(dir); }
  }
}

function writeSite(pages, checkOnly) {
  const changed = [];
  for (const [file, content] of pages) {
    const abs = path.join(ROOT, file), bytes = Buffer.from(content, 'utf8');
    if (fs.existsSync(abs) && fs.readFileSync(abs).equals(bytes)) continue;
    changed.push(file);
    if (checkOnly) continue;
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, bytes);
  }
  const stale = findStale(pages);
  if (!checkOnly) {
    for (const file of stale) fs.unlinkSync(path.join(ROOT, file));
    removeEmptyDirs(stale);
  }
  return { changed, stale };
}

// ---------------------------------------------------------------- main

function fail(title, lines) {
  console.error(`\nBUILD FAILED: ${title}`);
  for (const line of lines) console.error('  - ' + line);
  console.error('\nNothing was written. Fix the problems above and run the build again.\n');
  process.exit(1);
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const problems = new Set(), warnings = new Set();

  let data;
  try { data = loadData(); } catch (e) { fail('the data could not be loaded', [e.message]); }
  checkConfig(problems);
  for (const name of ASSETS) if (!fs.existsSync(path.join(ROOT, 'assets', name))) problems.add(`assets/${name} is missing (the pages load it)`);
  if (!problems.size) checkData(data, problems, warnings);
  if (problems.size) fail('the data is inconsistent', problems);

  const pages = renderSite(data, problems);
  if (problems.size) fail('the data is inconsistent', problems);

  const { changed, stale } = writeSite(pages, checkOnly);
  const strategies = data.I18N[config.DEFAULT_LANG].strategies.length, langs = config.LANGS.length;
  console.log(`復盤人生 website: ${pages.size} files = ${langs} languages x (home + ${strategies} strategies + manual) + terms + old addresses + 404 + sitemap + robots`);
  for (const warning of warnings) console.log('  warning: ' + warning);
  if (checkOnly) {
    if (changed.length || stale.length) {
      console.error(`OUT OF DATE: ${changed.length} page(s) differ from src/, ${stale.length} page(s) should be removed. Run the build without --check.`);
      for (const file of changed.concat(stale).slice(0, 20)) console.error('  - ' + file);
      process.exit(1);
    }
    console.log('  up to date: the pages on disk match src/');
    return;
  }
  console.log(`  written: ${changed.length}   unchanged: ${pages.size - changed.length}   removed: ${stale.length}`);
  for (const file of stale) console.log('  removed ' + file);
}

main();
