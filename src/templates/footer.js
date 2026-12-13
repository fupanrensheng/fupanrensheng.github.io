'use strict';
const { esc } = require('./html');

// The footer of the main site: brand, the one-line notice and the link to the terms.
function footer(p) {
  return `<footer>
  <div class="wrap">
    <div class="brand"><i aria-hidden="true"></i>${esc(p.config.BRAND)}</div>
    <span>${esc(p.t('footer'))}</span> <a href="${esc(p.url.terms())}">${esc(p.t('footer_terms'))}</a>
  </div>
</footer>`;
}

module.exports = { footer };
