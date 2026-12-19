'use strict';
const { esc } = require('./html');
const { sitePage } = require('./layout');

/*
 * The document pages: the installation manual (guide) and the terms, in every language.
 * Their body text lives in src/content/<name>.<lang>.html. The page adds an anchor to every <h2>
 * and builds a table of contents from them (a sticky column on wide screens, a fold-out box on phones).
 *
 * Placeholders in the content: {{url:home}} {{url:library}} {{url:pricing}} {{url:faq}} {{url:terms}}
 * {{url:terms-original}} {{url:guide}} {{email}}.
 */

// The page title is the text of the content's <h1>.
function titleOf(content) {
  const m = content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  return m ? m[1].replace(/<[^>]+>/g, '').trim() : '';
}

const plain = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// The first paragraph after the h1, as plain text (the meta description).
function descriptionOf(content) {
  const m = content.replace(/<h1[\s\S]*?<\/h1>/, '').match(/<p[^>]*>([\s\S]*?)<\/p>/);
  const text = m ? plain(m[1]) : '';
  return text.length > 155 ? text.slice(0, 152).replace(/\s+\S*$/, '') + '…' : text;
}

function fillPlaceholders(p, content, problems) {
  const home = p.url.home();
  const urls = {
    home, library: home + '#library', pricing: home + '#pricing', faq: home + '#faq',
    terms: p.url.terms(), 'terms-original': p.url.termsOriginal(), guide: p.url.guide(),
  };
  return content
    .replace(/\{\{url:([a-z-]+)\}\}/g, (all, key) => {
      if (urls[key] == null) { problems.add(`unknown placeholder ${all} in a content file`); return '#'; }
      return esc(urls[key]);
    })
    .replace(/\{\{email\}\}/g, `<a href="mailto:${esc(p.config.CONTACT_EMAIL)}">${esc(p.config.CONTACT_EMAIL)}</a>`);
}

// Give every <h2> an id (s1, s2, ...) and collect the table of contents.
function withAnchors(content) {
  const toc = [];
  const html = content.replace(/<h2>([\s\S]*?)<\/h2>/g, (all, inner) => {
    const id = 's' + (toc.length + 1);
    toc.push({ id, text: plain(inner) });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html, toc };
}

// The tab title: the document title, plus the brand when the title does not already name it.
function docTitle(p, title) {
  const brand = p.brand.latin || p.brand.mark;
  if (title.includes(brand) || title.includes(p.brand.mark)) return title;
  return title + (p.lang === 'en' || p.lang === 'ko' ? ' | ' : '｜') + brand;
}

function docPage(p, content, problems, options = {}) {
  const filled = fillPlaceholders(p, content.trim(), problems);
  const anchored = withAnchors(filled), toc = anchored.toc;
  let n = 0;
  const html = anchored.html.replace(/<table>([\s\S]*?)<\/table>/g, (all, inner) => `<div class="table-scroll" role="region" tabindex="0" aria-label="${esc(titleOf(content))} ${++n}"><table>${inner}</table></div>`);
  const items = toc.map(x => `<li><a href="#${x.id}">${esc(x.text)}</a></li>`).join('');
  const tocBlock = toc.length > 2 ? `<nav class="toc" aria-labelledby="toc-h"><p class="toc-h" id="toc-h">${esc(p.t('doc_toc'))}</p><ol>${items}</ol></nav>` : '<div></div>';
  const tocMobile = toc.length > 2 ? `<details class="toc-m"><summary>${esc(p.t('doc_toc'))}</summary><ol>${items}</ol></details>` : '';
  return sitePage(p, {
    title: docTitle(p, titleOf(content)),
    description: options.description || descriptionOf(content),
    ogTitle: titleOf(content),
    ogType: 'article',
    content: `<div class="wrap doc-layout">
${tocBlock}
<article class="doc">
${tocMobile}
${html}
<div class="doc-foot"><a class="cta" href="${esc(p.url.home())}#pricing">${esc(p.t('nav_pricing'))}</a><a class="cta ghost" href="${esc(p.url.home())}#library">${esc(p.t('nav_library'))}</a></div>
</article>
</div>`,
  });
}

const guide = (p, content, problems) => docPage(p, content, problems);
const terms = (p, content, problems) => docPage(p, content, problems, { description: p.t('terms_desc') });

module.exports = { guide, terms, titleOf };
