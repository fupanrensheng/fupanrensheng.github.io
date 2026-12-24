// 詳解加密放在 unlock.bin，要有解鎖碼才打得開（PBKDF2 + AES-GCM）。解鎖碼買了才拿得到，不會出現在網站檔案裡
window.Unlock = (function () {
  // 每科一組解鎖碼、一個加密檔。考科頁只認那一科；共同科目和首頁兩科的碼都可以用
  var ALL = ['', '-osh'], SETS = /\/osh\//.test(location.pathname) ? ['-osh'] : /\/jiufu\//.test(location.pathname) ? [''] : ALL, base = document.currentScript.src.replace(/unlock\.js.*$/, ''), mem = null;
  var norm = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  var KEY = function (s) { return 'skillexam.code' + s.replace('-', '.'); }, saved = function (s) { try { return localStorage.getItem(KEY(s)) || ''; } catch (e) { return ''; } }, save = function (s, v) { try { v ? localStorage.setItem(KEY(s), v) : localStorage.removeItem(KEY(s)); } catch (e) {} };
  var m = /[#&]k=([^&]+)/.exec(location.hash); if (m) { save(SETS[0], norm(decodeURIComponent(m[1]))); history.replaceState(null, '', location.pathname + location.search); }
  // 成功回傳 {題號:{a,w,x,n,l}}；解鎖碼不對丟出 'code'，連不上丟出 'net'
  async function open(code) {
    if (mem) return mem; var err = 'none';
    for (var i = 0; i < SETS.length; i++) { var c = norm(code || saved(SETS[i])); if (!c) continue; try { return await one(SETS[i], c); } catch (e) { err = e; if (e === 'net') throw e; } }
    throw err;
  }
  async function one(set, code) {
    var buf; try { var r = await fetch(base + 'unlock' + set + '.bin'); if (!r.ok) throw 0; buf = new Uint8Array(await r.arrayBuffer()); } catch (e) { throw 'net'; }
    var k = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: buf.slice(0, 16), iterations: 200000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']), out;
    try { out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(16, 28) }, key, buf.slice(28)); } catch (e) { if (saved(set) === code) save(set, ''); throw 'code'; }
    var text = await new Response(new Blob([out]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); mem = JSON.parse(text); save(set, code); return mem;
  }
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  function html(d) {
    return '<p>' + esc(d.w) + '</p>' + (d.x ? '<p class="warn"><b>修法提醒</b>　' + esc(d.x) + '</p>' : '') + (d.n ? '<p class="basis">' + esc(d.n) + '</p>' : '') +
      (d.l || []).map(function (l) { return '<details class="law"><summary>' + esc(l[0]) + '</summary><blockquote>' + esc(l[1]).replace(/\n/g, '<br>') + '</blockquote>' + (l[2] ? '<p class="pend">' + esc(l[2]) + '</p>' : '') + '</details>'; }).join('');
  }
  return { open: open, has: function () { return SETS.some(saved); }, html: html };
})();
