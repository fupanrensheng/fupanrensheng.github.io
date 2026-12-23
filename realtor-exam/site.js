document.querySelectorAll('.sheet[data-answer]').forEach(function (s) {
  var a = s.dataset.answer, opts = s.querySelectorAll('.opt');
  opts.forEach(function (b) { b.addEventListener('click', function () {
    opts.forEach(function (o) { o.disabled = true; if (a.indexOf(o.dataset.k) >= 0) o.classList.add('right'); });
    b.classList.add('picked');
    var v = s.querySelector('.verdict'); if (a.length < 4 && a.indexOf(b.dataset.k) >= 0) v.textContent = '答對了，' + v.textContent;
    s.querySelector('.reveal').classList.remove('wait');
    var m = s.querySelector('.seal'); m.classList.remove('wait'); m.classList.add('stamp');
  }); });
});
