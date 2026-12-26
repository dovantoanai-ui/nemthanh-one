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
      clearDataValidations() { return this; },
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
    DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' }, Charset: { UTF_8: 'utf8' },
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
    SpreadsheetApp: { flush() {}, openById: (id) => { if (oLenDon === 'loi' && id === '1PBXxJdXkFZGzWp0G_Fog7S5nLPYm0NDl1uCG6CxxGbU') throw new Error('Không có quyền'); return { getSheetByName: (ten) => tab(id, ten, false), insertSheet: (ten) => tab(id, ten, true) }; } },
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
  dat(LD, 'Khong_len_don', [['Cửa hàng', 'Sản phẩm', 'Từ ngày', 'Đến ngày', 'Lý do', 'Người ghi', 'Máy kiểm (máy tự ghi)'], ['CH cũ', '', '', '', 'dòng có sẵn', 'Vận đơn', '✅ đang áp dụng']]);
  return { ctx, kho, tep, khongLen: () => kho[LD + '|Khong_len_don'], kiemTon: () => kho[LD + '|Kiem_ton'], datKiemTon: (rows) => { kho[LD + '|Kiem_ton'] = new Sheet(rows); }, kt: () => kho[SO.NT3 + '|kiem_ton_one'] };
}

const NV = { id: 'NV-TEST1', ten: 'Test Giao', ten_goi: 'Test Giao', vai: 'nv', phong_ban: 'giao-van', trang_thai: 'dang_lam' };
const ANH = { ten: 'quay.jpg', mime: 'image/jpeg', b64: Buffer.from('FAKE-ANH').toString('base64') };
const goi = (env, dong, tep) => JSON.parse(JSON.stringify(env.ctx.ghiMoi_(NV, Object.assign({ bang: 'kiem_ton_one', dong }, tep ? { tep } : {}))));
const DONG = { ngay: '2026-12-19', cua_hang: 'CH-TEST Kim Ma', ghi_chu: '', chi_tiet: [
  { san_pham: 'SP-TEST Nem chua', ton: '18' },
  { san_pham: 'SP-TEST Nem thinh', ton: '0' }] };
const TD = ['Ngày kiểm', 'Giờ', 'Cửa hàng', 'Sản phẩm', 'Tồn', 'Người kiểm', 'Ảnh quầy', 'Mã phiếu'];
const KL_GOC = [['Cửa hàng', 'Sản phẩm', 'Từ ngày', 'Đến ngày', 'Lý do', 'Người ghi', 'Máy kiểm (máy tự ghi)'], ['CH cũ', '', '', '', 'dòng có sẵn', 'Vận đơn', '✅ đang áp dụng']];
let so = 0; const t = (ten, fn) => { fn(); so++; console.log('✓ ' + ten); };

