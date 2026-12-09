/**
 * Kiểm thử mục Lương (gas/13_luong.js) — Node thuần, không thư viện. Chạy: node test/luong.test.js
 * Nạp NGUYÊN các file gas/*.js vào một vùng chạy riêng (vm) với đồ giả tối thiểu cho Apps Script
 * (SpreadsheetApp, CacheService, PropertiesService, LockService, Utilities, ContentService, đồng hồ giả).
 * KHÔNG gọi mạng, KHÔNG mở Sheet thật. Dữ liệu giả: tên NV-TEST*, PIN và link giả (FAKE-*).
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), assert = require('assert');
const GAS = path.join(__dirname, '..', 'gas');

const PIN = { t1: '482716', t2: '739104', chu: '615038', nghi: '284653', t6: '590321', matNguon: '317508', phaiDoi: '846201', ngan: '3948', chuNgan: '7410' };
const MUOI = 'muoi-gia';

class Sheet {
  constructor(rows) { this.rows = rows || []; this.dinhDang = []; this.vung = []; }
  getLastRow() { return this.rows.length; }
  getMaxRows() { return Math.max(1000, this.rows.length); }
  getDataRange() { return { getValues: () => this.rows.map((r) => r.slice()) }; }
  appendRow(r) { this.rows.push(r.slice()); }
  setFrozenRows() {}
  getRange(r, c, nr, nc) {
    const s = this;
    if (typeof r === 'string') return { setNumberFormat(f) { s.vung.push(r + ':' + f); return this; } }; // ký hiệu A1 (vd 'A:E')
    return {
      setValues(v) { for (let i = 0; i < v.length; i++) { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; for (let j = 0; j < v[i].length; j++) s.rows[r - 1 + i][c - 1 + j] = v[i][j]; } return this; },
      getValues() { const o = []; for (let i = 0; i < nr; i++) { const x = []; for (let j = 0; j < nc; j++) { const v = (s.rows[r - 1 + i] || [])[c - 1 + j]; x.push(v == null ? '' : v); } o.push(x); } return o; },
      setNumberFormat(f) { s.dinhDang.push(f); return this; }
    };
  }
}

/** Một môi trường Apps Script giả, nạp lại toàn bộ gas/*.js. */
function moiTruong() {
  let bay = Date.parse('2026-12-10T08:00:00Z');
  const kho = {}, thuocTinh = {}, nho = new Map(); let demBam = 0, demNgu = 0, muiGio = 'Asia/Ho_Chi_Minh', docLuong = 0, hongProps = false; const ghiProps = [], nhatLog = [];
  class NgayGia extends Date { constructor(...a) { if (a.length) super(...a); else super(bay); } static now() { return bay; } }
  const tab = (id, ten, tao) => { const k = id + '|' + ten; if (!kho[k] && tao) kho[k] = new Sheet(); return kho[k] || null; };
  const hanDung = (ttl) => { if (!Number.isInteger(ttl) || ttl < 1 || ttl > 21600) throw new Error('ttl CacheService không hợp lệ: ' + ttl); return bay + ttl * 1000; };
  const dem = {
    get: (k) => { const e = nho.get(k); if (!e) return null; if (e.het <= bay) { nho.delete(k); return null; } return e.v; },
    getAll: (ks) => { const o = {}; ks.forEach((k) => { const v = dem.get(k); if (v != null) o[k] = v; }); return o; },
    put: (k, v, ttl) => { nho.set(k, { v: String(v), het: hanDung(ttl == null ? 600 : ttl) }); },
    putAll: (m, ttl) => Object.keys(m).forEach((k) => dem.put(k, m[k], ttl)),
    remove: (k) => { nho.delete(k); }
  };
  const b64 = (x) => (typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x.map((b) => b & 255))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  const Utilities = {
    DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' },
    computeDigest: (alg, s) => Array.from(crypto.createHash(alg).update(String(s), 'utf8').digest(), (b) => (b > 127 ? b - 256 : b)),
    base64EncodeWebSafe: b64,
    getUuid: () => crypto.randomUUID(),
    sleep: () => { demNgu++; },
    formatDate: (d, tz, fmt) => {
      const lech = { 'Asia/Ho_Chi_Minh': 7, 'Asia/Tokyo': 9, 'America/Los_Angeles': -8, UTC: 0, GMT: 0 }[tz];
      assert.ok(lech !== undefined, 'múi giờ giả chưa khai: ' + tz);
      const t = new Date(d.getTime() + lech * 3600e3), p = (n) => String(n).padStart(2, '0');
      const m = { yyyy: t.getUTCFullYear(), MM: p(t.getUTCMonth() + 1), dd: p(t.getUTCDate()), HH: p(t.getUTCHours()), mm: p(t.getUTCMinutes()), ss: p(t.getUTCSeconds()) };
      return fmt.replace(/'([^']*)'|yyyy|MM|dd|HH|mm|ss/g, (x, lit) => (lit !== undefined ? lit : String(m[x])));
    }
  };
  const ctx = vm.createContext({
    Date: NgayGia, Logger: { log: (m) => { nhatLog.push(String(m)); } }, Utilities,
    SpreadsheetApp: { openById: (id) => ({ getSheetByName: (ten) => tab(id, ten, false), insertSheet: (ten) => tab(id, ten, true), getSpreadsheetTimeZone: () => muiGio }) },
    CacheService: { getScriptCache: () => dem },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => { if (k === 'ONE_LUONG') docLuong++; return k in thuocTinh ? thuocTinh[k] : null; },
      setProperty: (k, v) => { if (hongProps) throw new Error('Properties lỗi giả'); ghiProps.push(k); thuocTinh[k] = String(v); },
      deleteProperty: (k) => { delete thuocTinh[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: (s) => ({ noiDung: s, setMimeType() { return this; } }) }
  });
  fs.readdirSync(GAS).filter((f) => /^\d+_.*\.js$/.test(f)).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(GAS, f), 'utf8'), ctx, { filename: f }));
  const bamGoc = ctx.bamPin_; ctx.bamPin_ = (...a) => { demBam++; return bamGoc(...a); }; // đếm số lần băm PIN

  const env = {
    ctx, kho,
    phut: (n) => { bay += n * 60000; },
    giay: (n) => { bay += n * 1000; },
    bam: () => demBam,
    xoaDem: () => nho.clear(),                    // giả lập CacheService bị đẩy sớm
    datMuiGio: (tz) => { muiGio = tz; },
    ghiLuong: () => ghiProps.filter((k) => k === 'ONE_LUONG').length, // số lần GHI khóa bền vào Properties
    nhatLog,                                       // các dòng Logger.log
    docLuong: () => docLuong,                      // số lần ĐỌC khóa bền từ Properties
    hongProps: (b) => { hongProps = b; },          // setProperty ném lỗi (hết hạn mức / lỗi dịch vụ)
    trang: () => JSON.parse(thuocTinh.ONE_LUONG || '{}'),
    thoTrang: () => thuocTinh.ONE_LUONG,
    datTrang: (o) => { thuocTinh.ONE_LUONG = JSON.stringify(o); },
    bayGio: () => bay,
    datTab: (ma, ten, tieuDe, dong) => { kho[ctx.ONE.SO[ma] + '|' + ten] = new Sheet([tieuDe].concat(dong)); },
    tab: (ma, ten) => kho[ctx.ONE.SO[ma] + '|' + ten] || null,
    goi: (p) => JSON.parse(JSON.stringify(ctx.xuLy_(Object.assign({ loai: 'luong_xem' }, p)))),
    nhatKy: () => { const s = env.tab('NT8', 'nhat_ky'); return s ? s.rows.slice(1) : []; }
  };
  // ---- dữ liệu giả ----
  const nv = (id, ten, vai, tt) => [id, ten, ten, vai, tt === undefined ? 'dang_lam' : tt, 'giao-van', ''];
  env.datTab('NT1', 'nhan_vien', ['id', 'ten', 'ten_goi', 'vai', 'trang_thai', 'phong_ban', 'chuc_vu'], [
    nv('NV-TEST1', 'Mot', 'nv'), nv('NV-TEST2', 'Hai', 'nv'), nv('NV-TEST3', 'Chu Test', 'chu'), nv('NV-TEST4', 'Da Nghi', 'nv', 'nghi'),
    nv('NV-TEST5', 'Chua Co PIN', 'ql'), nv('NV-TEST6', 'Mot', 'nv'), // TEST6 trùng TÊN với TEST1, khác nv_id
    nv('NV-TEST7', 'Mat Nguon', 'nv', 'mat_nguon'), nv('NV-TEST8', 'Phai Doi', 'nv'), nv('NV-TEST9', 'Pin Ngan', 'nv'),
    nv('NV-TESTC4', 'Chu Pin Ngan', 'chu'), nv('NV-TESTE', 'Trong Thai', 'nv', '')
  ]);
  const nd = (id, pin, extra, phaiDoi) => [id, ctx.bamPin_(pin, MUOI), MUOI, '', phaiDoi || 'false', 0, extra || '', ''];
  env.datTab('NT8', 'nguoi_dung', ['nv_id', 'pin_bam', 'muoi', 'doi_luc', 'phai_doi', 'sai_lien', 'khoa_den', 'dang_nhap_cuoi'], [
    nd('NV-TEST1', PIN.t1), nd('NV-TEST2', PIN.t2), nd('NV-TEST3', PIN.chu), nd('NV-TEST4', PIN.nghi), nd('NV-TEST6', PIN.t6),
    nd('NV-TEST7', PIN.matNguon), nd('NV-TEST8', PIN.phaiDoi, '', 'true'), nd('NV-TEST9', PIN.ngan), nd('NV-TESTC4', PIN.chuNgan), nd('NV-TESTE', PIN.t1)
  ]);
  demBam = 0;
  const dr = (l) => 'https://drive.google.com/file/d/FAKE-' + l + '/view';
  env.datTab('NT6', 'luong_link', ['thang', 'nv_id', 'ten', 'link_drive', 'tao_luc'], [
    ['2026-11', 'NV-TEST1', 'Mot', dr('1-NOV'), ''],
    ['2026-12', 'NV-TEST1', 'Mot', dr('1-DEC-V1'), ''],
    ['2026-12', 'NV-TEST2', 'Hai', dr('2-DEC'), ''],
    ['2026-12', 'NV-TEST6', 'Mot', dr('6-DEC'), ''],
    ['2026-12', 'NV-OTHER', 'Mot', dr('OTHER-DEC'), ''],                                   // cùng tên "Mot" nhưng nv_id khác, không có trong nhan_vien
    ['2026-10', 'NV-TEST1', 'Mot', 'http://drive.google.com/file/d/FAKE-HTTP/view', ''],  // http → lọc
    ['2026-09', 'NV-TEST1', 'Mot', 'https://evil.example.com/FAKE-EVIL', ''],              // ngoài whitelist → lọc
    ['2026-08', 'NV-TEST1', 'Mot', 'https://drive.google.com.evil.example/FAKE-SUB', ''],  // đuôi giả → lọc
    ['2026-07', 'NV-TEST1', 'Mot', 'https://drive.google.com@evil.example/FAKE-AT', ''],   // userinfo giả → lọc
    ['2026-06', 'NV-TEST1', 'Mot', 'javascript:alert(1)', ''],                              // lọc
    ['2026-05', 'NV-TEST1', 'Mot', 'https://docs.google.com/document/d/FAKE-DOCS/edit', ''],// hợp lệ
    ['2026-04-01', 'NV-TEST1', 'Mot', dr('1-APR'), ''],                                     // Sheet đã đổi "2026-04" thành ngày
    ['2026-03', '', 'Khong ma', dr('NOID'), ''],                                            // thiếu nv_id → bỏ
    ['2026-12', 'NV-TEST1', 'Mot', dr('1-DEC-V2'), '']                                      // nạp lại tháng 12: dòng sau thắng
  ]);
  return env;
}

