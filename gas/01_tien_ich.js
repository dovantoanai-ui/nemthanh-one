/** Tiện ích chung. */
var _soCache = {};
function soMoi_(ma) { if (!_soCache[ma]) _soCache[ma] = SpreadsheetApp.openById(ONE.SO[ma]); return _soCache[ma]; }
var _cuCache = {};
function soCu_(ma) { if (!_cuCache[ma]) _cuCache[ma] = SpreadsheetApp.openById(ONE.CU[ma]); return _cuCache[ma]; } // CHỈ ĐỌC

/** "Gio cham (chuan)" → "gio_cham_chuan" ; "Mã NV" → "ma_nv" */
function slug_(s) {
  s = String(s == null ? '' : s).trim().toLowerCase();
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  return s.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}
function bo_dau_(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim(); }

function bayGio_() { return Utilities.formatDate(new Date(), ONE_TZ_(), "yyyy-MM-dd'T'HH:mm:ss"); }
function homNay_() { return Utilities.formatDate(new Date(), ONE_TZ_(), 'yyyy-MM-dd'); }
function ONE_TZ_() { return 'Asia/Ho_Chi_Minh'; }

/** Giá trị ô → chuỗi ngày ISO nếu là Date; số giữ nguyên. */
function giaTri_(v) {
  if (v instanceof Date) {
    if (v.getFullYear() < 1901) return Utilities.formatDate(v, ONE_TZ_(), 'HH:mm');
    var h = v.getHours() + v.getMinutes() + v.getSeconds();
    return Utilities.formatDate(v, ONE_TZ_(), h ? "yyyy-MM-dd'T'HH:mm:ss" : 'yyyy-MM-dd');
  }
  return v;
}

/** Chuẩn hóa ngày bất kỳ ("09/12/2026", Date, "2026-12-09") → "2026-12-09" hoặc ''. */
function ngayISO_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, ONE_TZ_(), 'yyyy-MM-dd');
  var s = String(v == null ? '' : v).trim();
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}

/** Lấy tab (tạo nếu chưa có) trong sổ mới. */
function tabMoi_(soMa, ten) {
  var ss = soMoi_(soMa);
  var sh = ss.getSheetByName(ten);
  if (!sh) sh = ss.insertSheet(ten);
  return sh;
}

/** Ghi đè cả bảng (tiêu đề + dữ liệu) vào tab sổ mới. */
function ghiBang_(soMa, ten, tieuDe, dong) {
  var t = Date.now(), ct = [];
  var lap = function (x) { ct.push(x + ' ' + ((Date.now() - t) / 1000).toFixed(1)); t = Date.now(); };
  var sh = tabMoi_(soMa, ten);
  var cot = tieuDe.length, n = dong.length + 1;
  sh.clearContents(); lap('xoa');
  if (sh.getMaxColumns() < cot) sh.insertColumnsAfter(sh.getMaxColumns(), cot - sh.getMaxColumns());
  if (sh.getMaxRows() < n) sh.insertRowsAfter(sh.getMaxRows(), n - sh.getMaxRows());
  lap('mo_rong');
  sh.getRange(1, 1, n, cot).setNumberFormat('@'); lap('dinh_dang'); // giữ nguyên chữ: không để Sheet tự đổi ngày/số (đọc lại nhanh hơn nhiều)
  var bang = [tieuDe].concat(dong.map(function (r) { var x = r.slice(0, cot).map(function (v) { return v == null ? '' : String(v); }); while (x.length < cot) x.push(''); return x; }));
  // ghi theo khối 20.000 dòng để tránh quá tải một lần gọi
  for (var i = 0; i < bang.length; i += 20000) {
    var khoi = bang.slice(i, i + 20000);
    sh.getRange(i + 1, 1, khoi.length, cot).setValues(khoi);
  }
  lap('ghi');
  // cắt dòng thừa (giữ sổ gọn, tránh chạm 10 triệu ô)
  var thua = sh.getMaxRows() - n;
  if (thua > 50) sh.deleteRows(n + 1, thua - 10);
  sh.setFrozenRows(1); lap('cat');
  if (typeof _CT !== 'undefined') _CT += ' [' + ten + ': ' + ct.join(', ') + ']';
  demMoi_(soMa + '.' + ten); delete _bangNho[soMa + '.' + ten];
  if (typeof _memoBang !== 'undefined') delete _memoBang[soMa + '.' + ten];
  return n - 1;
}

