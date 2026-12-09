/**
 * Kiểm thử mục Lương (gas/13_luong.js) — Node thuần, không thư viện. Chạy: node test/luong.test.js
 * Nạp NGUYÊN các file gas/*.js vào một vùng chạy riêng (vm) với đồ giả tối thiểu cho Apps Script
 * (SpreadsheetApp, CacheService, PropertiesService, LockService, Utilities, ContentService, đồng hồ giả).
 * KHÔNG gọi mạng, KHÔNG mở Sheet thật. Dữ liệu giả: tên NV-TEST*, PIN và link giả (FAKE-*).
 * Mô hình: ai đăng nhập (token) thì xem cuống lương của người đó — không hỏi PIN lần nữa (anh chốt 09/12/2026).
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), assert = require('assert');
const GAS = path.join(__dirname, '..', 'gas');

const PIN = { t1: '4827', t2: '739104', chu: '615038', nghi: '284653', t6: '590321' };
const MUOI = 'muoi-gia';

class Sheet {
  constructor(rows) { this.rows = rows || []; this.dinhDang = []; this.vung = []; }
  getLastRow() { return this.rows.length; }
  getMaxRows() { return Math.max(1000, this.rows.length); }
  getDataRange() { return { getValues: () => this.rows.map((r) => r.slice()) }; }
  appendRow(r) { this.rows.push(r.slice()); }
  setFrozenRows() {}
  clearContents() { this.rows = []; }                       // đăng nhập ghi lại NT8.nguoi_dung (ghiBang_)
  getMaxColumns() { return 26; }
  insertColumnsAfter() {}
  insertRowsAfter() {}
  deleteRows() {}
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
  const kho = {}, thuocTinh = {}, nho = new Map(); let muiGio = 'Asia/Ho_Chi_Minh'; const nhatLog = [];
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
  const ky = (b) => Array.from(b, (v) => (v > 127 ? v - 256 : v));
  const Utilities = {
    DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' },
    computeDigest: (alg, s) => ky(crypto.createHash(alg).update(String(s), 'utf8').digest()),
    computeHmacSha256Signature: (s, khoa) => ky(crypto.createHmac('sha256', String(khoa)).update(String(s), 'utf8').digest()),
    base64EncodeWebSafe: b64,
    base64DecodeWebSafe: (s) => ky(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')),
    newBlob: (bytes) => ({ getDataAsString: () => Buffer.from(bytes.map((b) => b & 255)).toString('utf8') }),
    getUuid: () => crypto.randomUUID(),
    sleep: () => {},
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
      getProperty: (k) => (k in thuocTinh ? thuocTinh[k] : null),
      setProperty: (k, v) => { thuocTinh[k] = String(v); },
      deleteProperty: (k) => { delete thuocTinh[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: (s) => ({ noiDung: s, setMimeType() { return this; } }) }
  });
  fs.readdirSync(GAS).filter((f) => /^\d+_.*\.js$/.test(f)).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(GAS, f), 'utf8'), ctx, { filename: f }));

  const env = {
    ctx, kho,
    phut: (n) => { bay += n * 60000; },
    giay: (n) => { bay += n * 1000; },
    gio: (n) => { bay += n * 3600000; },
    datMuiGio: (tz) => { muiGio = tz; },
    nhatLog,
    datTab: (ma, ten, tieuDe, dong) => { kho[ctx.ONE.SO[ma] + '|' + ten] = new Sheet([tieuDe].concat(dong)); },
    tab: (ma, ten) => kho[ctx.ONE.SO[ma] + '|' + ten] || null,
    tok: (id) => ctx.taoToken_(ctx.timNV_(id)),                                                    // phiên đăng nhập của người này
    goi: (id, p) => JSON.parse(JSON.stringify(ctx.xuLy_(Object.assign({ loai: 'luong_cua_toi', token: env.tok(id) }, p)))),
    thuan: (p) => JSON.parse(JSON.stringify(ctx.xuLy_(p))),                                       // đúng như khách gửi (token do test tự đặt)
    nhatKy: () => { const s = env.tab('NT8', 'nhat_ky'); return s ? s.rows.slice(1) : []; }
  };
  // ---- dữ liệu giả ----
  const nv = (id, ten, vai, tt) => [id, ten, ten, vai, tt === undefined ? 'dang_lam' : tt, 'giao-van', ''];
  env.datTab('NT1', 'nhan_vien', ['id', 'ten', 'ten_goi', 'vai', 'trang_thai', 'phong_ban', 'chuc_vu'], [
    nv('NV-TEST1', 'Mot', 'nv'), nv('NV-TEST2', 'Hai', 'nv'), nv('NV-TEST3', 'Chu Test', 'chu'), nv('NV-TEST4', 'Da Nghi', 'nv', 'nghi'),
    nv('NV-TEST5', 'Quan Ly', 'ql'), nv('NV-TEST6', 'Mot', 'nv'), // TEST6 trùng TÊN với TEST1, khác nv_id
    nv('NV-TEST7', 'Mat Nguon', 'nv', 'mat_nguon'), nv('NV-TESTE', 'Trong Thai', 'nv', '')
  ]);
  const nd = (id, pin) => [id, ctx.bamPin_(pin, MUOI), MUOI, '', 'false', 0, '', ''];
  env.datTab('NT8', 'nguoi_dung', ['nv_id', 'pin_bam', 'muoi', 'doi_luc', 'phai_doi', 'sai_lien', 'khoa_den', 'dang_nhap_cuoi'], [
    nd('NV-TEST1', PIN.t1), nd('NV-TEST2', PIN.t2), nd('NV-TEST3', PIN.chu), nd('NV-TEST4', PIN.nghi), nd('NV-TEST6', PIN.t6)
  ]);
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
const CAN_DN = { ok: false, can_dang_nhap: true, loi: 'Phiên hết hạn, đăng nhập lại.' };

test('đăng nhập thật → token → đúng người, đúng các tháng hợp lệ, mới nhất trước, dòng nạp lại thắng', () => {
  const e = moiTruong();
  const dn = e.thuan({ loai: 'dang_nhap', nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.strictEqual(dn.ok, true, 'đăng nhập giả phải được: ' + JSON.stringify(dn));
  const r = e.thuan({ loai: 'luong_cua_toi', token: dn.token });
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
  const s = JSON.stringify(e.goi('NV-TEST1'));
  ['FAKE-HTTP', 'FAKE-EVIL', 'FAKE-SUB', 'FAKE-AT', 'javascript'].forEach((x) => assert.ok(s.indexOf(x) < 0, 'còn link ' + x));
  assert.ok(s.indexOf('docs.google.com/document/d/FAKE-DOCS') > 0, 'link docs.google.com hợp lệ phải được giữ');
  const f = (x) => e.ctx.luongLinkHopLe_(x);
  assert.ok(f('https://drive.google.com/x') && f('https://docs.google.com/x'));
  ['', null, 'https://drive.google.com/', 'https://drive.google.com/a b', 'https://drive.google.com/a"onclick=1', 'HTTP://drive.google.com/x', 'ftp://drive.google.com/x', '//drive.google.com/x'].forEach((x) => assert.ok(!f(x), 'phải loại: ' + x));
});

test('khớp bằng nv_id, KHÔNG khớp bằng tên (hai người cùng tên "Mot")', () => {
  const e = moiTruong();
  const r6 = e.goi('NV-TEST6');
  assert.deepStrictEqual(r6.thang.map((t) => t.link), ['https://drive.google.com/file/d/FAKE-6-DEC/view']);
  const r1 = e.goi('NV-TEST1');
  assert.ok(JSON.stringify(r1).indexOf('FAKE-6') < 0 && JSON.stringify(r1).indexOf('OTHER') < 0);
});

test('không có phiên: không token / token rác / chữ ký bị sửa / hết hạn 12 giờ / người đã nghỉ → bắt đăng nhập lại, không trả gì', () => {
  const e = moiTruong();
  assert.deepStrictEqual(e.thuan({ loai: 'luong_cua_toi' }), CAN_DN);
  assert.deepStrictEqual(e.thuan({ loai: 'luong_cua_toi', token: 'rac' }), CAN_DN);
  const t = e.tok('NV-TEST1'), [pl, sig] = t.split('.');
  assert.deepStrictEqual(e.thuan({ loai: 'luong_cua_toi', token: pl + '.' + sig.slice(0, -2) + (sig.endsWith('AA') ? 'BB' : 'AA') }), CAN_DN, 'chữ ký bị sửa');
  assert.deepStrictEqual(e.thuan({ loai: 'luong_cua_toi', token: e.tok('NV-TEST4') }), CAN_DN, 'người đã nghỉ');
  assert.strictEqual(e.thuan({ loai: 'luong_cua_toi', token: t }).ok, true);
  e.gio(13);
  assert.deepStrictEqual(e.thuan({ loai: 'luong_cua_toi', token: t }), CAN_DN, 'quá 12 giờ');
});

test('đường cũ luong_xem (nv_id + PIN, không token) đã gỡ: không còn cách xem lương mà không đăng nhập', () => {
  const e = moiTruong();
  const r = e.thuan({ loai: 'luong_xem', nv_id: 'NV-TEST1', pin: PIN.t1 });
  assert.deepStrictEqual(r, CAN_DN);
  assert.deepStrictEqual(e.thuan({ loai: 'luong_cua_toi', nv_id: 'NV-TEST1', pin: PIN.t1 }), CAN_DN, 'nv_id + PIN không thay được token');
});

test('người xem lấy từ TOKEN: nv_id / pin gửi kèm bị bỏ qua (không giả mạo được)', () => {
  const e = moiTruong();
  const r = e.goi('NV-TEST1', { nv_id: 'NV-TEST2', pin: PIN.t2, nguoi: 'NV-TEST2' });
  assert.deepStrictEqual(r.nguoi, { nv_id: 'NV-TEST1', ten: 'Mot' });
  assert.ok(JSON.stringify(r).indexOf('FAKE-2') < 0);
});

test('không-chủ xin xem_nv_id người khác bị từ chối (không rò dữ liệu); xin chính mình thì được; kiểu lạ không gây lỗi', () => {
  const e = moiTruong();
  assert.deepStrictEqual(e.goi('NV-TEST1', { xem_nv_id: 'NV-TEST2' }), { ok: false, loi: 'Chỉ xem được cuống lương của chính mình.' });
  assert.deepStrictEqual(e.goi('NV-TEST5', { xem_nv_id: 'NV-TEST2' }), { ok: false, loi: 'Chỉ xem được cuống lương của chính mình.' }, 'quản lý cũng chỉ xem của mình');
  assert.strictEqual(e.goi('NV-TEST1', { xem_nv_id: 'NV-TEST1' }).ok, true);
  assert.strictEqual(e.goi('NV-TEST1', { xem_nv_id: ['NV-TEST2'] }).ok, false);
  assert.strictEqual(e.goi('NV-TEST1', { xem_nv_id: { a: 1 } }).ok, false);
  assert.strictEqual(e.goi('NV-TEST1', { xem_nv_id: '' }).ok, true, 'rỗng = của mình');
});

test('Chủ xem được người khác và nhận ds_nguoi; xem người không có thì báo; mồ côi không liệt kê', () => {
  const e = moiTruong();
  const r = e.goi('NV-TEST3', { xem_nv_id: 'NV-TEST2' });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.nguoi, { nv_id: 'NV-TEST2', ten: 'Hai' });
  assert.deepStrictEqual(r.thang, [{ thang: '2026-12', link: 'https://drive.google.com/file/d/FAKE-2-DEC/view' }]);
  assert.deepStrictEqual(r.ds_nguoi.map((x) => x.nv_id).sort(), ['NV-TEST1', 'NV-TEST2', 'NV-TEST6'], 'nv_id mồ côi (NV-OTHER) không được liệt kê');
  const toi = e.goi('NV-TEST3');
  assert.strictEqual(toi.ok, true); assert.deepStrictEqual(toi.nguoi, { nv_id: 'NV-TEST3', ten: 'Chu Test' }); assert.deepStrictEqual(toi.thang, []); assert.ok(Array.isArray(toi.ds_nguoi));
  assert.deepStrictEqual(e.goi('NV-TEST3', { xem_nv_id: 'NV-KHONG' }), { ok: false, loi: 'Không thấy người này.', khong_thay: true });
  assert.deepStrictEqual(e.goi('NV-TEST3', { xem_nv_id: 'NV-OTHER' }), { ok: false, loi: 'Không thấy người này.', khong_thay: true }, 'mồ côi chọn thẳng cũng chỉ báo lỗi');
});

test('trạng thái: chỉ "dang_lam" xem được; mat_nguon / trống bị chặn kèm lý do rõ (đã đăng nhập nên nói được)', () => {
  const e = moiTruong();
  assert.strictEqual(e.goi('NV-TEST1').ok, true);
  const mn = e.goi('NV-TEST7'), tr = e.goi('NV-TESTE');
  [mn, tr].forEach((r) => { assert.strictEqual(r.ok, false); assert.ok(/đang làm/.test(r.loi)); assert.strictEqual(r.thang, undefined); });
});

test('nhật ký: ghi ok + tu_choi (không ghi link / PIN / token); lặp y hệt trong 60 giây = 1 dòng; qua 60 giây ghi lại', () => {
  const e = moiTruong();
  e.goi('NV-TEST1'); e.goi('NV-TEST1');
  e.goi('NV-TEST1', { xem_nv_id: 'NV-TEST2' });
  e.goi('NV-TEST3', { xem_nv_id: 'NV-TEST2' });
  e.goi('NV-TEST3', { xem_nv_id: 'NV-TEST6' });
  let log = e.nhatKy();
  assert.deepStrictEqual(log.map((r) => r[1] + ':' + JSON.parse(r[6]).kq), ['NV-TEST1:ok', 'NV-TEST1:tu_choi', 'NV-TEST3:ok', 'NV-TEST3:ok']);
  log.forEach((r) => assert.strictEqual(r[2], 'luong_xem'));
  assert.deepStrictEqual(JSON.parse(log[0][6]), { kq: 'ok', so_thang: 4 });
  assert.strictEqual(log[2][4], 'NV-TEST2'); assert.strictEqual(log[3][4], 'NV-TEST6');
  e.giay(61); e.goi('NV-TEST1');
  assert.strictEqual(e.nhatKy().length, 5, 'qua 60 giây thì ghi lại');
  const toanBo = JSON.stringify(e.tab('NT8', 'nhat_ky').rows);
  ['drive.google', 'FAKE', 'token'].concat(Object.keys(PIN).map((k) => PIN[k])).forEach((x) => assert.ok(toanBo.indexOf(x) < 0, 'nhật ký chứa ' + x));
});

test('lỗi ghi nhật ký không làm hỏng việc xem', () => {
  const e = moiTruong(); e.ctx.nhatKy_ = () => { throw new Error('nhật ký hỏng giả'); };
  assert.strictEqual(e.goi('NV-TEST1').ok, true);
});

test('tháng: ô tháng bị đổi thành NGÀY → đọc theo múi giờ CỦA SỔ (GMT+9 / GMT+7 / GMT-8 đều ra đúng "2027-01")', () => {
  [['Asia/Tokyo', Date.UTC(2026, 11, 31, 15)], ['Asia/Ho_Chi_Minh', Date.UTC(2026, 11, 31, 17)], ['America/Los_Angeles', Date.UTC(2027, 0, 1, 8)], ['UTC', Date.UTC(2027, 0, 1)]].forEach(([tz, ms]) => {
    const e = moiTruong(); e.datMuiGio(tz);
    e.tab('NT6', 'luong_link').rows.push([new e.ctx.Date(ms), 'NV-TEST2', 'Hai', 'https://drive.google.com/file/d/FAKE-2-JAN/view', '']); // 01/01/2027 nửa đêm theo múi giờ sổ
    const r = e.goi('NV-TEST2');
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

test('đi qua doPost cần token; tên hàm / biến của 13_luong.js không trùng file khác', () => {
  const e = moiTruong();
  const post = (o) => JSON.parse(e.ctx.doPost({ postData: { contents: JSON.stringify(o) } }).noiDung);
  const out = post({ loai: 'luong_cua_toi', token: e.tok('NV-TEST1') });
  assert.strictEqual(out.ok, true); assert.strictEqual(out.thang.length, 4);
  assert.deepStrictEqual(post({ loai: 'luong_cua_toi' }), CAN_DN);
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
  const r = e.goi('NV-TEST1');
  assert.strictEqual(r.ok, true); assert.deepStrictEqual(r.thang, []);
});

let hong = 0;
for (const [ten, f] of tests) {
  try { f(); console.log('  dat  ' + ten); } catch (err) { hong++; console.log('  LOI  ' + ten + '\n       ' + String(err && err.stack || err).split('\n').slice(0, 30).join('\n       ')); }
}
console.log('\n' + (tests.length - hong) + '/' + tests.length + ' bài kiểm đạt');
process.exit(hong ? 1 : 0);
