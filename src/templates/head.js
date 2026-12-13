'use strict';
const { esc } = require('./html');

/*
 * <head>, shared by every page.
 *   title          the page title
 *   description    the meta description (left out when not given)
 *   inlineScript   JavaScript that has to run before anything paints (the language redirect); left out when not given
 *   siteScript     true: load assets/site.js (language switcher, library filters, performance card)
 */
function head(p, { title, description, inlineScript, siteScript }) {
  const lines = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light">',
    `<title>${esc(title)}</title>`,
  ];
  if (description != null) lines.push(`<meta name="description" content="${esc(description)}">`);
  // Before the style sheets, so a redirect to another language starts as early as possible.
  if (inlineScript) lines.push(`<script>${inlineScript}</script>`);
  lines.push(
    // The site has no favicon yet. An empty icon stops browsers from asking for /favicon.ico (a 404 on every page).
    '<link rel="icon" href="data:,">',
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    `<link href="${esc(p.config.FONT_CSS_URL)}" rel="stylesheet">`,
    `<link rel="stylesheet" href="${esc(p.url.asset('site.css'))}">`,
  );
  if (siteScript) lines.push(`<script src="${esc(p.url.asset('site.js'))}" defer></script>`);
  return `<head>\n${lines.join('\n')}\n</head>`;
}

module.exports = { head };
