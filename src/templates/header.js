'use strict';
const { esc } = require('./html');

const idAttr = id => (id ? ` id="${esc(id)}"` : '');

// One navigation link. `keep` links stay visible on small screens.
function navLink({ href, text, keep, id }) {
  return `      <a href="${esc(href)}"${keep ? ' class="keep"' : ''}${idAttr(id)}>${esc(text)}</a>`;
}

// The language switcher. Each option knows the URL of this same page in its language; assets/site.js does the rest.
function languageSwitcher(p) {
  if (!p.alternates) return '';
  const options = p.config.LANGS.map(lang =>
    `        <option value="${esc(lang.key)}" data-href="${esc(p.alternates[lang.key])}"${lang.key === p.lang ? ' selected' : ''}>${esc(lang.name)}</option>`);
  return `      <select class="lang" id="lang" aria-label="Language">
${options.join('\n')}
      </select>`;
}

/*
 * The top bar of the main site: brand, navigation links, language switcher.
 *   brandHref   where the brand links to       brandId   optional id of the brand link
 *   nav         [{ href, text, keep, id }]
 */
function header(p, { brandHref, brandId, nav }) {
  const items = nav.map(navLink);
  const switcher = languageSwitcher(p);
  if (switcher) items.push(switcher);
  return `<div class="bar">
  <div class="wrap">
    <a class="brand" href="${esc(brandHref)}"${idAttr(brandId)}><i aria-hidden="true"></i>${esc(p.config.BRAND)}</a>
    <nav>
${items.join('\n')}
    </nav>
  </div>
</div>`;
}

module.exports = { header };