const tests = [];
const test = (ten, f) => tests.push([ten, f]);
const THANG_T1 = ['2026-12', '2026-11', '2026-05', '2026-04'];
const LOI_SAI = 'Sai tên hoặc PIN.';
const LOI_KHOA = 'Sai quá nhiều lần. Thử lại sau, hoặc báo anh Toàn mở khóa.';

test('đúng PIN → đúng người, đúng các tháng hợp lệ, mới nhất trước, dòng nạp lại thắng', () => {
  const e = moiTruong();
  const r = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.nguoi, { nv_id: 'NV-TEST1', ten: 'Mot' });
  assert.deepStrictEqual(r.thang.map((t) => t.thang), THANG_T1);
  assert.strictEqual(r.thang[0].link, 'https://drive.google.com/file/d/FAKE-1-DEC-V2/view');
  assert.strictEqual(r.thang[3].link, 'https://drive.google.com/file/d/FAKE-1-APR/view');
  assert.strictEqual(r.ds_nguoi, undefined, 'không-chủ không được nhận ds_nguoi');
  const s = JSON.stringify(r);
  ['pin_bam', 'muoi', 'FAKE-2', 'FAKE-6', 'OTHER', 'NOID'].forEach((x) => assert.ok(s.indexOf(x) < 0, 'lộ ' + x));
});

