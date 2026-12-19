'use strict';
/*
 * Small helpers shared by every template.
 */

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// Escape a value for HTML text. Also safe inside a quoted attribute. EVERYTHING interpolated into a template goes through this.
const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ENTITIES[c]);

// "<" and the two Unicode line separators (U+2028, U+2029) must not appear as-is inside an inline <script>.
const UNSAFE_IN_SCRIPT = new RegExp('[<' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');

// A value as a JavaScript literal that is safe inside an inline <script>.
const json = value => JSON.stringify(value)
  .replace(UNSAFE_IN_SCRIPT, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

// The source of a function on one line (indentation and line breaks removed), for inline scripts.
// The function must end every statement with ";" and must not contain "//" comments.
const inlineSource = fn => fn.toString().replace(/\n\s*/g, '');

// Repeated items, one per line, indented by `indent` spaces. Only for readable output: use it where white space
// between the items is not rendered (list items, table rows, grid / flex children), never between inline elements.
const lines = (items, indent) => items.map(item => ' '.repeat(indent) + item).join('\n');

// Fill {name} placeholders of a text: fmt('每月 {price} 起', { price: 'US$49' }).
const fmt = (text, vars) => String(text).replace(/\{(\w+)\}/g, (all, key) => (vars && vars[key] != null ? vars[key] : all));

/*
 * A long strategy text as HTML. The texts use line breaks, "1. " numbered steps and "- " / "・" bullets:
 * consecutive numbered lines become an <ol>, consecutive bullet lines an <ul>, other lines a <p>.
 */
function richText(text) {
  const out = [];
  let list = null;
  const close = () => { if (list) { out.push(`<${list.tag}${list.start > 1 ? ` start="${list.start}"` : ''}>${list.items.join('')}</${list.tag}>`); list = null; } };
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line) { close(); continue; }
    const num = line.match(/^(\d+)[.、)]\s*(.*)$/);
    const bullet = !num && line.match(/^[-・•*]\s*(.*)$/);
    if (num) {
      if (!list || list.tag !== 'ol') { close(); list = { tag: 'ol', start: +num[1], items: [] }; }
      list.items.push(`<li>${esc(num[2])}</li>`);
    } else if (bullet) {
      if (!list || list.tag !== 'ul') { close(); list = { tag: 'ul', start: 1, items: [] }; }
      list.items.push(`<li>${esc(bullet[1])}</li>`);
    } else {
      close();
      out.push(`<p>${esc(line)}</p>`);
    }
  }
  close();
  return out.join('\n');
}

// A short plain-text summary of a long text: no list markers, first line, first sentence, at most `max` characters.
function shortText(text, max) {
  let first = String(text || '').split('\n').map(x => x.trim()).find(Boolean) || '';
  first = first.replace(/^(\d+[.、)]|[-・•*])\s*/, '');
  const m = first.match(/^[\s\S]*?(?:[。！？]|[.!?](?=\s|$))/);
  let out = (m && m[0].length > 12 ? m[0] : first).trim();
  if (out.length > max) {
    const cut = out.slice(0, max);
    const at = Math.max(cut.lastIndexOf('，'), cut.lastIndexOf('、'), cut.lastIndexOf(', '), cut.lastIndexOf('；'));
    out = (at > max * 0.5 ? cut.slice(0, at) : cut.replace(/\s+\S*$/, '')) + '…';
  }
  return out;
}

/*
 * Small inline icons (24x24 line drawings, stroke = currentColor). Decorative: hidden from screen readers.
 */
const ICONS = {
  check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.4"/>',
  alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L19 4M16 7l2.5 2.5M14 9l2 2"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 3.5V8h4.5"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20.5V16h-4.5"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.4-4.6"/>',
  monitor: '<rect x="3" y="4" width="18" height="12.5" rx="1.5"/><path d="M8.5 20.5h7M12 16.5v4"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="1.8"/><path d="M3 10h18M7 15h4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="1.8"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 15v-4M12 15V8M16 15v-6"/>',
  doc: '<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M14 3.5V8h4.5M9.5 12.5h6M9.5 16h6"/>',
};
const icon = (name, cls) => `<svg class="ico${cls ? ' ' + cls : ''}" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

// The brand mark: a navy tile with a champagne candle (the same drawing as assets/favicon.svg).
const MARK = '<svg class="mark" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect width="24" height="24" rx="5" fill="#0b3256"/><rect x="11" y="4.5" width="2" height="15" fill="#e2c897"/><rect x="7.5" y="8.5" width="9" height="7" rx="1" fill="#b48c50"/></svg>';

module.exports = { esc, json, inlineSource, lines, fmt, richText, shortText, icon, MARK };