t('1. Thiếu ảnh quầy → từ chối, không ghi gì', () => {
  const e = moiTruong(); const r = goi(e, DONG, null);
  assert.strictEqual(r.ok, false); assert.match(r.loi, /ảnh quầy/);
  assert.ok(!e.kiemTon()); assert.ok(!e.kt());
});
t('2. Đủ: NT3 2 dòng; tab Kiem_ton tự tạo + 2 dòng đúng; Khong_len_don KHÔNG đụng', () => {
  const e = moiTruong(); const r = goi(e, DONG, ANH);
  assert.strictEqual(r.ok, true, r.loi); assert.strictEqual(r.so_dong, 2); assert.match(r.day_len_don, /đã đổ 2 mã về Sheet Lên đơn máy \(tab Kiem_ton\)/);
  assert.deepStrictEqual(e.khongLen().rows, KL_GOC);
  const k = e.kiemTon().rows; assert.deepStrictEqual(k[0], TD); assert.strictEqual(k.length, 3);
  assert.ok(k[1][0] instanceof Date); assert.deepStrictEqual(k[1].slice(1, 7), ['15:20', 'CH-TEST Kim Ma', 'SP-TEST Nem chua', 18, 'Test Giao', 'https://drive.google.com/file/d/FAKE-TEP-1/view']);
  assert.match(k[1][7], /^KT261219-/); assert.strictEqual(k[2][3], 'SP-TEST Nem thinh'); assert.strictEqual(k[2][4], 0);
  const h = e.kt().rows[0], v = e.kt().rows.slice(1), c = (x) => h.indexOf(x);
  assert.ok(c('muc') < 0 && c('day_len_don') >= 0);
  assert.strictEqual(v.length, 2); assert.strictEqual(v[0][c('day_len_don')], 'Đã đổ về Kiem_ton'); assert.strictEqual(v[1][c('ton')], '0');
});
t('3. Tab Kiem_ton có sẵn (cột xếp khác + dòng cũ) → ghi nối cuối đúng cột, dòng cũ giữ nguyên', () => {
  const e = moiTruong(); const H2 = ['Mã phiếu', 'Ngày kiểm', 'Giờ', 'Cửa hàng', 'Sản phẩm', 'Tồn', 'Người kiểm', 'Ảnh quầy', 'Ghi chú tay'];
  e.datKiemTon([H2, ['KT-CU', 'x', 'x', 'CH cũ', 'SP cũ', 4, 'Ai', '', 'giữ']]);
  const r = goi(e, DONG, ANH); assert.strictEqual(r.ok, true);
  const k = e.kiemTon().rows; assert.strictEqual(k.length, 4); assert.deepStrictEqual(k[1], ['KT-CU', 'x', 'x', 'CH cũ', 'SP cũ', 4, 'Ai', '', 'giữ']);
  assert.match(k[2][0], /^KT261219-/); assert.strictEqual(k[2][3], 'CH-TEST Kim Ma'); assert.strictEqual(k[2][5], 18); assert.strictEqual(k[2][8], '');
});
t('4. Không mở được Sheet Lên đơn → vẫn lưu NT3, báo lỗi rõ', () => {
  const e = moiTruong('loi'); const r = goi(e, DONG, ANH);
  assert.strictEqual(r.ok, true); assert.match(r.day_len_don, /CHƯA đổ được/);
  const h = e.kt().rows[0]; assert.match(e.kt().rows[1][h.indexOf('day_len_don')], /^LỖI: Không có quyền/);
});
t('5. Tab Kiem_ton bị đổi tiêu đề → báo lỗi, không ghi bừa', () => {
  const e = moiTruong(); e.datKiemTon([['A', 'B', 'C']]);
  const r = goi(e, DONG, ANH); assert.strictEqual(r.ok, true); assert.match(r.day_len_don, /đổi tiêu đề/); assert.strictEqual(e.kiemTon().rows.length, 1);
});
t('6. Tồn trống / âm / SP lạ / CH lạ → từ chối, không ghi', () => {
  const e = moiTruong();
  const sai = (ct, ch) => goi(e, { ngay: '2026-12-19', cua_hang: ch || 'CH-TEST Kim Ma', chi_tiet: [ct] }, ANH);
  assert.match(sai({ san_pham: 'SP-TEST Nem chua', ton: '' }).loi, /Thiếu "ton"/);
  assert.match(sai({ san_pham: 'SP-TEST Nem chua', ton: '-1' }).loi, /≥ 0/);
  assert.match(sai({ san_pham: 'SP-LA', ton: '1' }).loi, /không có trong danh mục/);
  assert.match(sai({ san_pham: 'SP-TEST Nem chua', ton: '1' }, 'CH-LA').loi, /không có trong danh mục/);
  assert.ok(!e.kiemTon());
});
t('7. NV phòng Kho không ghi được', () => {
  const e = moiTruong(); const r = JSON.parse(JSON.stringify(e.ctx.ghiMoi_(Object.assign({}, NV, { phong_ban: 'kho' }), { bang: 'kiem_ton_one', dong: DONG, tep: ANH })));
  assert.strictEqual(r.ok, false); assert.match(r.loi, /quyền/);
});
t('8. Luật "Sheet cũ chỉ đọc": chỉ 26_kiem_ton.js (tab Kiem_ton) + 29_sale_cu.js (tab Don_bo_sung) ghi ra ONE.LEN_DON_GHI, không xóa / dọn gì', () => {
  const dung = fs.readdirSync(GAS).filter((f) => /\.js$/.test(f) && /LEN_DON_GHI/.test(fs.readFileSync(path.join(GAS, f), 'utf8')));
  assert.deepStrictEqual(dung.sort(), ['00_cau_hinh.js', '26_kiem_ton.js', '29_sale_cu.js']);
  const m = moiTruong(); assert.strictEqual(m.ctx.ONE.LEN_DON_GHI.tab, 'Kiem_ton');
  ['26_kiem_ton.js', '29_sale_cu.js'].forEach((f) => assert.ok(!/deleteRow|deleteSheet|clearContents|clear\(/.test(fs.readFileSync(path.join(GAS, f), 'utf8')), f));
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
/* ---- Đơn đặt → Don_bo_sung (V-261226-15). Giờ giả: 19/12/2026 15:20 ---- */
const LD_ID = '1PBXxJdXkFZGzWp0G_Fog7S5nLPYm0NDl1uCG6CxxGbU', BS_TD = ['Ngày giao', 'Cửa hàng', 'Sản phẩm', 'SL', 'NV giao', 'Ghi chú', 'Trạng thái (máy ghi)', 'Vào đơn lúc (máy ghi)'];
const BS_CU = ['x', 'CH cũ', 'SP cũ', 5, 'Hải', '', '✅ đã giao 09/12', ''];
function mtDon(tt, quan) {
  const e = moiTruong(); e.post = [];
  e.kho[LD_ID + '|Don_bo_sung'] = new Sheet([BS_TD.slice(), BS_CU.slice()]);
  e.kho[e.ctx.ONE.SO.NT1 + '|cua_hang'] = new Sheet([['sieu_thi', 'tinh_trang', 'quan'], ['CH-TEST Kim Ma', tt || 'Đang bán', quan || 'Ba Đình']]);
  e.ctx.hdcPost_ = (b) => { e.post.push(JSON.parse(JSON.stringify(b))); return e.traLoi || { ok: true, kq: { trangThai: 'OK', lenDon: '' } }; };
  e.bs = () => e.kho[LD_ID + '|Don_bo_sung'].rows;
  e.dat = (ngay) => JSON.parse(JSON.stringify(e.ctx.ghiMoi_(NV, { bang: 'don_dat_one', dong: { ngay_giao: ngay, cua_hang: 'CH-TEST Kim Ma', ghi_chu: 'gọi trước', chi_tiet: [{ san_pham: 'SP-TEST Nem chua', so_luong: '10', mo_moi: 'Không' }, { san_pham: 'SP-TEST Nem thinh', so_luong: '5', mo_moi: 'Có' }] } })));
  e.gui = (ma) => JSON.parse(JSON.stringify(e.ctx.donGuiApp_(NV, { ma })));
  return e;
}
t('10. Đơn hẹn mai → 2 dòng Don_bo_sung, không gửi app cũ, dòng cũ giữ nguyên, gửi lại không ghi đôi', () => {
  const e = mtDon(), r = e.dat('2026-12-20'); assert.strictEqual(r.ok, true, r.loi);
  const g = e.gui(r.ma); assert.deepStrictEqual(g, { ok: true, ngay_giao: '2026-12-20', can_bam: false, tinh: false });
  const b = e.bs(); assert.strictEqual(b.length, 4); assert.deepStrictEqual(b[1], BS_CU); assert.strictEqual(e.post.length, 0);
  assert.ok(b[2][0] instanceof Date); assert.strictEqual(e.ctx.ngayISO_(b[2][0]), '2026-12-20');
  assert.deepStrictEqual(b[2].slice(1), ['CH-TEST Kim Ma', 'SP-TEST Nem chua', 10, '', 'gọi trước (sale_app: Test Giao · ' + r.ma + ')', '', '']);
  assert.match(b[3][5], /\[mã mới\] \(sale_app/);
  assert.strictEqual(e.gui(r.ma).da_gui, true); // khóa đã xóa
  e.ctx.PropertiesService.getScriptProperties().setProperty('ONE_DON_GUI|' + r.ma, String(Date.now())); // lượt trước ghi xong rồi đứt mạng
  assert.strictEqual(e.gui(r.ma).ok, true); assert.strictEqual(e.bs().length, 4);
});
t('11. Đơn giao hôm nay sau 5h30 → nhắc bấm Lên đơn bổ sung; CH tỉnh → nhắc CSKH', () => {
  const e = mtDon('Đang bán', 'Tỉnh'), g = e.gui(e.dat('2026-12-19').ma); assert.strictEqual(g.can_bam, true); assert.strictEqual(g.tinh, true);
});
t('12. CH dừng bán / ngày đã qua / quá 7 ngày → từ chối, không ghi', () => {
  const a = mtDon('Dừng bán'); assert.match(a.gui(a.dat('2026-12-20').ma).loi, /Dừng bán/); assert.strictEqual(a.bs().length, 2);
  const b = mtDon(); assert.match(b.gui(b.dat('2026-12-18').ma).loi, /đã qua/); assert.match(b.gui(b.dat('2026-12-27').ma).loi, /7 ngày/); assert.strictEqual(b.bs().length, 2);
});
t('13. Sheet lỗi → báo tạm thời, giữ hàng chờ, lịch 10 phút gửi lại được', () => {
  const e = mtDon(), k = LD_ID + '|Don_bo_sung', giu = e.kho[k]; delete e.kho[k];
  const r = e.dat('2026-12-20'), g = e.gui(r.ma); assert.strictEqual(g.ok, false); assert.strictEqual(g.tam_thoi, true);
  e.kho[k] = giu; assert.strictEqual(e.gui(r.ma).ok, true); assert.strictEqual(e.bs().length, 4);
});
t('14. Ghé thăm có SL đặt → app cũ nhận dat = 0, đơn vào Don_bo_sung; gửi lại không lên đôi; bị từ chối thì không có đơn', () => {
  const e = mtDon(), p = { msk: 'M1', cua_hang: 'CH-TEST Kim Ma', items: [{ sp: 'SP-TEST Nem chua', ton: 2, dat: 10 }, { sp: 'SP-TEST Nem thinh', ton: 0, dat: 0 }], ket_qua: ['Bình thường'] };
  const r = e.ctx.gtGui_(NV, p); assert.strictEqual(r.ok, true, r.loi); assert.match(r.len_don, /^DD261219-.*Lên đơn bổ sung/);
  assert.ok(e.post[0].items.every((x) => x.dat === 0)); assert.strictEqual(e.post[0].items[0].ton, 2); assert.match(e.post[0].ghiChu, /Đặt: SP-TEST Nem chua 10/);
  assert.strictEqual(e.bs().length, 3); assert.strictEqual(e.bs()[2][3], 10);
  e.ctx.gtGui_(NV, p); assert.strictEqual(e.bs().length, 3);
  const f = mtDon(); f.traLoi = { ok: true, kq: { trangThai: 'TU CHOI', lyDo: 'xa' } };
  assert.strictEqual(f.ctx.gtGui_(NV, p).ok, false); assert.strictEqual(f.bs().length, 2);
  const h = mtDon(); assert.match(h.ctx.gtGui_(NV, Object.assign({}, p, { cua_hang: 'CH-LA' })).loi, /danh mục/); assert.strictEqual(h.post.length, 0);
});
console.log(`\n${so}/14 ca đạt`);
