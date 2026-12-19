'use strict';
const { json, inlineSource } = require('./html');

/*
 * The tiny inline script that runs in <head>, before anything paints, on every page that exists in several languages.
 *
 * Which language does the visitor want?
 *   1. ?lang= in the URL   2. the saved choice (localStorage.lang)   3. the browser languages   4. the time zone   5. the fallback
 *
 * - A page of the DEFAULT language sends the visitor to the same page in the wanted language (keeps #hash, drops ?lang=).
 *   Crawlers and link-preview bots are never sent away by steps 2-5, so they always get the page they asked for.
 * - Any page with an explicit ?lang=<another language> goes to that language's version of the same page
 *   (so old shared links such as /?lang=en land on en/).
 * - A page of another language does nothing else: an explicit URL wins over the saved choice.
 * - ?lang=<default language> on a default-language page means "stay here".
 * Nothing is saved here. Only the language switcher (assets/site.js) saves a choice.
 *
 * Arguments:  here = this page's language, def = the default language, fallback = the language when nothing matches,
 *             urls = { language: URL of this page in that language }, zones = { time zone: language }.
 *
 * This function is copied into the pages as text (see langScript below): end every statement with ";",
 * no "//" comments inside, no references to anything outside the function.
 */
function chooseLanguage(here, def, fallback, urls, zones) {
  var query = new URLSearchParams(location.search), want = query.get("lang"), root = document.documentElement, rest;
  function has(map, key) { return Object.prototype.hasOwnProperty.call(map, key); }
  function detect() {
    var list, i, x;
    try { x = localStorage.getItem("lang"); if (has(urls, x)) return x; } catch (e) {}
    list = navigator.languages || [navigator.language || ""];
    for (i = 0; i < list.length; i++) {
      x = String(list[i]).toLowerCase();
      if (/^zh-(tw|hk|mo|hant)/.test(x)) return "zh-Hant";
      if (x.indexOf("zh") === 0) return "zh-Hans";
      if (x.indexOf("ko") === 0) return "ko";
      if (x.indexOf("ja") === 0) return "ja";
      if (x.indexOf("en") === 0) return "en";
    }
    try { x = Intl.DateTimeFormat().resolvedOptions().timeZone; if (has(zones, x)) return zones[x]; } catch (e) {}
    return fallback;
  }
  if (!has(urls, want)) {
    if (here !== def || /bot|crawler|spider|crawling|google|inspectiontool|facebookexternalhit|slurp|bingpreview|whatsapp|telegrambot|line-poker|kakaotalk-scrap|yeti|daum|naver|baidu|yandex|duckduck|applebot|lighthouse|pagespeed|headless/i.test(navigator.userAgent)) return;
    if (document.referrer && document.referrer.indexOf(location.protocol + "//" + location.host + "/") === 0) return;
    want = detect();
  }
  if (want === here || !has(urls, want)) return;
  if (want !== def) query.delete("lang");
  rest = query.toString();
  root.style.visibility = "hidden";
  setTimeout(function () { root.style.visibility = ""; }, 3000);
  location.replace(urls[want] + (rest ? "?" + rest : "") + location.hash);
}

// The inline script for one page. `urls` maps every language to the URL of this page in that language.
function langScript(config, here, urls) {
  const zones = {};
  for (const lang of config.LANGS) for (const zone of lang.timeZones) zones[zone] = lang.key;
  const args = [here, config.DEFAULT_LANG, config.FALLBACK_LANG, urls, zones].map(json).join(',');
  return `(${inlineSource(chooseLanguage)})(${args})`;
}

module.exports = { langScript, chooseLanguage };
