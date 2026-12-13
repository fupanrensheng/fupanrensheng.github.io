'use strict';
const { esc } = require('./html');
const { head } = require('./head');
const { htmlDocument, languageScript } = require('./layout');

/*
 * The document pages: the installation manual (guide, five languages) and the terms (zh-Hant only).
 * They keep their own simple look: a plain top line and one narrow column of text.
 * Their body text lives in src/content/; their CSS is the "html.doc" block at the end of assets/site.css.
 */

// The page title is the text of the content's <h1>.
function titleOf(content) {
  const m = content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  return m ? m[1].replace(/<[^>]+>/g, '').trim() : '';
}

// A link to the home page of the page's own language. For the default language the link says so explicitly,
// so that the visitor stays in the language of the document they are reading.
const ownHomeUrl = p => p.url.home() + (p.isDefaultLang ? '?lang=' + p.lang : '');

// The manual's language links (the current one is marked).
function guideLanguageLinks(p) {
  return p.config.LANGS.map(lang => {
    const url = p.url.guide(lang.key) + (lang.key === p.config.DEFAULT_LANG ? '?lang=' + lang.key : '');
    return `<a${lang.key === p.lang ? ' class="on"' : ''} href="${esc(url)}">${esc(lang.short)}</a>`;
  }).join('');
}

/*
 * A document page.
 *   content       the HTML inside <main> (starts with the <h1>)
 *   topLinks      the links on the right of the top line
 */
function docPage(p, { content, topLinks }) {
  return htmlDocument({
    lang: p.lang,
    htmlClass: 'doc',
    head: head(p, { title: titleOf(content), inlineScript: languageScript(p) }),
    body: `<div class="top"><div class="wrap"><header><a class="brand" href="${esc(ownHomeUrl(p))}"><i aria-hidden="true"></i>${esc(p.config.BRAND)}</a><span class="langs">${topLinks}</span></header></div></div>
<div class="wrap"><main>
${content.trim()}

</main></div>`,
  });
}

const guide = (p, content) => docPage(p, { content, topLinks: guideLanguageLinks(p) });

// The terms exist in the default language only; the link on the right goes to the visitor's own home page.
const terms = (p, content) => docPage(p, { content, topLinks: `<a href="${esc(p.url.home())}">回首頁 / Home</a>` });

module.exports = { guide, terms, titleOf };