/** Bảng nhỏ đọc rất thường (mỗi yêu cầu): giữ trong bộ nhớ đệm theo phiên bản dữ liệu. */
var DEM_NHO = { 'NT1.nhan_vien': 1, 'NT1.san_pham': 1, 'NT1.phong_ban': 1, 'NT8.nguoi_dung': 1 };
var _bangNho = {};
/** Đọc tab sổ mới → mảng object theo tiêu đề. */
var _NHO_HET = false; // lượt tính sẵn (tinhSanLich): nhớ MỌI bảng trong lượt chạy, khỏi đọc lại Sheet cho từng NV (V-261221-08)
function docBang_(soMa, ten) {
  var k = soMa + '.' + ten;
  if (_NHO_HET && !DEM_NHO[k]) { if (!_bangNho[k]) _bangNho[k] = docBang0_(soMa, ten, k); return _bangNho[k]; }
  return docBang0_(soMa, ten, k);
}
function docBang0_(soMa, ten, k) {
  if (DEM_NHO[k]) {
    if (_bangNho[k]) return _bangNho[k];
    var kd = 'nho|' + k + '|' + demBan_(k), dem = demLay_(kd);
    if (!dem) { dem = docBangSheet_(soMa, ten); demGhi_(kd, dem, 21600); }
    return (_bangNho[k] = dem);
  }
  if (k === 'NT7.viec') return viecCuPhu_(docBangSheet_(soMa, ten)); // việc hệ cũ + thay đổi làm trên One (25_viec.js)
  return docBangSheet_(soMa, ten);
}
function docBangSheet_(soMa, ten) {
  var sh = soMoi_(soMa).getSheetByName(ten);
  if (!sh || sh.getLastRow() < 1) return [];
  var v = sh.getDataRange().getValues();
  var h = v.shift();
  return v.map(function (r) { var o = {}; for (var i = 0; i < h.length; i++) if (h[i]) { var x = r[i]; o[h[i]] = x instanceof Date ? giaTri_(x) : x; } return o; });
}

/** Ghi mảng object vào tab theo danh sách cột cố định. */
function ghiObj_(soMa, ten, cot, ds) {
  return ghiBang_(soMa, ten, cot, ds.map(function (o) { return cot.map(function (c) { return o[c] == null ? '' : o[c]; }); }));
}

function nhatKy_(ai, viec, bang, id, cu, moi) {
  var sh = tabMoi_('NT8', 'nhat_ky');
  if (sh.getLastRow() === 0) sh.appendRow(['luc', 'ai', 'viec', 'bang', 'id', 'gia_tri_cu', 'gia_tri_moi']);
  sh.appendRow([bayGio_(), ai || '', viec, bang || '', id || '', cu == null ? '' : JSON.stringify(cu), moi == null ? '' : JSON.stringify(moi)]);
}

function jsonOut_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Bộ nhớ đệm (CacheService) cho kết quả đã tính — chia khúc 90 KB, tối đa 6 giờ. */
function demLay_(k) {
  var c = CacheService.getScriptCache(), n = c.get(k + ':n'); if (!n) return null;
  var ks = []; for (var i = 0; i < Number(n); i++) ks.push(k + ':' + i);
  var m = c.getAll(ks), s = '';
  for (var j = 0; j < ks.length; j++) { if (m[ks[j]] == null) return null; s += m[ks[j]]; }
  try { return JSON.parse(s); } catch (e) { return null; }
}
function demGhi_(k, o, giay) {
  var s = JSON.stringify(o); if (s.length > 900000) return;
  var m = {}, n = 0; for (var i = 0; i < s.length; i += 90000) m[k + ':' + (n++)] = s.slice(i, i + 90000);
  m[k + ':n'] = String(n);
  try { CacheService.getScriptCache().putAll(m, giay || 600); } catch (e) {}
}
/** Đổi "phiên bản dữ liệu" của 1 bảng → mọi đệm cũ của bảng đó tự bỏ. */
function demBan_(tab) { return PropertiesService.getScriptProperties().getProperty('ONE_PB_' + tab) || '0'; }
/** Bọc 1 phép tính nặng bằng đệm (khóa gồm phiên bản hóa đơn + ngày) — lần mở sau trả ngay. */
function demBoc_(khoa, giay, fn) {
  var k = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa + '|' + homNay_() + '|' + demBan_('NT3.hoa_don_gan_day') + '|' + ONE.PHIEN_BAN));
  var dem = demLay_(k); if (dem) return dem;
  var kq = fn(); if (kq && kq.ok !== false && !kq.loi_so) demGhi_(k, kq, giay); return kq;
}
function demMoi_(tab) { PropertiesService.getScriptProperties().setProperty('ONE_PB_' + tab, String(Date.now())); }

/** Tiền 1 dòng hóa đơn — GIỐNG app cũ (van-don-sale 12_data_ngay): Giao = cột Thành tiền đầu (trống → SL × giá cửa hàng);
 *  Thu hồi = số âm đã điền (trừ vào doanh thu); Đổi / Tặng / Hủy = 0. */
function tienHD_(r) {
  var tt = bo_dau_(r.tinh_trang).replace(/\s+/g, '');
  if (tt.indexOf('thuhoi') >= 0) return Math.min(0, soTien_(r.thanh_tien));
  if (tt.indexOf('giao') < 0) return 0;
  var t = soTien_(r.thanh_tien); if (t > 0) return t;
  var sl = soTien_(r.so_luong), g = sl > 0 ? giaBan_(r.cua_hang, r.san_pham) : 0;
  return g > 0 ? sl * g : 0;
}
