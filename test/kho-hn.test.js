/** Kiểm thử Nhập kho Hà Nội (gas/45_kho_hn.js, V-261226-19). Chạy: node test/kho-hn.test.js. Đồ giả hết, KHÔNG mở Sheet thật, không gọi mạng. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), GAS = path.join(__dirname, '..', 'gas');
const HD = ['inv_id', 'row_id', 'Ngay', 'Loai', 'Nhan vien / Nguoi giao', 'San pham', 'Tinh trang', 'Moi Cu', 'So luong', 'Kho', 'Ghi chu', 'Don gia', 'Thanh tien', 'Tong don', 'Ship', 'Ship owner', 'Thanh toan', 'Ten khach', 'SDT', 'dia_chi', 'sync_time'];
class Sheet {
  constructor(rows) { this.rows = rows || []; this.hong = -1; }
  getLastRow() { return this.rows.length; } getMaxRows() { return 1000; } getLastColumn() { return Math.max(0, ...this.rows.map((r) => r.length)); } setFrozenRows() {} insertRowsAfter() {}
  getDataRange() { return this.getRange(1, 1, this.rows.length, this.getLastColumn()); }
  appendRow(r) { if (this.hong === 0) throw new Error('đứt'); if (this.hong > 0) this.hong--; this.rows.push(r.slice()); }
  getRange(r, c, nr = 1, nc = 1) { const s = this, R = {
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (s.rows[r - 1 + i] || [])[c - 1 + j]; return v == null ? '' : v; })),
    getValue: () => R.getValues()[0][0], setValue: (v) => R.setValues([[v]]),
    setValues(v) { v.forEach((d, i) => { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; d.forEach((x, j) => (s.rows[r - 1 + i][c - 1 + j] = x)); }); return R; }, setNumberFormat: () => R, clearDataValidations: () => R }; return R; }
}
function moi(them) {
  const so = new Sheet([HD.slice()].concat(them || [])), tab = new Sheet(), gio = { t: Date.parse('2026-12-26T08:00:00Z') };
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(gio.t); } static now() { return gio.t; } }
  const Utilities = { getUuid: () => Math.random().toString(16).slice(2) + 'abcd', formatDate: (d, z, f) => { const t = new Date(d.getTime() + 7 * 3600e3).toISOString(); return f.replace(/'([^']*)'|yyyy|MM|dd|HH|mm|ss/g, (x, l) => (l !== undefined ? l : { yyyy: t.slice(0, 4), MM: t.slice(5, 7), dd: t.slice(8, 10), HH: t.slice(11, 13), mm: t.slice(14, 16), ss: t.slice(17, 19) }[x])); } };
  const c = vm.createContext({ Date: D, Utilities, Logger: { log() {} }, SpreadsheetApp: { flush() {} }, LockService: { getUserLock: () => ({ tryLock: () => true, releaseLock() {} }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) } });
  fs.readdirSync(GAS).filter((f) => /^\d+_.*\.js$/.test(f)).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(GAS, f), 'utf8'), c, { filename: f }));
  c.slTab_ = () => so; c.tabMoi_ = () => tab; c.nhatKy_ = () => {}; c.demMoi_ = () => {};
  c.docBangSheet_ = () => tab.rows.slice(1).map((r) => Object.fromEntries(tab.rows[0].map((k, i) => [k, r[i]])));
  c.dsChon_ = () => ({ san_pham: ['SP-A', 'SP-B', 'SP-C'], nguoi_ct: ['Thắng', 'Quang', 'Đạt'].map((g) => ({ g })) });
  const kho = { id: 'K1', ten_goi: 'Quang', vai: 'nv', phong_ban: 'kho', khoi: 'Vận hành' };
  const ghi = (d, x) => c.khGhi_(kho, Object.assign({ dong: d, ma_su_kien: 'msk-' + Math.random() }, x)), ds = (n) => c.khDs_(kho, { ngay: n || '2026-12-26' });
  const dong = () => so.rows.slice(1).map((r) => [r[3], r[4], r[5], r[6], r[7], r[8], r[9]].join('|'));
  return { c, so, tab, gio, kho, ghi, ds, dong };
}
const GIAO = (so, k) => Object.assign({ ngay: '2026-12-26', kieu: 'giao', nguoi: 'Thắng', so }, k);
let dat = 0; const thu = (t, f) => { try { f(); dat++; console.log('✓ ' + t); } catch (e) { console.log('✗ ' + t + '\n  ' + e.message); process.exitCode = 1; } };

thu('Hàng giao: ghi đúng dạng dòng sổ cũ, có chuyến 2', () => { const m = moi(), k = m.ghi(GIAO([{ sp: 'SP-A', di1: 2000, di2: 150, ve_moi: 40, ve_cu: 800, thu: 30 }, { sp: 'SP-B', di1: 65 }])); assert(k.ok, k.loi);
  assert.deepEqual(m.dong(), ['HangGiao|Thắng|SP-A|Mang di|Moi|2000|', 'HangGiao|Thắng|SP-A|Mang di|Moi|150|', 'HangGiao|Thắng|SP-A|Mang ve|Moi|40|', 'HangGiao|Thắng|SP-A|Mang ve|Cu|800|', 'HangGiao|Thắng|SP-A|Thu hoi|Cu|30|', 'HangGiao|Thắng|SP-B|Mang di|Moi|65|']);
  assert.equal(new Set(m.so.rows.map((r) => r[1])).size, 7); assert.equal(m.so.rows[1][10], 'One: Quang nhập');
  assert.equal(JSON.stringify(m.ds().ds[0].so[0]), JSON.stringify({ sp: 'SP-A', di1: 2000, di2: 150, ve_moi: 40, ve_cu: 800, thu: 30 })); });
thu('Nhập, hủy, tặng: đúng tình trạng, mới/cũ, kho', () => { const m = moi(); [['nhap', 'Quang'], ['huy', 'Đạt'], ['tang', 'Đạt']].forEach(([kieu, nguoi]) => assert(m.ghi({ ngay: '2026-12-26', kieu, nguoi, so: [{ sp: 'SP-A', sl: 77 }] }).ok));
  assert.deepEqual(m.dong(), ['NhapXuat|Quang|SP-A|Nhap|Moi|77|Ha Noi', 'NhapXuat|Đạt|SP-A|Huy|Cu|77|Ha Noi', 'NhapXuat|Đạt|SP-A|Tang|Moi|77|Ha Noi']); });
thu('Chiều mở lại ghi mang về: chỉ thêm dòng thiếu, sửa đúng ô, bỏ SP về 0', () => { const m = moi(), a = m.ghi(GIAO([{ sp: 'SP-A', di1: 2000 }, { sp: 'SP-B', di1: 60 }])).phieu;
  const k = m.c.khGhi_(m.kho, { ma: a.ma, ky: a.ky, dong: { so: [{ sp: 'SP-A', di1: 1900, ve_cu: 800 }] } }); assert(k.ok, k.loi); assert.deepEqual(m.dong(), ['HangGiao|Thắng|SP-A|Mang di|Moi|1900|', 'HangGiao|Thắng|SP-B|Mang di|Moi|0|', 'HangGiao|Thắng|SP-A|Mang ve|Cu|800|']); assert.equal(new Set(m.so.rows.map((r) => r[1])).size, 4); });
thu('Bấm Lưu 2 lần cùng mã: không ghi đôi', () => { const m = moi(), x = { ma_su_kien: 'cung-ma-1' }; m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }]), x); const k = m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }]), x); assert(k.ok && k.lap_lai); assert.equal(m.dong().length, 1); });
thu('Đứt giữa chừng: báo dở, bấm lại ghi nốt đủ, không trùng', () => { const m = moi(), x = { ma_su_kien: 'dut-giua-1' }, d = GIAO([{ sp: 'SP-A', di1: 10, ve_cu: 5, thu: 2 }]); m.so.hong = 1; const a = m.ghi(d, x); assert(!a.ok && a.dang_do); assert(m.ds().ds[0].loi); m.so.hong = -1; assert(m.ghi(d, x).ok); assert.equal(m.dong().length, 3); assert.equal(m.ds().ds[0].so[0].thu, 2); });
thu('Đứt lúc sửa: lưu lại từ phiếu mở ra vẫn đủ', () => { const m = moi(), a = m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }])).phieu, p = { ma: a.ma, ky: a.ky, dong: { so: [{ sp: 'SP-A', di1: 12, ve_cu: 5, ve_moi: 1 }] } }; m.so.hong = 1; assert(m.c.khGhi_(m.kho, p).dang_do); m.so.hong = -1; assert(m.c.khGhi_(m.kho, p).ok); assert.equal(m.dong().length, 3); assert(!m.ds().ds[0].loi); });
thu('Người đã có phiếu One trong ngày: chặn phiếu thứ hai', () => { const m = moi(); m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }])); const k = m.ghi(GIAO([{ sp: 'SP-B', di1: 1 }]), { van_luu: true }); assert(!k.ok && k.co_phieu); assert.equal(m.dong().length, 1); });
const CU = [['17-a', '17-a_0', '2026-12-26', 'HangGiao', 'Thang', 'SP-A', 'Mang di', 'Moi', 2000], ['17-a', '17-a_0', '2026-12-26', 'HangGiao', 'Thang', 'SP-A', 'Mang di', 'Moi', 2000]];
thu('Đã có phiếu ở app cũ: hỏi lại; dòng trùng row_id chỉ đếm 1 lần; phiếu cũ chỉ xem', () => { const m = moi(CU), k = m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }])); assert(!k.ok && k.hoi); const d = m.ds().ds[0]; assert(!d.one && !d.duoc_sua && d.so[0].di1 === 2000 && !d.so[0].di2); assert(!m.c.khGhi_(m.kho, { ma: '17-a', ky: '', dong: { so: [{ sp: 'SP-A', di1: 1 }] } }).ok); assert(m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }]), { van_luu: true }).ok); });
thu('Phiếu nhập giống hệt: hỏi lại; khác số thì cho', () => { const m = moi(), d = (sl) => ({ ngay: '2026-12-26', kieu: 'nhap', nguoi: 'Quang', so: [{ sp: 'SP-A', sl }] }); assert(m.ghi(d(5)).ok); assert(m.ghi(d(5)).hoi); assert(m.ghi(d(6)).ok); });
thu('Sổ bị người khác sửa sau khi mở phiếu: không đè', () => { const m = moi(), a = m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }])).phieu; m.so.rows[1][8] = 12; const k = m.c.khGhi_(m.kho, { ma: a.ma, ky: a.ky, dong: { so: [{ sp: 'SP-A', di1: 11 }] } }); assert(!k.ok && /mở lại/.test(k.loi)); assert.equal(m.so.rows[1][8], 12); assert.equal(m.ds().ds[0].so[0].di1, 12); });
thu('Quản lý đổi mới/cũ ở Kho lệch: 2 dòng cùng ô vẫn cộng đúng, sửa tiếp được', () => { const m = moi(), a = m.ghi(GIAO([{ sp: 'SP-A', di1: 10, ve_moi: 3, ve_cu: 4 }])).phieu; m.so.rows[2][7] = 'Cu'; const d = m.ds().ds[0]; assert.equal(d.so[0].ve_cu, 7); assert(m.c.khGhi_(m.kho, { ma: a.ma, ky: d.ky, dong: { so: [{ sp: 'SP-A', di1: 10, ve_cu: 6 }] } }).ok); assert.equal(m.ds().ds[0].so[0].ve_cu, 6); });
thu('Hủy: số về 0, ghi chú có tên, không sửa được nữa, nhập lại được', () => { const m = moi(), a = m.ghi(GIAO([{ sp: 'SP-A', di1: 10, thu: 1 }])).phieu; assert(m.c.khHuy_(m.kho, { ma: a.ma }).ok); assert(m.so.rows.slice(1).every((r) => r[8] === 0)); assert(/ĐÃ HỦY bởi Quang/.test(m.so.rows[1][10])); assert.equal(m.ds().ds[0].huy, 'Quang'); assert(!m.c.khGhi_(m.kho, { ma: a.ma, ky: '', dong: { so: [{ sp: 'SP-A', di1: 1 }] } }).ok); assert(m.ghi(GIAO([{ sp: 'SP-A', di1: 9 }])).ok); });
thu('Quyền: kho sửa trong ngày, hôm sau chỉ quản lý; kho Thanh Hóa, giao vận không vào; kế toán chỉ xem', () => { const m = moi(), a = m.ghi(GIAO([{ sp: 'SP-A', di1: 10 }])).phieu, p = { ma: a.ma, ky: a.ky, dong: { so: [{ sp: 'SP-A', di1: 8 }] } }, nv = (o) => Object.assign({ id: 'X', ten_goi: 'X', vai: 'nv', khoi: 'Vận hành' }, o); m.gio.t += 86400e3;
  assert(!m.c.khGhi_(m.kho, p).ok); assert(m.c.khGhi_(nv({ vai: 'ql', phong_ban: 'kho' }), p).ok); ['Sản xuất'].forEach((khoi) => assert(!m.c.khDs_(nv({ khoi, phong_ban: 'kho' }), {}).ok)); assert(!m.c.khDs_(nv({ phong_ban: 'giao-van' }), {}).ok);
  const kt = nv({ phong_ban: 'ke-toan' }); assert(m.c.khDs_(kt, {}).ok && !m.c.khDs_(kt, {}).ghi); assert(!m.c.khGhi_(kt, p).ok); });
thu('Từ chối số sai: SP lạ, âm, chữ, ngày mai, quá cũ, phiếu rỗng, 2 dòng cùng SP, người lạ', () => { const m = moi(); [GIAO([{ sp: 'LẠ', di1: 1 }]), GIAO([{ sp: 'SP-A', di1: -1 }]), GIAO([{ sp: 'SP-A', di1: 'abc' }]), GIAO([{ sp: 'SP-A', di1: 1 }], { ngay: '2026-12-27' }), GIAO([{ sp: 'SP-A', di1: 1 }], { ngay: '2026-10-01' }), GIAO([{ sp: 'SP-A' }]), GIAO([{ sp: 'SP-A', di1: 1 }, { sp: 'SP-A', ve_cu: 1 }]), GIAO([{ sp: 'SP-A', di1: 1 }], { nguoi: 'Lạ' })].forEach((d, i) => assert(!m.ghi(d).ok, 'ca ' + i)); assert.equal(m.dong().length, 0); });
console.log(dat + ' đạt');
