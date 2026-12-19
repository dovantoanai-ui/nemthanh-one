/**
 * Kiểm thử Kiểm tồn (gas/26_kiem_ton.js + GHI.kiem_ton_one ở 07_ghi.js, V-261219-07) — Node thuần. Chạy: node test/kiem-ton.test.js
 * Nạp NGUYÊN gas/*.js vào vm với đồ giả Apps Script (Sheet, Drive, Cache...). KHÔNG gọi mạng, KHÔNG mở Sheet thật.
 * Dữ liệu giả: CH-TEST*, SP-TEST*, NV-TEST*.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), assert = require('assert');
const GAS = path.join(__dirname, '..', 'gas');

class Sheet {
  constructor(rows) { this.rows = rows || []; }
  getLastRow() { return this.rows.length; }
  getLastColumn() { return Math.max(0, ...this.rows.map((r) => r.length)); }
  getMaxRows() { return Math.max(1000, this.rows.length); }
  getDataRange() { return { getValues: () => this.rows.map((r) => r.slice()) }; }
  appendRow(r) { this.rows.push(r.slice()); }
  setFrozenRows() {}
  getRange(r, c, nr, nc) {
    const s = this;
    return {
      setValues(v) { for (let i = 0; i < v.length; i++) { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; for (let j = 0; j < v[i].length; j++) s.rows[r - 1 + i][c - 1 + j] = v[i][j]; } return this; },
      getValues() { const o = []; for (let i = 0; i < nr; i++) { const x = []; for (let j = 0; j < nc; j++) { const v = (s.rows[r - 1 + i] || [])[c - 1 + j]; x.push(v == null ? '' : v); } o.push(x); } return o; },
      setNumberFormat() { return this; }
    };
  }
}

function moiTruong(oLenDon) {
  const bay = Date.parse('2026-12-19T08:20:00Z'); // 15:20 giờ VN
  const kho = {}, thuocTinh = {}, nho = new Map(), tep = [];
  class NgayGia extends Date { constructor(...a) { if (a.length) super(...a); else super(bay); } static now() { return bay; } }
  const tab = (id, ten, tao) => { const k = id + '|' + ten; if (!kho[k] && tao) kho[k] = new Sheet(); return kho[k] || null; };
  const dem = { get: (k) => (nho.has(k) ? nho.get(k) : null), put: (k, v) => nho.set(k, String(v)), remove: (k) => nho.delete(k), getAll: () => ({}), putAll() {} };
  const Utilities = {
    DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' },
    computeDigest: (alg, s) => Array.from(crypto.createHash(alg).update(String(s), 'utf8').digest()),
    base64EncodeWebSafe: (b) => Buffer.from(b.map((x) => x & 255)).toString('base64'),
    base64Decode: (s) => Array.from(Buffer.from(String(s), 'base64')),
    newBlob: (bytes, mime, ten) => ({ bytes, mime, ten }),
    getUuid: () => crypto.randomUUID(),
    formatDate: (d, tz, fmt) => {
      const t = new Date(d.getTime() + 7 * 3600e3), p = (n) => String(n).padStart(2, '0');
      const m = { yyyy: t.getUTCFullYear(), yy: p(t.getUTCFullYear() % 100), MM: p(t.getUTCMonth() + 1), dd: p(t.getUTCDate()), HH: p(t.getUTCHours()), mm: p(t.getUTCMinutes()), ss: p(t.getUTCSeconds()) };
      return fmt.replace(/'([^']*)'|yyyy|yy|MM|dd|HH|mm|ss/g, (x, lit) => (lit !== undefined ? lit : String(m[x])));
    }
  };
  const thuMuc = { createFile: (b) => { tep.push(b); return { getId: () => 'FAKE-TEP-' + tep.length, getMimeType: () => b.mime }; }, getId: () => 'FAKE-FOLDER' };
  const ctx = vm.createContext({
    Date: NgayGia, Logger: { log() {} }, Utilities,
    SpreadsheetApp: { openById: (id) => { if (oLenDon === 'loi' && id === '1PBXxJdXkFZGzWp0G_Fog7S5nLPYm0NDl1uCG6CxxGbU') throw new Error('Không có quyền'); return { getSheetByName: (ten) => tab(id, ten, false), insertSheet: (ten) => tab(id, ten, true) }; } },
    DriveApp: { getFolderById: () => ({ createFolder: () => thuMuc, createFile: thuMuc.createFile, getId: () => 'FAKE-FOLDER' }) },
    CacheService: { getScriptCache: () => dem },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in thuocTinh ? thuocTinh[k] : null), setProperty: (k, v) => { thuocTinh[k] = String(v); }, deleteProperty: (k) => { delete thuocTinh[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: (s) => ({ setMimeType() { return this; } }) }
  });
  fs.readdirSync(GAS).filter((f) => /^\d+_.*\.js$/.test(f)).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(GAS, f), 'utf8'), ctx, { filename: f }));
  const dat = (id, ten, rows) => { kho[id + '|' + ten] = new Sheet(rows); };
  const SO = ctx.ONE.SO;
  dat(SO.NT1, 'san_pham', [['ten_san_pham'], ['SP-TEST Nem chua'], ['SP-TEST Nem thinh']]);
  dat(SO.NT1, 'cua_hang', [['sieu_thi'], ['CH-TEST Kim Ma']]);
  dat(SO.NT1, 'phong_ban', [['id', 'ten', 'mo_ta', 'thu_tu'], ['giao-van', 'Giao vận', '', 3]]);
  const LD = '1PBXxJdXkFZGzWp0G_Fog7S5nLPYm0NDl1uCG6CxxGbU';
  if (oLenDon !== 'khong_tab') dat(LD, 'Khong_len_don', [['Cửa hàng', 'Sản phẩm', 'Từ ngày', 'Đến ngày', 'Lý do', 'Người ghi', 'Máy kiểm (máy tự ghi)'], ['CH cũ', '', '', '', 'dòng có sẵn', 'Vận đơn', '✅ đang áp dụng']]);
  return { ctx, kho, tep, khongLen: () => kho[LD + '|Khong_len_don'], kt: () => kho[SO.NT3 + '|kiem_ton_one'] };
}

const NV = { id: 'NV-TEST1', ten: 'Test Giao', ten_goi: 'Test Giao', vai: 'nv', phong_ban: 'giao-van', trang_thai: 'dang_lam' };
const ANH = { ten: 'quay.jpg', mime: 'image/jpeg', b64: Buffer.from('FAKE-ANH').toString('base64') };
const goi = (env, dong, tep) => JSON.parse(JSON.stringify(env.ctx.ghiMoi_(NV, Object.assign({ bang: 'kiem_ton_one', dong }, tep ? { tep } : {}))));
const DONG = { ngay: '2026-12-19', cua_hang: 'CH-TEST Kim Ma', ghi_chu: '', chi_tiet: [
  { san_pham: 'SP-TEST Nem chua', ton: '18', muc: 'Nhiều · kiểm đợt sau' },
  { san_pham: 'SP-TEST Nem thinh', ton: '0', muc: 'Ít · lên đơn' }] };
let so = 0; const t = (ten, fn) => { fn(); so++; console.log('✓ ' + ten); };

t('1. Thiếu ảnh quầy → từ chối, không ghi gì', () => {
  const e = moiTruong(); const r = goi(e, DONG, null);
  assert.strictEqual(r.ok, false); assert.match(r.loi, /ảnh quầy/);
  assert.strictEqual(e.khongLen().rows.length, 2); assert.ok(!e.kt());
});
t('2. Đủ: NT3 2 dòng, Khong_len_don thêm đúng 1 dòng (SP Nhiều), dòng cũ giữ nguyên', () => {
  const e = moiTruong(); const r = goi(e, DONG, ANH);
  assert.strictEqual(r.ok, true, r.loi); assert.strictEqual(r.so_dong, 2); assert.match(r.khong_len_don, /1 SP không lên đơn tới 21\/12/);
  const kl = e.khongLen().rows; assert.strictEqual(kl.length, 3);
  assert.deepStrictEqual(kl[1], ['CH cũ', '', '', '', 'dòng có sẵn', 'Vận đơn', '✅ đang áp dụng']);
  const d = kl[2]; assert.strictEqual(d[0], 'CH-TEST Kim Ma'); assert.strictEqual(d[1], 'SP-TEST Nem chua');
  assert.ok(d[2] instanceof Date && d[3] instanceof Date);
  assert.strictEqual(d[3].getTime() - d[2].getTime(), 2 * 86400e3);
  assert.match(d[4], /^Kiểm tồn 15:20: còn 18 · ảnh quầy: https:\/\/drive\.google\.com\/file\/d\/FAKE-TEP-1\/view · mã KT261219-/);
  assert.strictEqual(d[5], 'Test Giao (One)'); assert.strictEqual(d[6], '');
  const h = e.kt().rows[0], v = e.kt().rows.slice(1), c = (k) => h.indexOf(k);
  assert.strictEqual(v.length, 2);
  assert.strictEqual(v[0][c('khong_len_don')], 'Đã ghi tới 21/12'); assert.strictEqual(v[1][c('khong_len_don')], '');
  assert.strictEqual(v[1][c('ton')], '0'); assert.match(v[0][c('anh')], /FAKE-TEP-1/); assert.strictEqual(e.tep.length, 1);
});
t('3. Toàn "Ít" → không đụng Khong_len_don', () => {
  const e = moiTruong(); const r = goi(e, { ngay: '2026-12-19', cua_hang: 'CH-TEST Kim Ma', chi_tiet: [{ san_pham: 'SP-TEST Nem chua', ton: '2', muc: 'Ít · lên đơn' }] }, ANH);
  assert.strictEqual(r.ok, true); assert.strictEqual(r.khong_len_don, undefined); assert.strictEqual(e.khongLen().rows.length, 2);
});
t('4. Không mở được Sheet Lên đơn → vẫn lưu NT3, báo lỗi rõ', () => {
  const e = moiTruong('loi'); const r = goi(e, DONG, ANH);
  assert.strictEqual(r.ok, true); assert.match(r.khong_len_don, /CHƯA ghi được Khong_len_don/);
  const h = e.kt().rows[0]; assert.match(e.kt().rows[1][h.indexOf('khong_len_don')], /^LỖI: Không có quyền/);
});
t('5. Tab Khong_len_don mất → báo lỗi, không tự tạo tab ở Sheet cũ', () => {
  const e = moiTruong('khong_tab'); const r = goi(e, DONG, ANH);
  assert.strictEqual(r.ok, true); assert.match(r.khong_len_don, /không thấy tab/); assert.strictEqual(e.khongLen(), undefined);
});
t('6. Tồn trống / âm / SP lạ / CH lạ / mức lạ → từ chối', () => {
  const e = moiTruong();
  const sai = (ct, ch) => goi(e, { ngay: '2026-12-19', cua_hang: ch || 'CH-TEST Kim Ma', chi_tiet: [ct] }, ANH);
  assert.match(sai({ san_pham: 'SP-TEST Nem chua', ton: '', muc: 'Ít · lên đơn' }).loi, /Thiếu "ton"/);
  assert.match(sai({ san_pham: 'SP-TEST Nem chua', ton: '-1', muc: 'Ít · lên đơn' }).loi, /≥ 0/);
  assert.match(sai({ san_pham: 'SP-LA', ton: '1', muc: 'Ít · lên đơn' }).loi, /không có trong danh mục/);
  assert.match(sai({ san_pham: 'SP-TEST Nem chua', ton: '1', muc: 'Ít · lên đơn' }, 'CH-LA').loi, /không có trong danh mục/);
  assert.match(sai({ san_pham: 'SP-TEST Nem chua', ton: '1', muc: 'Nhiều' }).loi, /phải là/);
  assert.strictEqual(e.khongLen().rows.length, 2);
});
t('7. NV phòng Kho không ghi được', () => {
  const e = moiTruong(); const r = JSON.parse(JSON.stringify(e.ctx.ghiMoi_(Object.assign({}, NV, { phong_ban: 'kho' }), { bang: 'kiem_ton_one', dong: DONG, tep: ANH })));
  assert.strictEqual(r.ok, false); assert.match(r.loi, /quyền/);
});
t('8. Luật "Sheet cũ chỉ đọc": chỉ 26_kiem_ton.js ghi ra ONE.LEN_DON_GHI, không file nào khác dùng id này', () => {
  const dung = fs.readdirSync(GAS).filter((f) => /\.js$/.test(f) && /LEN_DON_GHI/.test(fs.readFileSync(path.join(GAS, f), 'utf8')));
  assert.deepStrictEqual(dung.sort(), ['00_cau_hinh.js', '26_kiem_ton.js']);
  assert.ok(!/deleteRow|clearContents|clear\(|insertSheet/.test(fs.readFileSync(path.join(GAS, '26_kiem_ton.js'), 'utf8')));
});
t('9. Check đơn: ld_goi_y trả mã gần nhất mỗi SP (chỉ dòng Giao, cộng SL cùng ngày, mới nhất trước)', () => {
  const e = moiTruong(), SO = e.ctx.ONE.SO, H = ['ngay', 'cua_hang', 'san_pham', 'tinh_trang', 'so_luong'];
  e.kho[SO.NT3 + '|hoa_don_gan_day'] = new Sheet([H,
    ['2026-12-09', 'CH-TEST Kim Ma', 'SP-TEST Cha', 'Giao', '5'],
    ['2026-12-12', 'CH-TEST Kim Ma', 'SP-TEST Nem chua', 'Giao', '10'],
    ['2026-12-16', 'CH-TEST Kim Ma', 'SP-TEST Nem chua', 'Giao', '12'],
    ['2026-12-16', 'CH-TEST Kim Ma', 'SP-TEST Nem chua', 'Giao', '8'],
    ['2026-12-17', 'CH-TEST Kim Ma', 'SP-TEST Nem chua', 'Đổi', '3'],
    ['2026-12-18', 'CH-TEST Khac', 'SP-TEST Nem thinh', 'Giao', '9']]);
  const r = JSON.parse(JSON.stringify(e.ctx.ldGoiY_(NV, { cua_hang: 'CH-TEST Kim Ma' })));
  assert.strictEqual(r.ok, true, r.loi);
  assert.deepStrictEqual(r.ma_gan_nhat, [{ sp: 'SP-TEST Nem chua', ngay: '2026-12-16', sl: 20 }, { sp: 'SP-TEST Cha', ngay: '2026-12-09', sl: 5 }]);
  assert.ok(Array.isArray(r.lan_giao) && r.lan_giao.length === 3, 'lan_giao (Lên đơn nhanh) giữ nguyên');
});
console.log(`\n${so}/9 ca đạt`);
