/*
 * 復盤人生 — the small amount of JavaScript the pages still need. Everything else is plain HTML.
 *
 *   1. Language switcher (every page with the top bar)
 *   2. Library filters (home page)
 *   3. Performance card numbers (strategy pages)
 *
 * Loaded with "defer", so the page is already parsed when this runs. Without JavaScript every page still shows
 * all of its content; the switcher and the filters simply do nothing.
 * The language choice on a first visit is a separate tiny script in <head>: see src/templates/lang-script.js.
 */
(function () {
  "use strict";
  var doc = document;

  /* ---- 1. Language switcher: remember the choice, then open this same page in that language. ---- */
  var langSelect = doc.getElementById("lang");
  if (langSelect) {
    langSelect.addEventListener("change", function () {
      var option = langSelect.options[langSelect.selectedIndex];
      var lang = option.value, url = option.getAttribute("data-href");
      var query = new URLSearchParams(location.search), saved = false, rest;
      if (!url) return;
      try { localStorage.setItem("lang", lang); saved = true; } catch (e) {}
      query.delete("lang");
      if (!saved) query.set("lang", lang);            /* no storage available: say it in the address instead */
      rest = query.toString();
      location.replace(url + (rest ? "?" + rest : "") + location.hash);
    });
    /* When the browser restores the page (Back button, reload), show this page's own language again. */
    addEventListener("pageshow", function () { langSelect.value = doc.documentElement.lang; });
  }

  /* ---- 2. Library filters: show / hide the rows. A row matches by data-g (category) and data-m (markets). ---- */
  var lib = doc.getElementById("lib"), filters = doc.getElementById("filters"), marketSelect = doc.getElementById("mkt");
  function applyFilters() {
    var pressed = filters.querySelector('button[aria-pressed="true"]');
    var group = pressed ? pressed.getAttribute("data-g") : "all";
    var market = marketSelect ? marketSelect.value : "all";
    var rows = lib.children, i, row, inGroup, fitsMarket;
    for (i = 0; i < rows.length; i++) {
      row = rows[i];
      inGroup = group === "all" || row.getAttribute("data-g") === group;
      fitsMarket = market === "all" || (" " + row.getAttribute("data-m") + " ").indexOf(" " + market + " ") >= 0;
      row.hidden = !(inGroup && fitsMarket);
    }
  }
  if (lib && filters) {
    filters.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-g]"), buttons, i;
      if (!button) return;
      buttons = filters.querySelectorAll("button[data-g]");
      for (i = 0; i < buttons.length; i++) buttons[i].setAttribute("aria-pressed", buttons[i] === button ? "true" : "false");
      applyFilters();
    });
    if (marketSelect) marketSelect.addEventListener("change", applyFilters);
    addEventListener("pageshow", applyFilters);       /* the browser may have restored the market select */
    applyFilters();
  }

  /* ---- 3. Performance card: shrink the three big numbers together until each fits its cell (28px at most). ---- */
  function fitKpis() {
    var boxes = doc.querySelectorAll(".perf-card .kpis"), n, i, values, ratio, size;
    for (n = 0; n < boxes.length; n++) {
      values = boxes[n].querySelectorAll("b");
      ratio = 1;
      for (i = 0; i < values.length; i++) values[i].style.fontSize = "";
      for (i = 0; i < values.length; i++) {
        if (values[i].scrollWidth > values[i].clientWidth) ratio = Math.min(ratio, values[i].clientWidth / values[i].scrollWidth);
      }
      if (ratio < 1) {
        size = Math.max(12, Math.floor(28 * ratio * 0.97));
        for (i = 0; i < values.length; i++) values[i].style.fontSize = size + "px";
      }
    }
  }
  if (doc.querySelector(".perf-card")) {
    var fitQueued = false;
    addEventListener("resize", function () {
      if (!fitQueued) { fitQueued = true; requestAnimationFrame(function () { fitQueued = false; fitKpis(); }); }
    });
    fitKpis();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fitKpis);
  }
})();
