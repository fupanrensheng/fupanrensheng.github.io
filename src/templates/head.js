'use strict';
const { esc, json } = require('./html');

/*
 * <head>, shared by every page.
 *   title          the page title
 *   description    the meta description (also used for the link preview)
 *   inlineScript   JavaScript that has to run before anything paints (the language redirect); left out when not given
 *   siteScript     true: load assets/site.js
 *   ogTitle        title for link previews (defaults to the page title)
 *   ogType         'website' (default) or 'article'
 *   jsonLd         structured data objects for search engines (array)
 *   noindex        true: ask search engines not to index this page (404, old addresses)
 */

// The font stylesheet for one language: Inter for Latin letters and numbers + the language's own Noto Sans.
function fontUrl(p) {
  const font = p.langInfo && p.langInfo.font;
  return p.config.FONT_BASE + (font ? `&family=${font}:wght@400;500;700` : '') + '&display=swap';
}

function head(p, { title, description, inlineScript, siteScript, ogTitle, ogType, jsonLd, noindex }) {
  const lines = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light">',
    '<meta name="theme-color" content="#0b3256">',
    `<title>${esc(title)}</title>`,
  ];
  if (description) lines.push(`<meta name="description" content="${esc(description)}">`);
  if (noindex) lines.push('<meta name="robots" content="noindex">');
  // Before the style sheets, so a redirect to another language starts as early as possible.
  if (inlineScript) lines.push(`<script>${inlineScript}</script>`);

  // Canonical address and the same page in the other languages.
  if (!noindex) {
    lines.push(`<link rel="canonical" href="${esc(p.abs(p.sitePath))}">`);
    if (p.alternatePaths) {
      for (const lang of p.config.LANGS) lines.push(`<link rel="alternate" hreflang="${esc(lang.hreflang)}" href="${esc(p.abs(p.alternatePaths[lang.key]))}">`);
      lines.push(`<link rel="alternate" hreflang="x-default" href="${esc(p.abs(p.alternatePaths[p.config.DEFAULT_LANG]))}">`);
    }
  }

  // Link previews (Facebook, LINE, Threads, KakaoTalk, X ...).
  const image = p.abs(`assets/og/home-${p.lang}.png`);
  lines.push(
    `<meta property="og:type" content="${esc(ogType || 'website')}">`,
    `<meta property="og:site_name" content="${esc(p.brand.latin ? p.brand.latin + ' ' + p.brand.mark : p.brand.mark)}">`,
    `<meta property="og:title" content="${esc(ogTitle || title)}">`,
  );
  if (description) lines.push(`<meta property="og:description" content="${esc(description)}">`);
  if (!noindex) lines.push(`<meta property="og:url" content="${esc(p.abs(p.sitePath))}">`);
  lines.push(
    `<meta property="og:locale" content="${esc(p.langInfo.og)}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
  );

  // Icons.
  lines.push(
    `<link rel="icon" href="${esc(p.url.to('favicon.ico'))}" sizes="48x48">`,
    `<link rel="icon" href="${esc(p.url.to('assets/icons/favicon.svg'))}" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="${esc(p.url.to('assets/icons/apple-touch-icon.png'))}">`,
  );

  // Fonts: the stylesheet is loaded without blocking the first paint; the page shows system fonts until it arrives.
  const fonts = fontUrl(p);
  lines.push(
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    `<link rel="stylesheet" href="${esc(fonts)}" media="print" onload="this.media='all'">`,
    `<noscript><link rel="stylesheet" href="${esc(fonts)}"></noscript>`,
    `<link rel="stylesheet" href="${esc(p.url.asset('site.css'))}">`,
  );
  if (siteScript) lines.push(`<script src="${esc(p.url.asset('site.js'))}" defer></script>`);
  for (const data of jsonLd || []) lines.push(`<script type="application/ld+json">${json(data)}</script>`);
  return `<head>\n${lines.join('\n')}\n</head>`;
}

module.exports = { head };
