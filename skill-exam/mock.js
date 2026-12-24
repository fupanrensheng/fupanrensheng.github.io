// 線上模擬考：全真 80 題、短測 20 題、單一主題、錯題重練。考卷免費寫；分數、答案和詳解要用解鎖碼打開（開考前就寫清楚）
// 計分照技能檢定學科：單選 1 分，複選 2 分且全對才給分，不倒扣
(function () {
  var root = document.getElementById('exam'), only = root.dataset.only, WK = 'skillexam.wrong', RK = 'skillexam.run.' + only, DK = 'skillexam.done.' + only, D, A = null, by = {}, st, tick;
  var C = '①②③④', q$ = function (s) { return root.querySelector(s); }, load = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, save = function (k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }, circ = function (a) { return a.split('').map(function (k) { return C[k - 1]; }).join(''); };
  var draw = function (l, n) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l.slice(0, n); };
  // 依各工作項目的題數比例分配，加起來剛好是 n
  function split(groups, n) { var tot = groups.reduce(function (a, g) { return a + g.length; }, 0), q = groups.map(function (g) { return g.length / tot * n; }), r = q.map(Math.floor), left = n - r.reduce(function (a, b) { return a + b; }, 0); q.map(function (x, i) { return [x - r[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, left).forEach(function (x) { r[x[1]]++; }); return [].concat.apply([], groups.map(function (g, i) { return draw(g, r[i]); })); }
  function pick(mode, topic) {
    var pro = D.qs.filter(function (q) { return q.e !== 'common'; }), com = D.qs.filter(function (q) { return q.e === 'common'; }), codes = ['90006', '90007', '90008', '90009'], sub = function (c) { return com.filter(function (q) { return q.i.indexOf(c) === 0; }); };
    var g = function (m) { return ['1', '2', '3'].map(function (n) { return pro.filter(function (q) { return q.i.replace(/^s/, '').indexOf(n + '-') === 0 && !!q.m === m; }); }); };
    if (mode === 'full') return draw([].concat.apply([], codes.map(function (c) { return draw(sub(c), 4); })).concat(split(g(false), 44)), 60).concat(split(g(true), 20));
    if (mode === 'short') return draw(codes.map(function (c) { return draw(sub(c), 1)[0]; }).concat(split(g(false), 11)), 15).concat(split(g(true), 5));
    if (mode === 'com') return draw([].concat.apply([], codes.map(function (c) { return draw(sub(c), 5); })), 20);
    if (mode === 'wrong') { var w = load(WK, []); return draw(D.qs.filter(function (q) { return w.indexOf(q.i) >= 0; }), 80); }
    return draw(D.qs.filter(function (q) { return q.t === topic; }), 20);
  }
  function home() {
    clearInterval(tick); var w = A ? load(WK, []).filter(function (i) { return by[i]; }) : [], run = load(RK, null), last = load(DK, null), ts = Object.keys(D.topics).filter(function (k) { return only !== 'common' || D.topics[k].e === 'common'; });
    q$('.stage').innerHTML = '<p class="rule">' + (A ? '<b>已解鎖。</b>交卷後直接看分數、答案和詳解。' : '<b>開始前先知道：</b>考題免費寫。交卷後要看分數、每題答案和詳解，需要解鎖碼，' + root.dataset.price + '，買一次可以考不限次數。') + '</p><div class="setup">' + (last && last.ids.every(function (i) { return by[i]; }) ? '<button data-m="last"><b>' + (A ? '看上次的成績' : '打開上次的考卷') + '</b>' + new Date(last.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 交卷，' + last.ids.length + ' 題</button>' : '') + (run ? '<button data-m="resume"><b>繼續上次的測驗</b>還沒交卷，做到第 ' + (run.at + 1) + ' 題</button>' : '') +
      (only !== 'common' ? '<button data-m="full"><b>全真模擬考</b>單選 60 題加複選 20 題，100 分鐘，滿分 100 分，60 分及格</button><button data-m="short"><b>20 題小考</b>單選 15 題加複選 5 題，25 分鐘</button>' : '<button data-m="com"><b>共同科目 20 題小考</b>四科各抽 5 題，25 分鐘</button>') +
      (w.length ? '<button data-m="wrong"><b>重練錯題</b>你在這個瀏覽器答錯過 ' + w.length + ' 題，答對就會從清單移除</button>' : '') +
      '<label>只練一個主題（抽 20 題）<select><option value="">選一個主題</option>' + ts.map(function (k) { return '<option value="' + k + '">' + esc(D.topics[k].n) + '</option>'; }).join('') + '</select></label></div>';
    q$('.setup').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.m === 'last') show(last); else if (b.dataset.m === 'resume') { st = run; st.end = st.left ? Date.now() + st.left : 0; start(); } else begin(b.dataset.m); };
    q$('select').onchange = function (e) { if (e.target.value) begin('topic', e.target.value); };
  }
  function begin(mode, topic) {
    var l = pick(mode, topic); if (!l.length) return; var min = { full: 100, short: 25, com: 25 }[mode] || 0;
    st = { mode: mode, ids: l.map(function (q) { return q.i; }), ans: {}, flag: {}, at: 0, end: min ? Date.now() + min * 60000 : 0 }; start();
  }
  function start() {
    q$('.stage').innerHTML = '<div class="bar2"><span class="pos"></span><b class="clock" role="timer"></b></div><div class="examgrid"><div><div class="paper"></div><div class="step"><button class="btn prev">上一題</button><button class="btn flag">標記</button><button class="btn main next">下一題</button></div></div><div class="pad"><span>作答總覽</span><ol></ol><button class="btn main hand">交卷</button></div></div>';
    q$('.pad ol').innerHTML = st.ids.map(function (_, i) { return '<li><button class="n" data-n="' + i + '" aria-label="第 ' + (i + 1) + ' 題">' + (i + 1) + '</button></li>'; }).join('');
    q$('.pad ol').onclick = function (e) { var b = e.target.closest('button'); if (b) { st.at = +b.dataset.n; paint(); } };
    q$('.prev').onclick = function () { if (st.at) { st.at--; paint(); } }; q$('.next').onclick = function () { if (st.at < st.ids.length - 1) { st.at++; paint(); } };
    q$('.flag').onclick = function () { st.flag[st.at] = !st.flag[st.at]; paint(); };
    q$('.hand').onclick = function () { var left = st.ids.filter(function (i) { return !st.ans[i]; }).length; if (!left || q$('.hand').dataset.sure) return finish(); q$('.hand').dataset.sure = 1; q$('.hand').textContent = '還有 ' + left + ' 題沒寫，確定交卷'; };
    clearInterval(tick); if (st.end) tick = setInterval(clock, 1000); clock(); paint(); root.scrollIntoView();
  }
  function clock() { var c = q$('.clock'); if (!st.end) { c.textContent = '不限時'; return; } var s = Math.max(0, Math.round((st.end - Date.now()) / 1000)); c.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (!s) finish(); else keep(); }
  function keep() { st.left = st.end ? Math.max(1000, st.end - Date.now()) : 0; save(RK, st); }
  function paint() {
    var q = by[st.ids[st.at]], m = !!q.m, a = st.ans[q.i] || '';
    q$('.pos').textContent = '第 ' + (st.at + 1) + ' 題，共 ' + st.ids.length + ' 題';
    q$('.paper').innerHTML = '<div class="sheet' + (m ? ' multi' : '') + '"><fieldset><legend><span class="kind">' + (m ? '複選' : '單選') + '</span>' + esc(q.s) + '</legend>' + q.o.map(function (o, i) { return '<button class="opt' + (a.indexOf(i + 1) >= 0 ? ' picked' : '') + '" type="button" aria-pressed="' + (a.indexOf(i + 1) >= 0) + '" data-k="' + (i + 1) + '"><i>' + (i + 1) + '</i><span>' + esc(o || '（圖片）') + '</span></button>'; }).join('') + '</fieldset></div>';
    q$('.paper').onclick = function (e) { var b = e.target.closest('.opt'); if (!b) return; var k = b.dataset.k, s = st.ans[q.i] || ''; s = m ? (s.indexOf(k) >= 0 ? s.replace(k, '') : (s + k).split('').sort().join('')) : k; if (s) st.ans[q.i] = s; else delete st.ans[q.i]; paint(); var f = q$('.opt[data-k="' + k + '"]'); if (f) f.focus({ preventScroll: true }); };
    root.querySelectorAll('.pad .n').forEach(function (b, i) { b.className = 'n' + (st.ans[st.ids[i]] ? ' done' : '') + (st.flag[i] ? ' flag' : '') + (i === st.at ? ' now' : ''); });
    q$('.prev').disabled = !st.at; q$('.next').disabled = st.at === st.ids.length - 1; q$('.step .flag').textContent = st.flag[st.at] ? '取消標記' : '標記'; keep();
  }
  function finish() {
    clearInterval(tick); save(RK, null); var d = { ids: st.ids, ans: st.ans, at: Date.now() }; save(DK, d); show(d);
  }
  function show(d) { st = d; A ? result() : gate(); root.scrollIntoView(); }
  function gate(msg) {
    var n = st.ids.filter(function (i) { return st.ans[i]; }).length;
    q$('.stage').innerHTML = '<div class="gate"><h2>考卷交了</h2><p>' + st.ids.length + ' 題寫了 ' + n + ' 題。分數、每題的答案和詳解，要用解鎖碼打開。</p><p><a class="cta" href="' + root.dataset.buy + '" target="_blank" rel="noopener">買解鎖碼（' + root.dataset.price + '）</a></p><p class="note">付款後馬上看到解鎖碼，也會寄到你的 Email。考卷存在這個瀏覽器，付完款回來還在。買一次可以考不限次數，網站上 ' + root.dataset.n + ' 題的詳解也一起打開。買 PDF 完整版也附解鎖碼，不用再買一次。</p><form><label>已經有解鎖碼<input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button class="btn main">解鎖</button></form><p class="msg" role="status">' + (msg || '') + '</p><p><button class="btn again" type="button">回到模擬考首頁</button></p></div>';
    q$('.again').onclick = home; q$('form').onsubmit = function (e) { e.preventDefault(); var v = q$('[name=code]').value, g = q$('.msg'); if (!v.trim()) { g.textContent = '請輸入解鎖碼。'; return; } g.textContent = '解鎖中……'; Unlock.open(v).then(function (x) { A = x; result(); root.scrollIntoView(); }, function (x) { g.textContent = x === 'net' ? '題庫沒有載入成功。請檢查網路後再試一次。' : '解鎖碼不對。請整串複製貼上，或從購買信裡的連結打開。'; }); };
  }
  function result() {
    var got = 0, full = 0, part = {}, w = load(WK, []), K = function (i) { return A[i].a; };
    st.ids.forEach(function (i) { var q = by[i], p = q.m ? 2 : 1, ok = st.ans[i] === K(i), n = D.topics[q.t].n; full += p; if (ok) got += p; (part[n] = part[n] || [0, 0]); part[n][1]++; if (ok) part[n][0]++; w = w.filter(function (x) { return x !== i; }); if (!ok) w.push(i); }); save(WK, w);
    var pct = Math.round(got / full * 100), pass = pct >= 60, bad = st.ids.filter(function (i) { return st.ans[i] !== K(i); });
    q$('.stage').innerHTML = '<div class="result"><div class="seal' + (pass ? '' : ' no') + '"><small>得分</small><b>' + pct + '</b></div><div><p><b>' + (pass ? '這份及格。' : '還差 ' + (60 - pct) + ' 分及格。') + '</b></p><p>' + st.ids.length + ' 題答對 ' + (st.ids.length - bad.length) + ' 題' + (full === 100 ? '' : '，分數換算成 100 分') + '。</p><p><button class="btn main again">再考一次</button></p></div></div>' +
      '<div class="tbl"><table class="score"><thead><tr><th>主題</th><th>答對</th></tr></thead><tbody>' + Object.keys(part).sort(function (a, b) { return part[a][0] / part[a][1] - part[b][0] / part[b][1]; }).map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + part[k][0] + ' / ' + part[k][1] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (bad.length ? '<h2>答錯和沒寫的 ' + bad.length + ' 題</h2>' + bad.map(function (i) { var q = by[i], a = st.ans[i] || '', z = K(i); return '<div class="review"><p class="stem">' + (q.m ? '（複選）' : '') + esc(q.s) + '</p><ul>' + q.o.map(function (o, k) { return '<li class="' + (z.indexOf(k + 1) >= 0 ? 'ok' : '') + (a.indexOf(k + 1) >= 0 ? ' me' : '') + '">' + C[k] + ' ' + esc(o || '（圖片）') + '</li>'; }).join('') + '</ul><p><b>答案是 ' + circ(z) + '。</b></p>' + Unlock.html(A[i]) + '</div>'; }).join('') : '');
    q$('.again').onclick = home;
  }
  fetch(root.dataset.up + root.dataset.bank).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { D = d; d.qs.forEach(function (q) { by[q.i] = q; }); return Unlock.has() ? Unlock.open().then(function (x) { A = x; }, function () {}) : 0; }).then(function () { var l = load(DK, null); if (A && l && !load(RK, null) && !l.seen && l.ids.every(function (i) { return by[i]; })) { l.seen = 1; save(DK, l); show(l); } else home(); }).catch(function () { q$('.stage').innerHTML = '<p>題庫沒有載入成功。請檢查網路後重新整理這一頁。</p>'; });
})();
