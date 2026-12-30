/**
 * 彈珠台全球排行榜 — Google Sheet + Apps Script
 * 成績寫在這個試算表的「排行榜」分頁。
 * 想把某筆紀錄從排行榜拿掉：在「隱藏」欄打任何字 (例如 x)，不必刪列。
 */
const SHEET = '排行榜';
const HEAD = ['時間', '暱稱', '分數', '版面編號', '版面', '玩法', '局號', '隱藏'];
const TABLES = ['星空馬戲', '蒸汽列車', '南洋椰風', '新春金龍', '深海尋寶', '太空遠征', '熱帶雨林', '夜市煙花'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SHEET);
  if (!s) { s = ss.insertSheet(SHEET); s.appendRow(HEAD); s.setFrozenRows(1); }
  return s;
}
// 簽章密鑰：第一次執行時自動產生，只存在你的專案裡
function secret_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('SECRET');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', k); }
  return k;
}
function sign_(text) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret_())); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rows_() { const s = sheet_(), n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, HEAD.length).getValues(); }

// 讀取前 10 名：?key=all 或 0-std / 0-pro
function doGet(e) {
  const key = (e && e.parameter && e.parameter.key) || 'all';
  const top = rows_()
    .filter(r => r[7] === '' && (key === 'all' || r[3] + (r[5] === '強化版' ? '-pro' : '-std') === key))
    .sort((a, b) => b[2] - a[2]).slice(0, 10)
    .map(r => ({ name: String(r[1]), score: Number(r[2]), board: Number(r[3]), pro: r[5] === '強化版' }));
  return json_({ ok: true, rows: top });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad' }); }
  if (d.action === 'start') return start_(d);
  if (d.action === 'submit') return submit_(d);
  return json_({ ok: false, error: 'bad' });
}

// 開局：由伺服器記下時間並簽章，玩家改不了
function start_(d) {
  const board = Number(d.board);
  if (!(Number.isInteger(board) && board >= 0 && board <= 7)) return json_({ ok: false, error: 'bad' });
  const body = [board, d.pro ? 1 : 0, Date.now(), Utilities.getUuid()].join('.');
  return json_({ ok: true, sid: body + '.' + sign_(body) });
}

function submit_(d) {
  const part = String(d.sid || '').split('.');
  if (part.length !== 5 || sign_(part.slice(0, 4).join('.')) !== part[4]) return json_({ ok: false, error: 'bad' });
  const board = Number(part[0]), pro = part[1] === '1', t = (Date.now() - Number(part[2])) / 1000, gameId = part[3];
  const score = d.score;
  let name = String(d.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 12);
  // 遊戲時間 15 秒至 3 小時；分數上限約為模擬高手的 5 倍
  if (!name || !Number.isInteger(score) || score <= 0 || t < 15 || t > 10800 || score > 500000 + 10000 * t + 150 * t * t)
    return json_({ ok: false, error: 'bad' });
  // 避免暱稱被試算表當成公式
  const safe = /^[=+\-@']/.test(name) ? "'" + name : name;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cache = CacheService.getScriptCache(), who = 'p' + String(d.player || '').slice(0, 40);
    if (rows_().some(r => r[6] === gameId)) return json_({ ok: false, error: 'bad' });   // 每局只能上傳一次
    if (cache.get(who)) return json_({ ok: false, error: 'wait' });                       // 相隔至少 30 秒
    sheet_().appendRow([new Date(), safe, score, board, TABLES[board], pro ? '強化版' : '普通版', gameId, '']);
    cache.put(who, '1', 30);
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}
