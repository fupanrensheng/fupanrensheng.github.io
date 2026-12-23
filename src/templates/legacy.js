'use strict';
const { esc, json, inlineSource } = require('./html');
const { GENERATED, sitePage } = require('./layout');
const { notFound } = require('./strategy');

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
 * - An unknown code marks the page (class "unknown" on <html>, which shows the "not found" message) and asks search
 *   engines not to index it. Without a code the page simply lists every strategy.
 * Without JavaScript (and for link-preview bots) the page is a plain list of all strategies with links.
 */
function forwardOldStrategyAddress(codes, urls, def) {
  var query = new URLSearchParams(location.search), code = String(query.get("c") || "").trim().toLowerCase(), lang = query.get("lang"), root = document.documentElement, rest;
  var meta;
  if (codes.indexOf(code) < 0) {
    if (code) {
      root.className += " unknown";
      meta = document.createElement("meta"); meta.name = "robots"; meta.content = "noindex";
      document.head.appendChild(meta);
    }
    return;
  }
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
  const list = p.strategies.map(st => `<li><a href="${esc(p.url.strategy(st.code))}"><span class="code">${esc(st.code)}</span><span class="txt"><span class="nm">${esc(st.name)}</span></span><span class="tf">${esc(st.tf)}</span><span class="go" aria-hidden="true"></span></a></li>`);
  return sitePage(p, {
    title: p.t('nav_library') + '｜' + p.brand.mark,
    description: p.t('meta_desc'),
    inlineScript: `(${inlineSource(forwardOldStrategyAddress)})(${json(codes)},${json(urls)},${json(p.config.DEFAULT_LANG)})`,
    content: `<div class="nf-only">${notFound(p, pEn)}</div>
<section class="band"><div class="wrap">
  <h1>${esc(p.t('nav_library'))}</h1>
  <p class="lead">${esc(p.t('strategies_moved'))} <span lang="${esc(pEn.lang)}">${esc(pEn.t('strategies_moved'))}</span></p>
  <div class="tbl"><ul class="rows simple">${list.join('')}</ul></div>
</div></section>`,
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
<meta name="robots" content="noindex">
</head>
<body>
<p><a href="${esc(url)}">${esc(title)}</a></p>
</body>
</html>
`;
}

module.exports = { strategyRedirect, guideRedirect, forwardOldStrategyAddress };
