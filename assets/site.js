/*
 * 復盤人生 — the small amount of JavaScript the pages still need. Everything else is plain HTML:
 * without JavaScript every page still shows all of its content.
 *
 *   1. Language switcher and language links: remember the choice, open the same page in that language
 *   2. Phone menu: close it after a link is used
 *   3. Library filters (home page): category + instrument + sort order, counts, empty state, choice kept in the address;
 *      with an instrument picked, the rows show (and sort by) that instrument's numbers;
 *      the category control scrolls sideways when it does not fit, with a faded edge;
 *      phones: "copy link" button (home hero and strategy pages)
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
  var langSelect = doc.getElementById("lang"), keyed = false;
  function openLanguage() {
    var option = langSelect.options[langSelect.selectedIndex];
    var url = option && option.getAttribute("data-href"), query = new URLSearchParams(location.search), rest;
    if (!url || option.value === root.lang) return;
    query.delete("lang");
    if (!remember(option.value)) query.set("lang", option.value);   /* no storage: say it in the address instead */
    rest = query.toString();
    location.href = url + (rest ? "?" + rest : "") + location.hash;
  }
  if (langSelect) {
    langSelect.hidden = false;
    langSelect.addEventListener("keydown", function (event) {
      if (/^(Arrow|Home|End|Page)/.test(event.key)) keyed = true;
      if (event.key === "Enter") { keyed = false; openLanguage(); }
    });
    langSelect.addEventListener("change", function () { if (!keyed) openLanguage(); });
    langSelect.addEventListener("blur", function () { if (keyed) { keyed = false; openLanguage(); } });
    addEventListener("pageshow", function () { langSelect.value = root.lang; keyed = false; });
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

  /* ---- 3. Library filters and sorting ---- */
  var lib = doc.getElementById("lib"), filters = doc.getElementById("filters"), market = doc.getElementById("mkt"), sorter = doc.getElementById("sort");
  var countBox = doc.getElementById("libCount"), empty = doc.getElementById("libEmpty"), tools = doc.getElementById("libTools");
  var flat = doc.getElementById("libFlat"), flatRows = doc.getElementById("flatRows");
  /* every strategy row, in page order, with the list it belongs to (rows move into the flat list while sorted by a number) */
  var allRows = [], homes = [], cells = [];
  function pressedGroup() { var b = filters.querySelector('button[aria-pressed="true"]'); return b ? b.getAttribute("data-g") : "all"; }
  function sortMode() { return sorter && (sorter.value === "cagr" || sorter.value === "dd") ? sorter.value : "group"; }
  function pickedMarket() { return market ? market.value : "all"; }
  /* The number a row is sorted by: its best market's, or the picked instrument's (null = none published for it). */
  function sortKey(i, mode, mkt) {
    var c = cells[i], v;
    if (mkt !== "all") { v = c.pm && c.pm[mkt]; return v ? (mode === "cagr" ? v[2] : v[3]) : null; }
    v = parseFloat(allRows[i].getAttribute(mode === "cagr" ? "data-cagr" : "data-dd"));
    return isNaN(v) ? null : v;
  }
  /* group: rows back in their categories. cagr: annual return high to low. dd: max drawdown low to high. Rows without numbers go last. */
  function arrange() {
    var mode = sortMode(), mkt = pickedMarket(), i, order;
    if (!flat || !flatRows) return;
    if (mode === "group") {
      for (i = 0; i < allRows.length; i++) homes[i].appendChild(allRows[i]);
    } else {
      order = [];
      for (i = 0; i < allRows.length; i++) order.push(i);
      order.sort(function (x, y) {
        var kx = sortKey(x, mode, mkt), ky = sortKey(y, mode, mkt);
        if (kx === null || ky === null) return kx === ky ? x - y : (kx === null ? 1 : -1);
        return (mode === "cagr" ? ky - kx : kx - ky) || x - y;
      });
      for (i = 0; i < order.length; i++) flatRows.appendChild(allRows[order[i]]);
    }
    flat.hidden = mode === "group";
  }
  /* With an instrument picked, each row shows that instrument's numbers; "all" brings back each method's best market. */
  function showMarket() {
    var mkt = pickedMarket(), label = market && market.selectedIndex >= 0 ? market.options[market.selectedIndex].text : "", colon = lib.getAttribute("data-colon") || ": ", i, c, v;
    for (i = 0; i < cells.length; i++) {
      c = cells[i];
      if (!c.pm) continue;
      v = mkt === "all" ? c.best : c.pm[mkt];
      allRows[i].classList.toggle("nodata", !v);
      if (v) { c.cagr.textContent = v[0]; c.dd.textContent = v[1]; c.mk.textContent = mkt === "all" ? c.bestName : label; }
      else c.alt.textContent = label + colon;
    }
  }
  function applyFilters(updateAddress) {
    var group = pressedGroup(), mkt = market ? market.value : "all", mode = sortMode(), cats = lib.querySelectorAll(".cat:not(.flat)"), shown = 0;
    var perGroup = {}, total = 0, i, cat, row, fits, g, n, buttons, visibleInCat;
    for (i = 0; i < allRows.length; i++) {
      row = allRows[i]; g = row.getAttribute("data-g");
      fits = mkt === "all" || (" " + row.getAttribute("data-m") + " ").indexOf(" " + mkt + " ") >= 0;
      if (perGroup[g] == null) perGroup[g] = 0;
      if (fits) { perGroup[g]++; total++; }
      row.hidden = !(fits && (group === "all" || group === g));
      if (!row.hidden) shown++;
    }
    for (i = 0; i < cats.length; i++) {
      cat = cats[i]; g = cat.getAttribute("data-g");
      visibleInCat = cat.querySelectorAll(".rows>li:not([hidden])").length;
      cat.hidden = mode !== "group" || visibleInCat === 0;
      var headNum = cat.querySelector(".cat-head .num");
      if (headNum) headNum.textContent = perGroup[g] || 0;
    }
    /* the counts on the category buttons follow the instrument filter */
    buttons = filters.querySelectorAll("button[data-g]");
    for (i = 0; i < buttons.length; i++) {
      g = buttons[i].getAttribute("data-g"); n = buttons[i].querySelector(".num");
      if (n) n.textContent = g === "all" ? total : (perGroup[g] || 0);
    }
    if (flat) flat.hidden = mode === "group" || shown === 0;
    /* phones: while nothing is filtered or sorted, each category shows its first 3 strategies and a "show all" button */
    var narrow = window.matchMedia && matchMedia("(max-width: 700px)").matches, fold = narrow && group === "all" && mkt === "all" && mode === "group", more;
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
      if (mode === "group") q.delete("sort"); else q.set("sort", mode);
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
    var rowList = lib.querySelectorAll(".cat:not(.flat) .rows>li[data-m]"), r;
    for (r = 0; r < rowList.length; r++) {
      var li = rowList[r], pm = null, cagrCell = li.querySelector(".c-cagr b"), ddCell = li.querySelector(".c-dd b"), mkCell = li.querySelector(".c-cagr .mkn");
      try { pm = JSON.parse(li.getAttribute("data-pm") || "null"); } catch (e) { pm = null; }
      if (!cagrCell || !ddCell || !mkCell) pm = null;
      allRows.push(li); homes.push(li.parentNode);
      cells.push({ pm: pm, cagr: cagrCell, dd: ddCell, mk: mkCell, alt: li.querySelector(".c-none.alt .alt-mk"),
        best: pm ? [cagrCell.textContent, ddCell.textContent] : null, bestName: mkCell ? mkCell.textContent : "" });
    }
    if (tools) tools.hidden = false;                  /* the filters only work with JavaScript, so they appear only then */
    var start = new URLSearchParams(location.search);
    press(start.get("cat") || "all");
    if (market && start.get("mkt")) { market.value = start.get("mkt"); if (market.selectedIndex < 0) market.value = "all"; }
    if (sorter && start.get("sort")) { sorter.value = start.get("sort"); if (sorter.selectedIndex < 0) sorter.value = "group"; }
    filters.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-g]");
      if (!button) return;
      press(button.getAttribute("data-g"));
      button.focus();
      applyFilters(true);
    });
    if (market) market.addEventListener("change", function () { showMarket(); arrange(); applyFilters(true); });
    var sortLive = doc.getElementById("libSortLive");
    if (sorter) sorter.addEventListener("change", function () {
      arrange(); applyFilters(true);
      /* the count does not change when sorting, so say the new order */
      if (sortLive) { sortLive.textContent = ""; setTimeout(function () { sortLive.textContent = sorter.options[sorter.selectedIndex].text; }, 30); }
    });
    lib.addEventListener("click", function (event) {
      var more = event.target.closest(".more"), cat, first;
      if (!more) return;
      cat = more.closest(".cat"); cat.setAttribute("data-open", ""); applyFilters(false);
      first = cat.querySelectorAll(".rows>li")[3]; if (first) first.querySelector("a").focus();
    });
    var reset = doc.getElementById("libReset");
    if (reset) reset.addEventListener("click", function () { press("all"); if (market) market.value = "all"; showMarket(); arrange(); applyFilters(true); filters.querySelector("button").focus(); });
    addEventListener("pageshow", function () { showMarket(); arrange(); applyFilters(false); });
    showMarket();
    arrange();
    applyFilters(false);
    /* The category control stays one row; when it is wider than the page it scrolls and the cut-off side fades. */
    var fadeEdges = function () {
      var max = filters.scrollWidth - filters.clientWidth;
      filters.classList.toggle("fade-l", max > 1 && filters.scrollLeft > 1);
      filters.classList.toggle("fade-r", max > 1 && filters.scrollLeft < max - 1);
    };
    var reveal = function (button) {
      var box = filters.getBoundingClientRect(), b = button.getBoundingClientRect(), edge = 40;
      if (b.left < box.left + edge) filters.scrollLeft -= box.left + edge - b.left;
      else if (b.right > box.right - edge) filters.scrollLeft += b.right - box.right + edge;
    };
    filters.addEventListener("scroll", fadeEdges, { passive: true });
    addEventListener("resize", function () { requestAnimationFrame(fadeEdges); });
    filters.addEventListener("focusin", function (event) { if (event.target.closest("button")) reveal(event.target.closest("button")); });
    var pressedNow = filters.querySelector('button[aria-pressed="true"]');
    if (pressedNow && pressedNow.getAttribute("data-g") !== "all") reveal(pressedNow);
    fadeEdges();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fadeEdges);
    if (tools && "IntersectionObserver" in window) {
      var sentinel = doc.createElement("div");
      sentinel.setAttribute("aria-hidden", "true");
      tools.parentNode.insertBefore(sentinel, tools);
      new IntersectionObserver(function (entries) { var e = entries[0]; tools.classList.toggle("stuck", !e.isIntersecting && e.rootBounds && e.boundingClientRect.top < e.rootBounds.top); }, { rootMargin: "-65px 0px 0px 0px" }).observe(sentinel);
    }
    /* the "markets" entry card under the hero: go to the library and put the keyboard on the instrument filter */
    doc.addEventListener("click", function (event) {
      var link = event.target.closest && event.target.closest("a[data-focus]"), target;
      if (!link) return;
      target = doc.getElementById(link.getAttribute("data-focus"));
      if (target && !target.closest("[hidden]")) setTimeout(function () { target.focus({ preventScroll: true }); }, 450);
    });
  }

  /* ---- 3b. Phones: copy this page's address (the robots need MT5 on a Windows computer) ---- */
  function copyText(text, done) {
    function fallback() {
      var box = doc.createElement("textarea"), ok = false, before = doc.activeElement;
      box.value = text; box.setAttribute("readonly", ""); box.style.position = "fixed"; box.style.top = "-1000px"; box.style.fontSize = "16px";
      doc.body.appendChild(box); box.select();
      try { box.setSelectionRange(0, text.length); } catch (e) { /* not every browser allows it on a readonly box */ }
      try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      doc.body.removeChild(box);
      if (before && before.focus) before.focus({ preventScroll: true });
      done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    else fallback();
  }
  var copyButtons = doc.querySelectorAll(".pc-copy"), c;
  for (c = 0; c < copyButtons.length; c++) {
    copyButtons[c].hidden = false;
    copyButtons[c].addEventListener("click", function () {
      var button = this, status = button.parentNode.querySelector(".pc-status"), address = location.href.split("#")[0];
      copyText(address, function (ok) {
        var field = button.parentNode.querySelector(".pc-url");
        if (!status) return;
        status.textContent = "";
        status.classList.toggle("fail", !ok);
        /* in-app browsers (LINE, Facebook) often have no address bar: show the address so it can be selected by hand */
        if (!ok && !field) {
          field = doc.createElement("input");
          field.type = "text"; field.readOnly = true; field.className = "pc-url"; field.value = address;
          if (!status.id) status.id = "pcStatus" + Math.random().toString(36).slice(2, 8);
          field.setAttribute("aria-labelledby", status.id);
          field.addEventListener("focus", function () { field.select(); });
          status.parentNode.insertBefore(field, status.nextSibling);
        }
        if (field) field.hidden = ok;
        setTimeout(function () { status.textContent = button.getAttribute(ok ? "data-ok" : "data-fail"); }, 30);
      });
    });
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

  /* Scrollable table wrappers are focusable regions; when a table fits (or is shown as cards on phones) they are not. */
  function tableRegions() {
    var boxes = doc.querySelectorAll(".table-scroll"), i, box;
    for (i = 0; i < boxes.length; i++) {
      box = boxes[i];
      if (!box.hasAttribute("data-label")) box.setAttribute("data-label", box.getAttribute("aria-label") || "");
      if (box.scrollWidth > box.clientWidth + 1) { box.setAttribute("tabindex", "0"); box.setAttribute("role", "region"); }
      else { box.removeAttribute("tabindex"); box.removeAttribute("role"); }
    }
  }
  tableRegions();
  addEventListener("resize", function () { requestAnimationFrame(tableRegions); });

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