test('link ngoài whitelist bị lọc (http, tên miền lạ, đuôi giả, userinfo giả, javascript:)', () => {
  const e = moiTruong();
  const s = JSON.stringify(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }));
  ['FAKE-HTTP', 'FAKE-EVIL', 'FAKE-SUB', 'FAKE-AT', 'javascript'].forEach((x) => assert.ok(s.indexOf(x) < 0, 'còn link ' + x));
  assert.ok(s.indexOf('docs.google.com/document/d/FAKE-DOCS') > 0, 'link docs.google.com hợp lệ phải được giữ');
  const f = (x) => e.ctx.luongLinkHopLe_(x);
  assert.ok(f('https://drive.google.com/x') && f('https://docs.google.com/x'));
  ['', null, 'https://drive.google.com/', 'https://drive.google.com/a b', 'https://drive.google.com/a"onclick=1', 'HTTP://drive.google.com/x', 'ftp://drive.google.com/x', '//drive.google.com/x'].forEach((x) => assert.ok(!f(x), 'phải loại: ' + x));
});

test('khớp bằng nv_id, KHÔNG khớp bằng tên (hai người cùng tên "Mot")', () => {
  const e = moiTruong();
  const r6 = e.goi({ nv_id: 'NV-TEST6', pin: PIN.t6 });
  assert.deepStrictEqual(r6.thang.map((t) => t.link), ['https://drive.google.com/file/d/FAKE-6-DEC/view']);
  const r1 = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.ok(JSON.stringify(r1).indexOf('FAKE-6') < 0 && JSON.stringify(r1).indexOf('OTHER') < 0);
});

test('sai PIN và tên không tồn tại: cùng một câu lỗi, không trả gì; cả "chưa có PIN" và "đã nghỉ" cũng vậy', () => {
  const e = moiTruong();
  const saiPin = e.goi({ nv_id: 'NV-TEST1', pin: '0000' });
  const khongTen = e.goi({ nv_id: 'NV-KHONG-CO', pin: '0000' });
  assert.deepStrictEqual(saiPin, khongTen);
  assert.deepStrictEqual(saiPin, { ok: false, loi: LOI_SAI, con_lai: 4 });
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST5', pin: '1111' }), saiPin, 'chưa có PIN');
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST4', pin: PIN.nghi }), saiPin, 'đã nghỉ dù PIN đúng');
  assert.deepStrictEqual(e.goi({ nv_id: '', pin: '' }), saiPin, 'rỗng');
});

test('PIN sai định dạng (quá dài, chữ) không bị băm', () => {
  const e = moiTruong();
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: 'x'.repeat(100000) }).loi, LOI_SAI);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: '12ab' }).loi, LOI_SAI);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: { a: 1 } }).loi, LOI_SAI);
  assert.strictEqual(e.bam(), 0);
});

test('5 lần sai thì khóa kể cả đúng PIN ở lần thứ 6; báo còn bao nhiêu phút; hết 15 phút mở lại', () => {
  const e = moiTruong();
  for (let i = 1; i <= 4; i++) { const r = e.goi({ nv_id: 'NV-TEST2', pin: '0000' }); assert.strictEqual(r.loi, LOI_SAI); assert.strictEqual(r.con_lai, 5 - i); }
  const nam = e.goi({ nv_id: 'NV-TEST2', pin: '0000' });
  assert.deepStrictEqual(nam, { ok: false, loi: LOI_KHOA, con_lai: 0 }, 'lần sai thứ 5 báo khóa (không nêu thời lượng)');
  const bamTruoc = e.bam();
  const sau = e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 });
  assert.deepStrictEqual(sau, { ok: false, loi: LOI_KHOA });
  assert.strictEqual(sau.thang, undefined); assert.strictEqual(e.bam(), bamTruoc, 'đang khóa thì không băm / không kiểm PIN');
  e.phut(14);
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }), { ok: false, loi: LOI_KHOA }, 'sau 14 phút vẫn khóa');
  e.phut(1); e.giay(2);
  const mo = e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 });
  assert.strictEqual(mo.ok, true); assert.strictEqual(mo.thang[0].link, 'https://drive.google.com/file/d/FAKE-2-DEC/view');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true, 'khóa người này không ảnh hưởng người khác');
});

test('đúng PIN thì xóa bộ đếm sai; khóa cũng áp cho tên không tồn tại (không phân biệt được)', () => {
  const e = moiTruong();
  for (let i = 0; i < 4; i++) assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: '0000' }).loi, LOI_SAI);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true);
  for (let i = 0; i < 4; i++) assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: '0000' }).loi, LOI_SAI, 'đếm lại từ 0');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: '0000' }).loi, LOI_KHOA);
  for (let i = 0; i < 4; i++) e.goi({ nv_id: 'NV-MA', pin: '0000' });
  assert.strictEqual(e.goi({ nv_id: 'NV-MA', pin: '0000' }).loi, LOI_KHOA, 'tên không có cũng khóa y như tên thật');
});

test('đang bị khóa ở màn đăng nhập (NT8.nguoi_dung.khoa_den) thì mục Lương cũng từ chối', () => {
  const e = moiTruong();
  const s = e.tab('NT8', 'nguoi_dung'); s.rows.find((r) => r[0] === 'NV-TEST1')[6] = e.bayGio() + 10 * 60000;
  const r = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.deepStrictEqual(r, { ok: false, loi: LOI_KHOA }); assert.strictEqual(e.bam(), 0);
});

test('chặn tốc độ chung: quá 60 lượt / phút thì báo bận, sang phút mới dùng lại', () => {
  const e = moiTruong();
  for (let i = 0; i < e.ctx.LUONG.TOC_TOI_DA; i++) assert.strictEqual(e.goi({ nv_id: 'NV-X' + i, pin: '0000' }).loi, LOI_SAI);
  const ban = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.deepStrictEqual(ban, { ok: false, loi: e.ctx.LUONG.LOI_BAN });
  e.giay(61);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true);
});

test('không-chủ xin xem_nv_id người khác bị từ chối (không rò dữ liệu); xin chính mình thì được', () => {
  const e = moiTruong();
  const r = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1, xem_nv_id: 'NV-TEST2' });
  assert.deepStrictEqual(r, { ok: false, loi: 'Chỉ xem được cuống lương của chính mình.' });
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1, xem_nv_id: 'NV-TEST1' }).ok, true);
  const sai = e.goi({ nv_id: 'NV-TEST1', pin: '0000', xem_nv_id: 'NV-TEST2' });
  assert.strictEqual(sai.loi, LOI_SAI, 'sai PIN thì vẫn chỉ nhận câu lỗi chung');
});

