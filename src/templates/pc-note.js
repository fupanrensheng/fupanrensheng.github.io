'use strict';
const { esc, icon } = require('./html');

/*
 * The phone notice (home hero and strategy pages): the robots only run in MT5 on a Windows computer,
 * so phones get one sentence and a "copy link" button. assets/site.css shows it on phones only;
 * the button stays hidden without JavaScript (assets/site.js shows it and does the copying), the sentence stays.
 */
function pcNote(p) {
  return `<div class="pc-note" role="note">${icon('monitor')}<div><p>${esc(p.t('pc_note'))}</p><button type="button" class="cta ghost sm pc-copy" hidden data-ok="${esc(p.t('pc_copied'))}" data-fail="${esc(p.t('pc_copy_fail'))}">${esc(p.t('pc_copy'))}</button><span class="pc-status" aria-live="polite"></span></div></div>`;
}

module.exports = { pcNote };
