/**
 * Kiểm thử mục Lương (gas/13_luong.js) — Node thuần, không thư viện. Chạy: node test/luong.test.js
 * Nạp NGUYÊN các file gas/*.js vào một vùng chạy riêng (vm) với đồ giả tối thiểu cho Apps Script
 * (SpreadsheetApp, CacheService, PropertiesService, LockService, Utilities, ContentService, đồng hồ giả).
 * KHÔNG gọi mạng, KHÔNG mở Sheet thật. Dữ liệu giả: tên NV-TEST*, PIN và link giả (FAKE-*).
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), assert = require('assert');
const GAS = path.join(__dirname, '..', 'gas');

const PIN = { t1: '4827', t2: '7391', chu: '6150', nghi: '2846', t6: '5903' };
const MUOI = 'muoi-gia';

class Sheet {
  constructor(rows) { this.rows = rows || []; this.dinhDang = []; }
  getLastRow() { return this.rows.length; }
  getMaxRows() { return Math.max(1000, this.rows.length); }
  getDataRange() { return { getValues: () => this.rows.map((r) => r.slice()) }; }
  appendRow(r) { this.rows.push(r.slice()); }
  setFrozenRows() {}
  getRange(r, c, nr, nc) {
    const s = this;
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
  const kho = {}, thuocTinh = {}, nho = new Map(); let demBam = 0, demNgu = 0;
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
      const t = new Date(d.getTime() + 7 * 3600e3), p = (n) => String(n).padStart(2, '0');
      const m = { yyyy: t.getUTCFullYear(), MM: p(t.getUTCMonth() + 1), dd: p(t.getUTCDate()), HH: p(t.getUTCHours()), mm: p(t.getUTCMinutes()), ss: p(t.getUTCSeconds()) };
      return fmt.replace(/'([^']*)'|yyyy|MM|dd|HH|mm|ss/g, (x, lit) => (lit !== undefined ? lit : String(m[x])));
    }
  };
  const ctx = vm.createContext({
    Date: NgayGia, Logger: { log() {} }, Utilities,
    SpreadsheetApp: { openById: (id) => ({ getSheetByName: (ten) => tab(id, ten, false), insertSheet: (ten) => tab(id, ten, true) }) },
    CacheService: { getScriptCache: () => dem },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in thuocTinh ? thuocTinh[k] : null), setProperty: (k, v) => { thuocTinh[k] = String(v); }, deleteProperty: (k) => { delete thuocTinh[k]; } }) },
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
    bayGio: () => bay,
    datTab: (ma, ten, tieuDe, dong) => { kho[ctx.ONE.SO[ma] + '|' + ten] = new Sheet([tieuDe].concat(dong)); },
    tab: (ma, ten) => kho[ctx.ONE.SO[ma] + '|' + ten] || null,
    goi: (p) => JSON.parse(JSON.stringify(ctx.xuLy_(Object.assign({ loai: 'luong_xem' }, p)))),
    nhatKy: () => { const s = env.tab('NT8', 'nhat_ky'); return s ? s.rows.slice(1) : []; }
  };
  // ---- dữ liệu giả ----
  const nv = (id, ten, vai, tt) => [id, ten, ten, vai, tt || 'dang_lam', 'giao-van', ''];
  env.datTab('NT1', 'nhan_vien', ['id', 'ten', 'ten_goi', 'vai', 'trang_thai', 'phong_ban', 'chuc_vu'], [
    nv('NV-TEST1', 'Mot', 'nv'), nv('NV-TEST2', 'Hai', 'nv'), nv('NV-TEST3', 'Chu Test', 'chu'), nv('NV-TEST4', 'Da Nghi', 'nv', 'nghi'),
    nv('NV-TEST5', 'Chua Co PIN', 'ql'), nv('NV-TEST6', 'Mot', 'nv') // TEST6 trùng TÊN với TEST1, khác nv_id
  ]);
  const nd = (id, pin, extra) => [id, ctx.bamPin_(pin, MUOI), MUOI, '', 'false', 0, extra || '', ''];
  env.datTab('NT8', 'nguoi_dung', ['nv_id', 'pin_bam', 'muoi', 'doi_luc', 'phai_doi', 'sai_lien', 'khoa_den', 'dang_nhap_cuoi'], [
    nd('NV-TEST1', PIN.t1), nd('NV-TEST2', PIN.t2), nd('NV-TEST3', PIN.chu), nd('NV-TEST4', PIN.nghi), nd('NV-TEST6', PIN.t6)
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
  assert.strictEqual(nam.ok, false); assert.ok(/15 phút/.test(nam.loi), 'lần sai thứ 5 báo khóa: ' + nam.loi);
  const bamTruoc = e.bam();
  const sau = e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 });
  assert.strictEqual(sau.ok, false); assert.ok(/Sai quá nhiều lần.*15 phút/.test(sau.loi), sau.loi);
  assert.strictEqual(sau.thang, undefined); assert.strictEqual(e.bam(), bamTruoc, 'đang khóa thì không băm / không kiểm PIN');
  e.phut(14);
  const con1 = e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 });
  assert.ok(/thử lại sau 1 phút/.test(con1.loi), con1.loi);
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
  assert.ok(/15 phút/.test(e.goi({ nv_id: 'NV-TEST1', pin: '0000' }).loi));
  for (let i = 0; i < 4; i++) e.goi({ nv_id: 'NV-MA', pin: '0000' });
  assert.ok(/15 phút/.test(e.goi({ nv_id: 'NV-MA', pin: '0000' }).loi), 'tên không có cũng khóa y như tên thật');
});

test('đang bị khóa ở màn đăng nhập (NT8.nguoi_dung.khoa_den) thì mục Lương cũng từ chối', () => {
  const e = moiTruong();
  const s = e.tab('NT8', 'nguoi_dung'); s.rows.find((r) => r[0] === 'NV-TEST1')[6] = e.bayGio() + 10 * 60000;
  const r = e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.strictEqual(r.ok, false); assert.ok(/10 phút/.test(r.loi), r.loi); assert.strictEqual(e.bam(), 0);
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
  assert.deepStrictEqual(r.ds_nguoi.map((x) => x.nv_id).sort(), ['NV-OTHER', 'NV-TEST1', 'NV-TEST2', 'NV-TEST6']);
  const toi = e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu });
  assert.strictEqual(toi.ok, true); assert.deepStrictEqual(toi.thang, []); assert.ok(Array.isArray(toi.ds_nguoi));
  assert.deepStrictEqual(e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu, xem_nv_id: 'NV-KHONG' }), { ok: false, loi: 'Không thấy người này.' });
});

test('nhật ký NT8.nhat_ky: có ok / sai / khoa / tu_choi, KHÔNG có PIN, KHÔNG có link, không có ô bắt đầu bằng "="', () => {
  const e = moiTruong();
  e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1 });                                  // ok
  e.goi({ nv_id: 'NV-TEST1', pin: '0000' });                                   // sai
  e.goi({ nv_id: 'NV-TEST1', pin: PIN.t1, xem_nv_id: 'NV-TEST2' });           // tu_choi
  e.goi({ nv_id: 'NV-TEST3', pin: PIN.chu, xem_nv_id: 'NV-TEST2' });          // ok (Chủ xem người khác)
  for (let i = 0; i < 5; i++) e.goi({ nv_id: 'NV-TEST2', pin: '0000' });      // sai ×5 → khóa
  e.goi({ nv_id: 'NV-TEST2', pin: PIN.t2 });                                   // khoa
  e.goi({ nv_id: '=HYPERLINK("http://x")', pin: '0000' });                     // chuỗi khách gõ: không được vào nhật ký
  const log = e.nhatKy();
  assert.ok(log.length >= 10);
  log.forEach((r) => assert.strictEqual(r[2], 'luong_xem'));
  const kq = new Set(log.map((r) => JSON.parse(r[6]).kq));
  ['ok', 'sai', 'khoa', 'tu_choi'].forEach((k) => assert.ok(kq.has(k), 'thiếu kết quả ' + k));
  const okChu = log.find((r) => r[1] === 'NV-TEST3');
  assert.strictEqual(okChu[4], 'NV-TEST2'); assert.deepStrictEqual(JSON.parse(okChu[6]), { kq: 'ok', so_thang: 1 });
  assert.deepStrictEqual(JSON.parse(log[0][6]), { kq: 'ok', so_thang: 4 });
  const toanBo = JSON.stringify(e.tab('NT8', 'nhat_ky').rows);
  Object.keys(PIN).forEach((k) => assert.ok(toanBo.indexOf(PIN[k]) < 0, 'nhật ký chứa PIN ' + k));
  ['drive.google.com', 'docs.google.com', 'FAKE', 'http'].forEach((x) => assert.ok(toanBo.indexOf(x) < 0, 'nhật ký chứa ' + x));
  e.tab('NT8', 'nhat_ky').rows.forEach((r) => r.forEach((c) => assert.ok(String(c)[0] !== '=', 'ô bắt đầu bằng "=": ' + c)));
  assert.ok(log.some((r) => r[1] === '?'), 'tên lạ ghi là "?"');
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
  assert.ok(s.dinhDang.indexOf('@') >= 0, 'cột phải để dạng chữ (2026-12 không thành ngày)');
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
  try { f(); console.log('  dat  ' + ten); } catch (err) { hong++; console.log('  LOI  ' + ten + '\n       ' + String(err && err.stack || err).split('\n').slice(0, 4).join('\n       ')); }
}
console.log('\n' + (tests.length - hong) + '/' + tests.length + ' bài kiểm đạt');
process.exit(hong ? 1 : 0);