test('Chủ xem được người khác bằng PIN của Chủ và nhận ds_nguoi; xem người không có thì báo', () => {
  const e = moiTruong();
  const r = e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu, xem_nv_id: 'NV-TEST2' });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.nguoi, { nv_id: 'NV-TEST2', ten: 'Hai' });
  assert.deepStrictEqual(r.thang, [{ thang: '2026-12', link: 'https://drive.google.com/file/d/FAKE-2-DEC/view' }]);
  assert.deepStrictEqual(r.ds_nguoi.map((x) => x.nv_id).sort(), ['NV-TEST1', 'NV-TEST2', 'NV-TEST6'], 'nv_id mồ côi (NV-OTHER) không được liệt kê');
  const toi = e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu });
  assert.strictEqual(toi.ok, true); assert.deepStrictEqual(toi.thang, []); assert.ok(Array.isArray(toi.ds_nguoi));
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu, xem_nv_id: 'NV-KHONG' }), { ok: false, loi: 'Không thấy người này.', khong_thay: true });
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu, xem_nv_id: 'NV-OTHER' }), { ok: false, loi: 'Không thấy người này.', khong_thay: true }, 'mồ côi chọn thẳng cũng chỉ báo lỗi, có cờ khong_thay cho màn web');
});

test('nhật ký #2: KHÔNG ghi sai / tên lạ / lượt bị chặn; chỉ ok + tu_choi + 1 dòng khoa lúc chạm khóa người thật; ok lặp 60 giây = 1 dòng', () => {
  const e = moiTruong();
  for (let i = 0; i < 40; i++) e.goi({ nv_id: 'NV-LA' + i, pin: '000000' });             // người lạ gửi dồn
  for (let i = 0; i < 5; i++) e.goi({ nv_id: 'NV-MA', pin: '000000' });                   // tên lạ chạm khóa
  e.goi({ nv_id: '=HYPERLINK("http://x")', pin: '000000' });                              // chuỗi khách gõ
  for (let i = 0; i < 4; i++) e.goi({ nv_id: 'NV-TEST2', pin: '000000' });                // người thật sai 4 lần
  assert.strictEqual(e.nhatKy().length, 0, 'sai PIN / tên lạ không được ghi gì');
  e.goi({ nv_id: 'NV-TEST2', pin: '000000' });                                             // lần 5 → chạm khóa
  let log = e.nhatKy();
  assert.strictEqual(log.length, 1); assert.deepStrictEqual(JSON.parse(log[0][6]), { kq: 'khoa', so_thang: 0, khoa_phut: 15 }); assert.strictEqual(log[0][1], 'NV-TEST2');
  for (let i = 0; i < 6; i++) e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 });                  // đang khóa: bị chặn
  assert.strictEqual(e.nhatKy().length, 1, 'lượt bị chặn không ghi');
  // ok + tu_choi (sang phút mới để khỏi vướng chặn tốc độ chung)
  e.giay(61); e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });                                               // y hệt trong 60 giây
  e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1, xem_nv_id: 'NV-TEST2' });                       // tu_choi
  e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu, xem_nv_id: 'NV-TEST2' });                      // Chủ xem người khác
  e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu, xem_nv_id: 'NV-TEST6' });                      // Chủ xem người khác nữa: dòng riêng
  log = e.nhatKy();
  assert.deepStrictEqual(log.map((r) => r[1] + ':' + JSON.parse(r[6]).kq), ['NV-TEST2:khoa', 'NV-TEST1:ok', 'NV-TEST1:tu_choi', 'NV-TEST3:ok', 'NV-TEST3:ok']);
  log.forEach((r) => assert.strictEqual(r[2], 'luong_xem'));
  assert.deepStrictEqual(JSON.parse(log[1][6]), { kq: 'ok', so_thang: 4 }); assert.strictEqual(log[3][4], 'NV-TEST2');
  e.giay(61); e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.strictEqual(e.nhatKy().length, 6, 'qua 60 giây thì ghi lại');
  const toanBo = JSON.stringify(e.tab('NT8', 'nhat_ky').rows);
  Object.keys(PIN).forEach((k) => assert.ok(toanBo.indexOf(PIN[k]) < 0, 'nhật ký chứa PIN ' + k));
  ['drive.google.com', 'docs.google.com', 'FAKE', 'http', '=HYPER', 'NV-LA', 'NV-MA'].forEach((x) => assert.ok(toanBo.indexOf(x) < 0, 'nhật ký chứa ' + x));
  e.tab('NT8', 'nhat_ky').rows.forEach((r) => r.forEach((c) => assert.ok(String(c)[0] !== '=', 'ô bắt đầu bằng "=": ' + c)));
});

test('khóa LEO THANG #1 + N2: 15 phút → 1 giờ → 4 giờ (cố định, không còn 24 giờ), chỉ GHI Properties khi chạm khóa, bền khi đệm bị đẩy', () => {
  const e = moiTruong(), sai = (n) => { let r; for (let i = 0; i < n; i++) r = e.goi({ nv_id: 'NV-TEST2', pin: '000000' }); return r; };
  const dung = () => e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }), bac = () => e.trang().bac['NV-TEST2'];
  assert.deepStrictEqual(Array.from(e.ctx.LUONG.BAC_GIAY), [900, 3600, 14400], 'N2: bậc cuối 4 giờ');
  sai(4); assert.strictEqual(e.ghiLuong(), 0, 'sai chưa chạm khóa: không ghi Properties');
  assert.strictEqual(sai(1).loi, LOI_KHOA); assert.strictEqual(e.ghiLuong(), 1); assert.strictEqual(bac().b, 1);
  sai(3); dung(); assert.strictEqual(e.ghiLuong(), 1, 'lượt bị chặn không ghi');
  e.xoaDem(); // đệm bị đẩy sớm
  assert.strictEqual(dung().loi, LOI_KHOA, 'khóa bền ở Properties, không mất theo đệm');
  e.phut(14); assert.strictEqual(dung().loi, LOI_KHOA, 'mức 1 = 15 phút: 14 phút còn khóa'); e.phut(2);
  assert.strictEqual(sai(5).loi, LOI_KHOA, 'lần chạm khóa thứ 2'); assert.strictEqual(e.ghiLuong(), 2); assert.strictEqual(bac().b, 2);
  e.phut(59); assert.strictEqual(dung().loi, LOI_KHOA, 'mức 2 = 1 giờ: 59 phút còn khóa'); e.phut(2);
  assert.strictEqual(sai(5).loi, LOI_KHOA, 'lần 3'); assert.strictEqual(e.ghiLuong(), 3); assert.strictEqual(bac().b, 3);
  e.phut(239); assert.strictEqual(dung().loi, LOI_KHOA, 'mức 3 = 4 giờ: 239 phút còn khóa (không phải 15 phút / 1 giờ)'); e.phut(2);
  assert.strictEqual(sai(5).loi, LOI_KHOA, 'lần 4 trở đi vẫn 4 giờ'); assert.strictEqual(e.ghiLuong(), 4); assert.strictEqual(bac().b, 3, 'mức tối đa 3');
  e.phut(241); assert.strictEqual(sai(1).loi, LOI_SAI, 'sau 4 giờ + 1 phút đã mở (không còn 24 giờ)');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true, 'người khác không ảnh hưởng');
  // tên lạ: chỉ 15 phút trong đệm, KHÔNG ghi Properties
  const w = e.ghiLuong(); for (let i = 0; i < 5; i++) e.goi({ nv_id: 'NV-MA', pin: '000000' });
  assert.strictEqual(e.ghiLuong(), w, 'tên lạ không được làm phình Properties');
});

