// 題目頁的作答：單選點了就看答案，複選選好再按「看答案」。答錯的題號存在瀏覽器裡，模擬考頁可以重練
(function () {
  var KEY = 'skillexam.wrong', get = function () { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  var put = function (id, bad) { var w = get().filter(function (x) { return x !== id; }); if (bad) w.push(id); try { localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) {} };
  var right = 0, wrong = 0, tally = document.querySelector('.tally');
  document.querySelectorAll('.sheet[data-answer]').forEach(function (s) {
    var a = s.dataset.answer, multi = a.length > 1, opts = [].slice.call(s.querySelectorAll('.opt')), show = s.querySelector('.show');
    function reveal() {
      var pick = opts.filter(function (o) { return o.classList.contains('picked'); }).map(function (o) { return o.dataset.k; }).join('');
      opts.forEach(function (o) { o.disabled = true; var ok = a.indexOf(o.dataset.k) >= 0; if (ok) o.classList.add('right'); else if (o.classList.contains('picked')) o.classList.add('miss'); });
      if (show) show.hidden = true;
      var v = s.querySelector('.verdict'); if (pick) v.textContent = (pick === a ? '答對了，' : '答錯了，') + v.textContent;
      s.querySelectorAll('.wait').forEach(function (e) { e.classList.remove('wait'); }); s.querySelector('.seal').classList.add('stamp');
      if (pick && s.dataset.id) { put(s.dataset.id, pick !== a); pick === a ? right++ : wrong++; if (tally) { tally.hidden = false; tally.textContent = '這一頁答對 ' + right + ' 題，答錯 ' + wrong + ' 題。' + (wrong ? '答錯的題目可以到「線上模擬考」頁重練。' : ''); } }
    }
    opts.forEach(function (b) { b.addEventListener('click', function () { b.classList.toggle('picked'); if (multi) b.setAttribute('aria-pressed', b.classList.contains('picked')); else reveal(); }); });
    if (show) show.addEventListener('click', reveal);
  });
  if (window.Unlock && Unlock.has()) Unlock.open().then(function (d) {
    document.querySelectorAll('[data-id]').forEach(function (e) { var l = e.querySelector('.lock'), q = d[e.dataset.id]; if (l && q) { var n = document.createElement('div'); n.className = 'opened'; n.innerHTML = Unlock.html(q); l.replaceWith(n); } });
  }).catch(function () {});
})();
