/*
 * 復盤人生 — the small amount of JavaScript the pages still need. Everything else is plain HTML:
 * without JavaScript every page still shows all of its content.
 *
 *   1. Language switcher and language links: remember the choice, open the same page in that language
 *   2. Phone menu: close it after a link is used
 *   3. Library filters (home page): category + instrument, counts, empty state, choice kept in the address
 *   4. Strategy pages: performance-card numbers fit their cells; phone buy bar hides while the hero buttons are visible
 *   5. Document pages: highlight the current section in the table of contents
 *
 * Loaded with "defer". The language choice on a first visit is a separate tiny script in <head> (src/templates/lang-script.js).
 */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  function remember(lang) { try { localStorage.setItem("lang", lang); return true; } catch (e) { return false; } }

  /* ---- 1. Language ---- */
  var langSelect = doc.getElementById("lang");
  if (langSelect) {
    langSelect.addEventListener("change", function () {
      var option = langSelect.options[langSelect.selectedIndex];
      var url = option.getAttribute("data-href"), query = new URLSearchParams(location.search), rest;
      if (!url) return;
      query.delete("lang");
      if (!remember(option.value)) query.set("lang", option.value);   /* no storage: say it in the address instead */
      rest = query.toString();
      location.href = url + (rest ? "?" + rest : "") + location.hash;
    });
    addEventListener("pageshow", function () { langSelect.value = root.lang; });
  }
  doc.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("a[data-lang]");
    if (link) remember(link.getAttribute("data-lang"));
  });

  /* ---- 2. Phone menu ---- */
  var menu = doc.querySelector(".menu");
  if (menu) {
    menu.addEventListener("click", function (event) { if (event.target.closest("a")) menu.open = false; });
    doc.addEventListener("keydown", function (event) { if (event.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });
    doc.addEventListener("click", function (event) { if (menu.open && !menu.contains(event.target)) menu.open = false; });
  }

  /* ---- 3. Library filters ---- */
  var lib = doc.getElementById("lib"), filters = doc.getElementById("filters"), market = doc.getElementById("mkt");
  var countBox = doc.getElementById("libCount"), empty = doc.getElementById("libEmpty"), tools = doc.getElementById("libTools");
  function pressedGroup() { var b = filters.querySelector('button[aria-pressed="true"]'); return b ? b.getAttribute("data-g") : "all"; }
  function applyFilters(updateAddress) {
    var group = pressedGroup(), mkt = market ? market.value : "all", cats = lib.querySelectorAll(".cat"), shown = 0;
    var perGroup = {}, total = 0, i, j, cat, rows, row, fits, visibleInCat, buttons, g, n;
    for (i = 0; i < cats.length; i++) {
      cat = cats[i]; rows = cat.querySelectorAll("li[data-m]"); visibleInCat = 0;
      g = cat.getAttribute("data-g");
      perGroup[g] = 0;
      for (j = 0; j < rows.length; j++) {
        row = rows[j];
        fits = mkt === "all" || (" " + row.getAttribute("data-m") + " ").indexOf(" " + mkt + " ") >= 0;
        if (fits) { perGroup[g]++; total++; }
        row.hidden = !(fits && (group === "all" || group === g));
        if (!row.hidden) visibleInCat++;
      }
      cat.hidden = visibleInCat === 0;
      shown += visibleInCat;
    }
    /* the counts on the category buttons follow the instrument filter */
    buttons = filters.querySelectorAll("button[data-g]");
    for (i = 0; i < buttons.length; i++) {
      g = buttons[i].getAttribute("data-g"); n = buttons[i].querySelector(".num");
      if (n) n.textContent = g === "all" ? total : (perGroup[g] || 0);
    }
    /* phones: while nothing is filtered, each category shows its first 3 strategies and a "show all" button */
    var narrow = window.matchMedia && matchMedia("(max-width: 700px)").matches, fold = narrow && group === "all" && mkt === "all", more;
    for (i = 0; i < cats.length; i++) {
      cat = cats[i]; more = cat.querySelector(".more");
      var canFold = fold && !cat.hasAttribute("data-open") && cat.querySelectorAll("li[data-m]").length > 3;
      cat.classList.toggle("folded", canFold);
      if (more) more.hidden = !canFold;
    }
    if (countBox) countBox.textContent = (countBox.getAttribute("data-tpl") || "{n}").replace("{n}", shown);
    if (empty) empty.hidden = shown > 0;
    if (updateAddress && history.replaceState) {
      var q = new URLSearchParams(location.search);
      if (group === "all") q.delete("cat"); else q.set("cat", group);
      if (mkt === "all") q.delete("mkt"); else q.set("mkt", mkt);
      var rest = q.toString();
      history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + "#library");
    }
  }
  function press(group) {
    var buttons = filters.querySelectorAll("button[data-g]"), i, found = false;
    for (i = 0; i < buttons.length; i++) if (buttons[i].getAttribute("data-g") === group) found = true;
    if (!found) group = "all";
    for (i = 0; i < buttons.length; i++) buttons[i].setAttribute("aria-pressed", buttons[i].getAttribute("data-g") === group ? "true" : "false");
  }
  if (lib && filters) {
    var start = new URLSearchParams(location.search);
    press(start.get("cat") || "all");
    if (market && start.get("mkt")) { market.value = start.get("mkt"); if (market.selectedIndex < 0) market.value = "all"; }
    filters.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-g]");
      if (!button) return;
      press(button.getAttribute("data-g"));
      button.focus();
      applyFilters(true);
    });
    if (market) market.addEventListener("change", function () { applyFilters(true); });
    lib.addEventListener("click", function (event) {
      var more = event.target.closest(".more"), cat, first;
      if (!more) return;
      cat = more.closest(".cat"); cat.setAttribute("data-open", ""); applyFilters(false);
      first = cat.querySelectorAll(".rows>li")[3]; if (first) first.querySelector("a").focus();
    });
    var reset = doc.getElementById("libReset");
    if (reset) reset.addEventListener("click", function () { press("all"); if (market) market.value = "all"; applyFilters(true); filters.querySelector("button").focus(); });
    addEventListener("pageshow", function () { applyFilters(false); });
    applyFilters(false);
    if (tools && "IntersectionObserver" in window) {
      var sentinel = doc.createElement("div");
      sentinel.setAttribute("aria-hidden", "true");
      tools.parentNode.insertBefore(sentinel, tools);
      new IntersectionObserver(function (entries) { tools.classList.toggle("stuck", !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0); }, { rootMargin: "-65px 0px 0px 0px" }).observe(sentinel);
    }
  }

  /* ---- 4. Strategy pages ---- */
  function fitKpis() {
    var boxes = doc.querySelectorAll(".kpis"), n, i, values, ratio, size;
    for (n = 0; n < boxes.length; n++) {
      values = boxes[n].querySelectorAll("b");
      ratio = 1;
      for (i = 0; i < values.length; i++) values[i].style.fontSize = "";
      for (i = 0; i < values.length; i++) {
        if (values[i].scrollWidth > values[i].clientWidth) ratio = Math.min(ratio, values[i].clientWidth / values[i].scrollWidth);
      }
      if (ratio < 1) {
        size = Math.max(13, Math.floor(28 * ratio * 0.97));
        for (i = 0; i < values.length; i++) values[i].style.fontSize = size + "px";
      }
    }
  }
  if (doc.querySelector(".kpis")) {
    var fitQueued = false;
    addEventListener("resize", function () {
      if (!fitQueued) { fitQueued = true; requestAnimationFrame(function () { fitQueued = false; fitKpis(); }); }
    });
    fitKpis();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fitKpis);
  }
  var buybar = doc.getElementById("buybar"), heroBuy = doc.getElementById("heroBuy");
  if (buybar && heroBuy && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) { buybar.classList.toggle("away", entries[0].isIntersecting); }).observe(heroBuy);
  }

  /* ---- 5. Table of contents ---- */
  var toc = doc.querySelector(".toc");
  if (toc && "IntersectionObserver" in window) {
    var links = toc.querySelectorAll("a"), byId = {}, k, heads = doc.querySelectorAll(".doc h2[id]");
    for (k = 0; k < links.length; k++) byId[links[k].getAttribute("href").slice(1)] = links[k];
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || !byId[entry.target.id]) return;
        for (var m = 0; m < links.length; m++) links[m].classList.remove("on");
        byId[entry.target.id].classList.add("on");
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    for (k = 0; k < heads.length; k++) observer.observe(heads[k]);
  }
})();