test('khóa leo thang: đúng PIN giảm 1 mức (chỉ ghi khi đang có mức); hết hạn khóa rồi đúng PIN → về mức 15 phút', () => {
  const e = moiTruong(), sai = (n) => { let r; for (let i = 0; i < n; i++) r = e.goi({ nv_id: 'NV-TEST2', pin: '000000' }); return r; };
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, true); assert.strictEqual(e.ghiLuong(), 0, 'đúng PIN khi chưa có mức: không ghi');
  sai(5); e.phut(16); sai(5);                                  // mức 2 (1 giờ)
  e.phut(61); assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, true);   // đúng PIN: 2 → 1
  const w = e.ghiLuong(); assert.strictEqual(e.trang().bac['NV-TEST2'].b, 1); assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, true);
  assert.strictEqual(e.ghiLuong(), w + 1, 'mức 1 → 0 ghi 1 lần'); assert.strictEqual(e.trang().bac['NV-TEST2'], undefined);
  assert.strictEqual(sai(5).loi, LOI_KHOA); assert.strictEqual(e.ghiLuong(), w + 2); assert.strictEqual(e.trang().bac['NV-TEST2'].b, 1, 'đã về mức 0 → chạm khóa lại là mức 1 (15 phút)');
  e.phut(14); assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).loi, LOI_KHOA); e.phut(2);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, true, 'mức 1 chỉ khóa 15 phút');
});

test('trần sai TOÀN HỆ #1: > ngưỡng lần sai của nv_id THẬT / giờ → "Mục Lương đang bận" 1 giờ, ghi ĐÚNG 1 dòng luong_tam_khoa', () => {
  // Với ~20 người thật, khóa leo thang chặn mỗi người ~10 lần sai/giờ nên khó tới 200; hạ ngưỡng xuống 12 để thử cơ chế bằng người thật.
  const e = moiTruong(); e.ctx.LUONG.SAI_GIO_TOI_DA = 12;
  const sai = (id, n) => { for (let i = 0; i < n; i++) e.goi({ nv_id: id, pin: '000000' }); };
  sai('NV-TEST2', 5); sai('NV-TEST6', 5); sai('NV-TEST9', 2);   // 12 lần sai thật
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true, '12 lần sai chưa vượt ngưỡng');
  const w = e.ghiLuong(); sai('NV-TEST9', 1);                    // lần sai thứ 13 → kích hoạt
  const chan = { ok: false, loi: 'Mục Lương đang bận, thử lại sau.' };
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }), chan, 'đúng PIN cũng bị chặn');
  for (let i = 0; i < 5; i++) assert.deepStrictEqual(e.goi({ nv_id: 'NV-X' + i, pin: '000000' }), chan);
  for (let i = 0; i < 5; i++) assert.strictEqual(e.ctx.luongDemSai_(), false, 'lượt sai đã lọt qua cửa trước khi tạm khóa (chạy song song) không kích hoạt / ghi lần nữa');
  const dong = e.nhatKy().filter((r) => r[2] === 'luong_tam_khoa');
  assert.strictEqual(dong.length, 1, 'đúng 1 dòng cho 1 lần kích hoạt'); assert.strictEqual(dong[0][1], '');
  assert.strictEqual(e.ghiLuong(), w + 1, 'kích hoạt ghi Properties 1 lần (kể cả các lượt song song)');
  e.phut(30); assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }), chan);
  e.phut(31); const sau = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.strictEqual(sau.ok, true, 'hết 1 giờ thì dùng lại');
  assert.strictEqual(e.nhatKy().filter((r) => r[2] === 'luong_tam_khoa').length, 1);
});

test('N3 trần toàn hệ chỉ đếm nv_id THẬT: 250 lần sai bằng tên giả KHÔNG làm cả mục báo bận', () => {
  const e = moiTruong(); e.ctx.LUONG.SAI_GIO_TOI_DA = 12; // ngưỡng thấp: nếu tên giả được tính thì 250 lần chắc chắn kích hoạt
  for (let i = 0; i < 250; i++) { if (i && i % 50 === 0) e.giay(61); e.goi({ nv_id: 'NV-S' + i, pin: '000000' }); }
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true, 'người thật đúng PIN vẫn vào được');
  assert.strictEqual(e.nhatKy().filter((r) => r[2] === 'luong_tam_khoa').length, 0);
  assert.strictEqual(e.ghiLuong(), 0, 'tên giả không ghi Properties');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: '000000' }).loi, LOI_SAI, 'người thật sai PIN vẫn nhận câu chung, không "bận"');
});

test('luongMoKhoa: gỡ khóa 1 người / tất cả + tạm khóa toàn hệ', () => {
  const e = moiTruong();
  for (let i = 0; i < 5; i++) e.goi({ nv_id: 'NV-TEST2', pin: '000000' });
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, false);
  e.ctx.luongMoKhoa('NV-TEST2');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, true);
  for (let i = 0; i < 5; i++) e.goi({ nv_id: 'NV-TEST6', pin: '000000' });
  e.ctx.luongMoKhoa(); e.xoaDem();
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST6', pin: PIN.t6 }).ok, true);
  // gỡ khóa 1 người cũng xóa bộ đếm 10 lần / 6 giờ (8 lần sai cũ + 2 mới sẽ khóa nếu bộ đếm còn)
  const e2 = moiTruong(), s2 = (n) => { let r; for (let i = 0; i < n; i++) r = e2.goi({ nv_id: 'NV-TEST2', pin: '000000' }); return r; };
  s2(4); e2.phut(16); s2(4); e2.ctx.luongMoKhoa('NV-TEST2'); e2.phut(16);
  assert.strictEqual(s2(2).loi, LOI_SAI, 'bộ đếm 6 giờ đã bị xóa');
});

