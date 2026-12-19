'use strict';
const { esc, icon, MARK } = require('./html');

/*
 * The top bar of every page: brand, navigation, language switcher, "plans" button, and a menu for phones.
 * The phone menu is a <details> element, so it opens without JavaScript too.
 */

// The brand lockup: the mark, the Chinese name, and the Latin name on pages in other languages.
const brandHtml = p => `${MARK}<b${p.lang === 'zh-Hant' || p.lang === 'zh-Hans' ? '' : ' lang="zh-Hant"'}>${esc(p.brand.mark)}</b>${p.brand.latin ? `<small lang="en">${esc(p.brand.latin)}</small>` : ''}`;

// The main navigation links (same on every page; they point to the home page sections of this language).
function navItems(p) {
  const home = p.url.home();
  const here = p.path === (p.langInfo.dir + 'index.html') ? '' : home;   // on the home page itself: plain anchors
  return [
    { href: here + '#library', text: p.t('nav_library') },
    { href: here + '#pricing', text: p.t('nav_pricing') },
    { href: here + '#start', text: p.t('nav_start') },
    { href: here + '#faq', text: p.t('nav_faq') },
    { href: p.url.guide(), text: p.t('nav_guide') },
  ];
}

// The language switcher (a select for desktop; assets/site.js opens the chosen language).
function languageSelect(p) {
  if (!p.alternates) return '';
  const options = p.config.LANGS.map(lang =>
    `<option value="${esc(lang.key)}" data-href="${esc(p.alternates[lang.key])}" lang="${esc(lang.key)}"${lang.key === p.lang ? ' selected' : ''}>${esc(lang.name)}</option>`);
  return `<select class="lang" id="lang" hidden aria-label="${esc(p.t('lang_label'))}">${options.join('')}</select>`;
}

// Plain links to the other languages (phone menu, footer). Each link says ?lang= so the choice is respected.
function languageLinks(p) {
  if (!p.alternates) return '';
  return p.config.LANGS.map(lang => {
    const current = lang.key === p.lang;
    const href = p.alternates[lang.key] + (lang.key === p.config.DEFAULT_LANG ? '?lang=' + lang.key : '');
    return `<a href="${esc(href)}" lang="${esc(lang.key)}" hreflang="${esc(lang.hreflang)}" data-lang="${esc(lang.key)}"${current ? ' aria-current="true"' : ''}>${esc(lang.name)}</a>`;
  }).join('');
}

function header(p) {
  const items = navItems(p);
  const pricing = items[1].href;
  const homeHref = p.path === (p.langInfo.dir + 'index.html') ? '#top' : p.url.home();
  return `<a class="skip" href="#main">${esc(p.t('skip'))}</a>
<header class="bar" id="top">
  <div class="wrap bar-in">
    <a class="brand" href="${esc(homeHref)}">${brandHtml(p)}</a>
    <nav class="nav" aria-label="${esc(p.t('nav_menu'))}">
      ${items.map(i => `<a href="${esc(i.href)}">${esc(i.text)}</a>`).join('\n      ')}
    </nav>
    <div class="bar-end">
      ${languageSelect(p)}
      <a class="cta sm" href="${esc(pricing)}">${esc(p.t('nav_pricing'))}</a>
      <details class="menu">
        <summary aria-label="${esc(p.t('nav_menu'))}">${icon('menu')}<span>${esc(p.t('nav_menu'))}</span></summary>
        <div class="menu-panel">
          <nav aria-label="${esc(p.t('nav_menu'))}">${items.map(i => `<a href="${esc(i.href)}">${esc(i.text)}</a>`).join('')}</nav>
          ${p.alternates ? `<div class="langs" aria-label="${esc(p.t('lang_label'))}" role="group">${languageLinks(p)}</div>` : ''}
        </div>
      </details>
    </div>
  </div>
</header>`;
}

module.exports = { header, brandHtml, languageLinks, navItems };
