'use strict';
const { esc } = require('./html');
const { sitePage } = require('./layout');

/*
 * 404.html: GitHub Pages shows it for every address that does not exist, at any folder depth.
 * A <base> element makes its relative links start from the site root wherever it is shown.
 * Text in the default language and in English.
 */
function notFoundPage(p, pEn) {
  const html = sitePage(p, {
    title: p.t('nf_title') + '｜' + p.brand.mark,
    noindex: true,
    content: `<section class="nf"><div class="wrap">
  <h1>${esc(p.t('nf_title'))}</h1>
  <p>${esc(p.t('nf_desc'))}</p>
  <p lang="${esc(pEn.lang)}">${esc(pEn.t('nf_title'))}. ${esc(pEn.t('nf_desc'))}</p>
  <div class="btns"><a class="cta" href="./">${esc(p.t('nf_home'))}</a><a class="cta ghost" href="${esc(pEn.url.home())}" lang="${esc(pEn.lang)}">${esc(pEn.t('nf_home'))}</a></div>
</div></section>`,
  });
  return html.replace('<head>\n', `<head>\n<base href="${esc(p.config.SITE_URL)}/">\n`);
}

module.exports = { notFoundPage };