test('N1 đoán chậm: 4 sai mỗi 15 phút không né được — 10 sai trong 6 giờ chạm khóa leo thang + đặt lại bộ đếm; đúng PIN xóa bộ đếm; quá 6 giờ đếm lại', () => {
  const sai = (e, n, id) => { let r; for (let i = 0; i < n; i++) r = e.goi({ nv_id: id || 'NV-TEST2', pin: '000000' }); return r; };
  // (a) 4 + 4 + 2 lần sai, mỗi đợt cách 16 phút (bộ đếm 5 lần/15 phút luôn hết hạn) → lần thứ 10 chạm khóa
  let e = moiTruong();
  sai(e, 4); e.phut(16); sai(e, 4); e.phut(16);
  assert.strictEqual(sai(e, 1).loi, LOI_SAI, 'lần sai thứ 9 chưa khóa'); assert.strictEqual(e.ghiLuong(), 0);
  assert.deepStrictEqual(sai(e, 1), { ok: false, loi: LOI_KHOA, con_lai: 0 }, 'lần sai thứ 10 trong 6 giờ: chạm khóa');
  assert.strictEqual(e.ghiLuong(), 1); assert.strictEqual(e.trang().bac['NV-TEST2'].b, 1);
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }), { ok: false, loi: LOI_KHOA }, 'đang khóa: đúng PIN cũng không vào');
  // đặt lại bộ đếm sau khi chạm: 9 lần sai tiếp theo (3 đợt) chưa khóa lại
  e.phut(16); sai(e, 4); e.phut(16); sai(e, 4); e.phut(16);
  assert.strictEqual(sai(e, 1).loi, LOI_SAI, 'bộ đếm đã đặt lại: lần sai thứ 9 của chu kỳ mới chưa khóa'); assert.strictEqual(e.ghiLuong(), 1);
  // (b) đúng PIN xóa bộ đếm dài
  e = moiTruong(); sai(e, 4); e.phut(16); sai(e, 4);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, true);
  e.phut(16); sai(e, 4); e.phut(16); sai(e, 4); e.phut(16);
  assert.strictEqual(sai(e, 1).loi, LOI_SAI, 'đúng PIN đã xóa bộ đếm: mới đếm lại từ 0'); assert.strictEqual(e.ghiLuong(), 0);
  // (c) cửa sổ 6 giờ tính từ lần sai ĐẦU (không trượt): 4 sai ở phút 0, 4 sai ở phút 300, rồi sang phút 362 thêm 2 sai → cũ đã quá 6 giờ
  e = moiTruong(); sai(e, 4); e.phut(300); sai(e, 4); e.phut(62);
  assert.strictEqual(sai(e, 2).loi, LOI_SAI, 'sai cũ quá 6 giờ không cộng dồn'); assert.strictEqual(e.ghiLuong(), 0);
  // (d) còn trong 6 giờ thì cộng dồn: 4 sai ở phút 0, 4 sai ở phút 300, rồi phút 340 thêm 2 sai
  e = moiTruong(); sai(e, 4); e.phut(300); sai(e, 4); e.phut(40);
  assert.strictEqual(sai(e, 2).loi, LOI_KHOA, '10 lần trong 6 giờ'); assert.strictEqual(e.ghiLuong(), 1);
});

test('N1 + N5: tên lạ bị đếm / khóa y như người thật, câu trả lời giống hệt từng lần (không lộ nv_id thật), Properties chỉ ghi cho người thật', () => {
  const e = moiTruong();
  const chuoi = (id) => { const o = []; for (let i = 0; i < 10; i++) { o.push(e.goi({ nv_id: id, pin: '000000' })); if (i % 4 === 3) e.phut(16); } return o; };
  const that = chuoi('NV-TEST2'), gia = chuoi('NV-MA');
  assert.deepStrictEqual(gia, that, 'chuỗi 10 câu trả lời của tên giả phải giống hệt tên thật');
  assert.deepStrictEqual(gia[9], { ok: false, loi: LOI_KHOA, con_lai: 0 });
  assert.strictEqual(e.ghiLuong(), 1, 'chỉ người thật ghi Properties'); assert.deepStrictEqual(Object.keys(e.trang().bac), ['NV-TEST2']);
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-MA', pin: PIN.t2 }), { ok: false, loi: LOI_KHOA }, 'tên lạ đang khóa trong đệm');
});

test('N5 câu báo khóa KHÔNG nêu thời lượng, giống nhau ở mọi bậc (15 phút / 1 giờ / 4 giờ) và giữa người thật với tên lạ', () => {
  const e = moiTruong(), sai = (id, n) => { let r; for (let i = 0; i < n; i++) r = e.goi({ nv_id: id, pin: '000000' }); return r; };
  assert.ok(!/\d|phút|giờ|ngày/i.test(LOI_KHOA), 'câu cố định không có thời lượng');
  const chan = [];
  [16, 61, 241].forEach((nghi) => { chan.push(sai('NV-TEST2', 5)); chan.push(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 })); e.phut(nghi); });
  chan.forEach((r, i) => assert.deepStrictEqual(r, i % 2 === 0 ? { ok: false, loi: LOI_KHOA, con_lai: 0 } : { ok: false, loi: LOI_KHOA }, 'lượt ' + i));
  sai('NV-TEST6', 5); e.phut(16); sai('NV-TEST6', 5); // NV-TEST6 mức 2 (1 giờ), NV-MA khóa 15 phút trong đệm
  sai('NV-MA', 5);
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST6', pin: PIN.t6 }), e.goi({ nv_id: 'NV-MA', pin: PIN.t6 }), 'bị khóa: người thật mức 2 và tên lạ trả y hệt');
  // câu khóa ở màn đăng nhập (NT8.khoa_den) cũng dùng chung, không nêu thời lượng
  const e2 = moiTruong(); e2.tab('NT8', 'nguoi_dung').rows.find((r) => r[0] === 'NV-TEST1')[6] = e2.bayGio() + 10 * 60000;
  assert.deepStrictEqual(e2.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }), { ok: false, loi: LOI_KHOA });
});

