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

module.exports = { esc, json, inlineSource, lines };
