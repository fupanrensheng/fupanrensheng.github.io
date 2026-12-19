'use strict';
const { esc } = require('./html');
const { brandHtml, languageLinks, navItems } = require('./header');

// The footer of every page: brand + notice, site links, contact and languages.
function footer(p) {
  const items = navItems(p);
  const email = p.config.CONTACT_EMAIL;
  return `<footer class="site">
  <div class="wrap">
    <div class="cols">
      <div class="about">
        <div class="brand">${brandHtml(p)}</div>
        <p>${esc(p.t('footer'))}</p>
      </div>
      <nav aria-labelledby="ft-site">
        <h2 id="ft-site">${esc(p.t('footer_site'))}</h2>
        <ul>${items.map(i => `<li><a href="${esc(i.href)}">${esc(i.text)}</a></li>`).join('')}<li><a href="${esc(p.url.terms())}">${esc(p.t('footer_terms'))}</a></li></ul>
      </nav>
      <div>
        <h2>${esc(p.t('footer_contact'))}</h2>
        <p><a href="mailto:${esc(email)}">${esc(email)}</a></p>
        ${p.alternates ? `<h2 class="mt">${esc(p.t('footer_lang'))}</h2><div class="langs">${languageLinks(p)}</div>` : ''}
      </div>
    </div>
    <p class="copy">© 2026 ${esc(p.brand.mark)}${p.brand.latin ? ' ' + esc(p.brand.latin) : ''}</p>
  </div>
</footer>`;
}

module.exports = { footer };