test('N4 Properties: lưu thì dọn mục quá 48 giờ không có sự kiện và mục mức hỏng; quá ~8 KB thì KHÔNG ghi + 1 dòng luong_properties_day (không ném lỗi, khóa vẫn giữ ở đệm)', () => {
  const H = 3600e3, sai = (e, id, n) => { let r; for (let i = 0; i < n; i++) r = e.goi({ nv_id: id, pin: '000000' }); return r; };
  let e = moiTruong(); const now = e.bayGio();
  e.datTrang({ tam_khoa: 0, bac: {
    'NV-CU1': { b: 3, den: now - 49 * H }, 'NV-CU2': { b: 1, den: now - 72 * H }, 'NV-HONG': { b: 0, den: now }, 'NV-HONG2': 'rac',
    'NV-MOI': { b: 2, den: now - 47 * H }, 'NV-TEST6': { b: 1, den: now - 1 * H } } });
  assert.strictEqual(sai(e, 'NV-TEST2', 5).loi, LOI_KHOA);
  assert.deepStrictEqual(Object.keys(e.trang().bac).sort(), ['NV-MOI', 'NV-TEST2', 'NV-TEST6'], 'dọn mục cũ / hỏng, giữ mục còn mới');
  assert.strictEqual(e.trang().bac['NV-MOI'].b, 2);
  // đúng PIN hạ bậc: mục hạ bậc được tính là sự kiện mới (không bị dọn ngay)
  e = moiTruong(); e.datTrang({ tam_khoa: 0, bac: { 'NV-TEST2': { b: 3, den: e.bayGio() - 5 * H } } });
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).ok, true); assert.strictEqual(e.trang().bac['NV-TEST2'].b, 2);
  // quá cỡ: không ghi, 1 dòng nhật ký, không ném, khóa vẫn giữ ở đệm
  e = moiTruong(); const bac = {}; for (let i = 0; i < 200; i++) bac['NV-DAY-' + 'x'.repeat(50) + i] = { b: 1, den: e.bayGio() + H };
  e.datTrang({ tam_khoa: 0, bac }); const truoc = e.thoTrang(); assert.ok(truoc.length > e.ctx.LUONG.PROPS_TOI_DA, 'dữ liệu thử phải quá ngưỡng');
  const w = e.ghiLuong(); let r;
  assert.doesNotThrow(() => { r = sai(e, 'NV-TEST2', 5); });
  assert.strictEqual(r.loi, LOI_KHOA); assert.strictEqual(e.thoTrang(), truoc, 'quá ngưỡng thì không ghi đè'); assert.strictEqual(e.ghiLuong(), w);
  let dong = e.nhatKy().filter((x) => x[2] === 'luong_properties_day'); assert.strictEqual(dong.length, 1);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).loi, LOI_KHOA, 'khóa vẫn giữ ở bộ đệm dù không ghi được Properties');
  sai(e, 'NV-TEST6', 5); dong = e.nhatKy().filter((x) => x[2] === 'luong_properties_day');
  assert.strictEqual(dong.length, 1, 'trong cùng giờ chỉ 1 dòng'); assert.strictEqual(e.thoTrang(), truoc);
  e.phut(61); sai(e, 'NV-TEST9', 5); // qua 1 giờ thì được ghi dòng mới (không bị chặn vĩnh viễn)
  assert.strictEqual(e.nhatKy().filter((x) => x[2] === 'luong_properties_day').length, 2);
});

test('N4 setProperty lỗi: luongMoKhoa / chạm khóa / trần toàn hệ đều không ném lỗi; luongMoKhoa báo thất bại', () => {
  const e = moiTruong(); e.hongProps(true);
  assert.doesNotThrow(() => e.ctx.luongMoKhoa('NV-TEST2'));
  assert.ok(/KHÔNG gỡ được/.test(e.nhatLog[e.nhatLog.length - 1]), e.nhatLog[e.nhatLog.length - 1]);
  assert.doesNotThrow(() => e.ctx.luongMoKhoa());
  let r; assert.doesNotThrow(() => { for (let i = 0; i < 5; i++) r = e.goi({ nv_id: 'NV-TEST2', pin: '000000' }); });
  assert.strictEqual(r.loi, LOI_KHOA); assert.strictEqual(e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 }).loi, LOI_KHOA, 'ghi lỗi vẫn khóa theo đệm');
  e.ctx.LUONG.SAI_GIO_TOI_DA = 2;
  assert.doesNotThrow(() => { for (let i = 0; i < 4; i++) e.goi({ nv_id: 'NV-TEST6', pin: '000000' }); });
  e.hongProps(false); e.ctx.luongMoKhoa('NV-TEST2');
  assert.ok(/Đã gỡ khóa/.test(e.nhatLog[e.nhatLog.length - 1]));
});

test('N4 phụ: chặn tốc độ 60 lượt/phút đứng TRƯỚC việc đọc Properties — lũ yêu cầu không tốn lượt đọc', () => {
  const e = moiTruong();
  for (let i = 0; i < e.ctx.LUONG.TOC_TOI_DA; i++) e.goi({ nv_id: 'NV-X' + i, pin: '000000' });
  const doc = e.docLuong(); assert.ok(doc <= e.ctx.LUONG.TOC_TOI_DA);
  for (let i = 0; i < 200; i++) assert.strictEqual(e.goi({ nv_id: 'NV-Y' + i, pin: '000000' }).loi, e.ctx.LUONG.LOI_BAN);
  assert.strictEqual(e.docLuong(), doc, 'lượt bị chặn tốc độ không đọc Properties');
});

test('PIN 6 số #1: PIN đúng nhưng ngắn → báo cần PIN 6 số (cả Chủ); PIN sai thì chỉ câu chung, không lộ độ dài', () => {
  const e = moiTruong(), c = e.ctx;
  assert.strictEqual(c.LUONG_PIN_TOI_THIEU, 6);
  const muc = 'Mục Lương cần PIN 6 số, hãy đổi PIN trong One.';
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST9', pin: PIN.ngan }), { ok: false, loi: muc });
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TESTC4', pin: PIN.chuNgan, xem_nv_id: 'NV-TEST2' }), { ok: false, loi: muc }, 'Chủ cũng phải theo');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST9', pin: '3949' }).loi, LOI_SAI, 'sai PIN 4 số: chỉ câu chung');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST9', pin: '39485' }).loi, LOI_SAI);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST9', pin: '394800' }).loi, LOI_SAI);
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true, 'PIN 6 số đúng thì xem được');
  const tc = e.nhatKy().filter((r) => JSON.parse(r[6]).kq === 'tu_choi'); assert.ok(tc.length >= 2);
});

test('phai_doi #3: PIN tạm (phai_doi) — PIN sai chỉ câu chung; PIN đúng báo "Đăng nhập One để đổi PIN trước"', () => {
  const e = moiTruong();
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST8', pin: '000000' }), e.goi({ nv_id: 'NV-TEST1', pin: '000000' }), 'sai PIN: y hệt người khác');
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST8', pin: PIN.phaiDoi }), { ok: false, loi: 'Đăng nhập One để đổi PIN trước.' });
  const e2 = moiTruong(); e2.tab('NT8', 'nguoi_dung').rows.find((r) => r[0] === 'NV-TEST8')[4] = true; // ô kiểu boolean
  assert.strictEqual(e2.goi({ nv_id: 'NV-TEST8', pin: PIN.phaiDoi }).loi, 'Đăng nhập One để đổi PIN trước.');
  const e3 = moiTruong(); e3.tab('NT8', 'nguoi_dung').rows.find((r) => r[0] === 'NV-TEST8')[4] = 'false'; // đã đổi PIN
  assert.strictEqual(e3.goi({ nv_id: 'NV-TEST8', pin: PIN.phaiDoi }).ok, true);
});

