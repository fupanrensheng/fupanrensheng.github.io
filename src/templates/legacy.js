'use strict';
const { esc, json, inlineSource } = require('./html');
const { GENERATED, sitePage } = require('./layout');
const { strategyBar } = require('./strategy');

/*
 * Old addresses that must keep working:
 *   strategy.html?c=G1&lang=en   ->  en/s/g1.html      (strategyRedirect)
 *   guide-en.html                ->  en/guide.html     (guideRedirect)
 */

/*
 * Runs inline in <head> of strategy.html. Copied into the page as text: end every statement with ";",
 * no "//" comments inside, no references to anything outside the function.
 *
 * codes = every strategy code in lower case, urls = { language: 'en/s/{code}.html' }, def = the default language.
 * - A known code (upper or lower case) goes to that strategy's page: in the language of ?lang= when it is valid,
 *   otherwise to the default-language page, which then picks the visitor's language itself.
 * - ?lang=<default language> is kept in the address, so the default-language page knows the visitor asked for it.
 * - An unknown or missing code does nothing: the page shows its "not found" message.
 */
function forwardOldStrategyAddress(codes, urls, def) {
  var query = new URLSearchParams(location.search), code = String(query.get("c") || "").toLowerCase(), lang = query.get("lang"), root = document.documentElement, rest;
  if (codes.indexOf(code) < 0) return;
  if (!Object.prototype.hasOwnProperty.call(urls, lang)) lang = "";
  if (lang !== def) query.delete("lang");
  query.delete("c");
  rest = query.toString();
  root.style.visibility = "hidden";
  setTimeout(function () { root.style.visibility = ""; }, 3000);
  location.replace(urls[lang || def].replace("{code}", code) + (rest ? "?" + rest : "") + location.hash);
}

/*
 * strategy.html: forwards old strategy links; shows "not found" (default language + English) for anything else.
 * p = the page in the default language, pEn = the same page with the English texts.
 */
function strategyRedirect(p, pEn) {
  const codes = p.strategies.map(s => s.code.toLowerCase());
  const urls = {};
  for (const lang of p.config.LANGS) urls[lang.key] = p.url.strategy('{code}', lang.key);
  return sitePage(p, {
    title: p.t('brand'),
    bar: strategyBar(p),
    inlineScript: `(${inlineSource(forwardOldStrategyAddress)})(${json(codes)},${json(urls)},${json(p.config.DEFAULT_LANG)})`,
    content: `<main id="app">
<section class="band"><div class="wrap"><h1>${esc(p.t('sp_notfound'))}</h1><p lang="${esc(pEn.lang)}">${esc(pEn.t('sp_notfound'))}</p><p><a class="cta" href="${esc(p.url.home())}#library">${esc(p.t('sp_back'))}</a><a class="cta ghost" href="${esc(pEn.url.home())}#library" lang="${esc(pEn.lang)}">${esc(pEn.t('sp_back'))}</a></p></div></section>
</main>`,
  });
}

/*
 * guide-en.html and friends: forward at once to the manual's new address (script, meta refresh, and a visible link).
 * p = a page in the manual's language at the old address; title = the manual's title in that language.
 */
function guideRedirect(p, title) {
  const url = p.url.guide();
  return `<!DOCTYPE html>
${GENERATED}
<html lang="${esc(p.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<script>location.replace(${json(url)}+location.hash)</script>
<meta http-equiv="refresh" content="0; url=${esc(url)}">
<link rel="icon" href="data:,">
</head>
<body>
<p><a href="${esc(url)}">${esc(title)}</a></p>
</body>
</html>
`;
}

module.exports = { strategyRedirect, guideRedirect, forwardOldStrategyAddress };
