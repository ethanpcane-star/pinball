/* 遊玩人數、安裝次數、1–5 星評分。資料存在各遊戲自己的 Google 試算表「玩家」分頁。
   表格程式還是舊版、或沒有網路時，整個區塊自動隱藏，不影響遊戲。 */
(function () {
  var cfg = window.CHEESE_CONFIG || window.PINBALL_CLOUD || {}, url = String(cfg.sheetUrl || '').trim();
  var pre = window.CHEESE_CONFIG ? 'cheesechase' : 'pinball';
  var TEXT = {
    zh: { p: '遊玩人數', i: '安裝次數', n: '人評分', none: '尚無評分', ask: '給這個遊戲評分', mine: '你的評分', first: '玩過一局後就可以評分', fail: '評分沒送出，請再按一次', star: '星' },
    en: { p: 'Players', i: 'Installs', n: ' ratings', none: 'No ratings yet', ask: 'Rate this game', mine: 'Your rating', first: 'Play a game to rate', fail: 'Not sent. Tap again.', star: ' stars' }
  };
  var lang = 'zh', data = null, boxes = [], failed = false, id = '';
  function get(k) { try { return localStorage.getItem(pre + '-' + k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { localStorage.setItem(pre + '-' + k, v); } catch (e) {} }
  id = get('stats-id');
  if (!/^[a-z0-9]{8,40}$/.test(id)) {
    id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    set('stats-id', id);
  }
  function call(extra) {
    if (!url || window.claude) return Promise.reject();
    return fetch(url + '?action=stat&id=' + id + (extra || '')).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok || typeof j.players !== 'number') throw new Error('old');
      data = j; draw(); return j;
    });
  }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function draw() {
    boxes = boxes.filter(function (b) { return b.isConnected; });
    boxes.forEach(paint);
  }
  function paint(box) {
    box.textContent = ''; box.hidden = !data; if (!data) return;
    var t = TEXT[lang];
    var line = el('div', null, 'gs-line');
    line.appendChild(el('span', '👥 ' + t.p + ' ' + data.players));
    line.appendChild(el('span', '⬇ ' + t.i + ' ' + data.installs));
    line.appendChild(el('span', data.raters ? '★ ' + data.average.toFixed(1) + '（' + data.raters + t.n + '）' : '★ ' + t.none));
    box.appendChild(line);
    var played = get('played') === '1';
    var row = el('div', null, 'gs-rate');
    row.appendChild(el('span', failed ? t.fail : !played ? t.first : data.mine ? t.mine : t.ask));
    var stars = el('span', null, 'gs-stars');
    [1, 2, 3, 4, 5].forEach(function (n) {
      var b = el('button', n <= data.mine ? '★' : '☆', 'gs-star');
      b.type = 'button'; b.disabled = !played; b.setAttribute('aria-label', n + t.star); b.setAttribute('aria-pressed', String(n === data.mine));
      b.onclick = function (e) {
        e.stopPropagation(); failed = false;
        var old = data.mine; data.mine = n; draw();
        call('&stars=' + n).catch(function () { data.mine = old; failed = true; draw(); });
      };
      stars.appendChild(b);
    });
    row.appendChild(stars); box.appendChild(row);
  }
  var css = el('style', '.gs{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%;font-size:13px;line-height:1.5}.gs[hidden]{display:none}' +
    '.gs-line,.gs-rate{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:2px 12px}.gs-stars{display:inline-flex}' +
    '.gs button.gs-star{all:unset!important;cursor:pointer!important;font-size:26px!important;line-height:1.2!important;color:#ffc93c!important;padding:2px 5px!important}#cover .gs{width:auto;max-width:94%;padding:4px 10px;border-radius:10px;background:rgba(26,15,10,.88)}' +
    '.gs button.gs-star:disabled{opacity:.45!important;cursor:default!important}.gs button.gs-star:focus-visible{outline:2px solid #ffc93c!important;border-radius:4px}');
  document.head.appendChild(css);
  // 從主畫面圖示打開（已安裝）就記一次安裝；同一台裝置只算一次
  var asApp = navigator.standalone || ['standalone', 'fullscreen'].some(function (m) { return window.matchMedia && matchMedia('(display-mode: ' + m + ')').matches; });
  window.addEventListener('appinstalled', function () { call('&ev=install').catch(function () {}); });
  call(asApp ? '&ev=install' : '').catch(function () {});
  window.GameStats = {
    mount: function (parent) { var b = el('div', null, 'gs'); b.hidden = true; parent.appendChild(b); boxes.push(b); paint(b); return b; },
    play: function () { set('played', '1'); failed = false; draw(); call('&ev=play').catch(function () {}); },
    lang: function (l) { lang = l === 'en' ? 'en' : 'zh'; draw(); }
  };
})();