test('trạng thái #4: chỉ "dang_lam" xem được (mat_nguon / nghi / trống → câu lỗi chung như sai PIN)', () => {
  const e = moiTruong(), sai = e.goi({ nv_id: 'NV-TEST1', pin: '000000' });
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST7', pin: PIN.matNguon }), sai, 'mat_nguon');
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST4', pin: PIN.nghi }), sai, 'nghi');
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TESTE', pin: PIN.t1 }), sai, 'trạng thái trống');
  assert.strictEqual(e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 }).ok, true);
});

test('tháng #6: ô tháng bị đổi thành NGÀY → đọc theo múi giờ CỦA SỔ (GMT+9 / GMT+7 / GMT-8 đều ra đúng "2027-01")', () => {
  [['Asia/Tokyo', Date.UTC(2026, 11, 31, 15)], ['Asia/Ho_Chi_Minh', Date.UTC(2026, 11, 31, 17)], ['America/Los_Angeles', Date.UTC(2027, 0, 1, 8)], ['UTC', Date.UTC(2027, 0, 1)]].forEach(([tz, ms]) => {
    const e = moiTruong(); e.datMuiGio(tz);
    e.tab('NT6', 'luong_link').rows.push([new e.ctx.Date(ms), 'NV-TEST2', 'Hai', 'https://drive.google.com/file/d/FAKE-2-JAN/view', '']); // 01/01/2027 nửa đêm theo múi giờ sổ
    const r = e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 });
    assert.deepStrictEqual(r.thang.map((t) => t.thang), ['2027-01', '2026-12'], 'múi giờ sổ ' + tz);
  });
});

test('bảng luong_link KHÔNG khai trong BANG / GHI / DONG_BO và không đọc được qua đường đọc chung', () => {
  const e = moiTruong(), c = e.ctx;
  assert.strictEqual(c.BANG.luong_link, undefined);
  assert.ok(Object.keys(c.BANG).every((k) => c.BANG[k].tab !== 'luong_link'));
  assert.ok(Object.keys(c.GHI).every((k) => k !== 'luong_link' && c.GHI[k].tab !== 'luong_link'));
  assert.ok(c.DONG_BO.every((j) => j.dich !== 'luong_link' && j.tab !== 'luong_link'));
  const chu = { id: 'NV-TEST3', vai: 'chu', ten: 'Chu Test' };
  assert.strictEqual(c.docMan_(chu, { bang: 'luong_link' }).ok, false);
  assert.strictEqual(c.ghiMoi_(chu, { bang: 'luong_link', dong: {} }).ok, false);
  assert.strictEqual(c.suaDong_(chu, { bang: 'luong_link', ma: 'x', moi: {} }).ok, false);
});

test('đi qua doPost không cần token; tên hàm / biến của 13_luong.js không trùng file khác', () => {
  const e = moiTruong();
  const out = JSON.parse(e.ctx.doPost({ postData: { contents: JSON.stringify({ loai: 'luong_xem', nv_id: 'NV-TEST1', pin: PIN.t1 }) } }).noiDung);
  assert.strictEqual(out.ok, true); assert.strictEqual(out.thang.length, 4);
  const sai = JSON.parse(e.ctx.doPost({ postData: { contents: JSON.stringify({ loai: 'luong_xem', nv_id: 'NV-TEST1', pin: '0000', token: 'rac' }) } }).noiDung);
  assert.strictEqual(sai.loi, LOI_SAI);
  const ten = (src) => (src.match(/^(?:function\s+|var\s+|const\s+|let\s+)([A-Za-z0-9_$]+)/gm) || []).map((s) => s.replace(/^\w+\s+/, ''));
  const cua = ten(fs.readFileSync(path.join(GAS, '13_luong.js'), 'utf8'));
  assert.ok(cua.length >= 8);
  fs.readdirSync(GAS).filter((f) => /^\d+_.*\.js$/.test(f) && f !== '13_luong.js').forEach((f) => {
    const kia = ten(fs.readFileSync(path.join(GAS, f), 'utf8'));
    cua.forEach((n) => assert.ok(kia.indexOf(n) < 0, n + ' trùng với ' + f));
  });
});

test('taoBangLuongLink: tạo tab + tiêu đề, chạy lại không đổi, giữ dòng dữ liệu, cảnh báo nếu tiêu đề lạ', () => {
  const e = moiTruong(); delete e.kho[e.ctx.ONE.SO.NT6 + '|luong_link'];
  assert.strictEqual(e.tab('NT6', 'luong_link'), null);
  e.ctx.taoBangLuongLink();
  const s = e.tab('NT6', 'luong_link');
  assert.deepStrictEqual(s.rows, [['thang', 'nv_id', 'ten', 'link_drive', 'tao_luc']]);
  assert.ok(s.vung.indexOf('A:E:@') >= 0, 'NGUYÊN cột A:E phải để dạng chữ (cả dòng thêm sau; 2026-12 không thành ngày)');
  assert.deepStrictEqual(s.dinhDang, [], 'không đặt định dạng theo số dòng hiện có');
  e.ctx.taoBangLuongLink();
  assert.strictEqual(s.rows.length, 1);
  s.rows.push(['2026-12', 'NV-TEST1', 'Mot', 'https://drive.google.com/file/d/FAKE-X/view', '']);
  assert.ok(/1 dòng dữ liệu/.test(e.ctx.taoBangLuongLink()));
  assert.strictEqual(s.rows.length, 2); assert.strictEqual(s.rows[1][3], 'https://drive.google.com/file/d/FAKE-X/view');
  s.rows[0][0] = 'khac';
  assert.ok(/CẢNH BÁO/.test(e.ctx.taoBangLuongLink()));
});

test('chưa có tab luong_link thì xem lương trả danh sách rỗng (không lỗi)', () => {
  const e = moiTruong(); delete e.kho[e.ctx.ONE.SO.NT6 + '|luong_link'];
  const r = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.strictEqual(r.ok, true); assert.deepStrictEqual(r.thang, []);
});

let hong = 0;
for (const [ten, f] of tests) {
  try { f(); console.log('  dat  ' + ten); } catch (err) { hong++; console.log('  LOI  ' + ten + '\n       ' + String(err && err.stack || err).split('\n').slice(0, 30).join('\n       ')); }
}
console.log('\n' + (tests.length - hong) + '/' + tests.length + ' bài kiểm đạt');
process.exit(hong ? 1 : 0);
