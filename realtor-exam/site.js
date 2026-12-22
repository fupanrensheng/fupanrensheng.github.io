document.querySelectorAll('.sheet[data-answer]').forEach(function (s) {
  var a = s.dataset.answer, opts = s.querySelectorAll('.opt');
  opts.forEach(function (b) { b.addEventListener('click', function () {
    opts.forEach(function (o) { o.disabled = true; if (o.dataset.k === a) o.classList.add('right'); });
    b.classList.add('picked');
    s.querySelector('.verdict').textContent = b.dataset.k === a ? '答對了，答案是 ' + a + '。' : '答案是 ' + a + '。';
    s.querySelector('.reveal').classList.remove('wait');
    var m = s.querySelector('.seal'); m.classList.remove('wait'); m.classList.add('stamp');
  }); });
});
