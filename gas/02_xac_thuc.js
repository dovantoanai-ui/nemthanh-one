/**
 * Đăng nhập: chọn tên + PIN cá nhân. PIN băm SHA-256 lặp + muối, lưu NT8.nguoi_dung (sổ chỉ chủ sở hữu xem).
 * Token = base64(payload).base64(HMAC) — khóa HMAC tự sinh, chỉ nằm trong Script Properties.
 */
var COT_ND = ['nv_id', 'pin_bam', 'muoi', 'doi_luc', 'phai_doi', 'sai_lien', 'khoa_den', 'dang_nhap_cuoi', 'tu_doi'];

function khoaKy_() {
  var p = PropertiesService.getScriptProperties();
  var k = p.getProperty('ONE_KHOA_KY');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('ONE_KHOA_KY', k); }
  return k;
}
function b64_(bytesOrStr) { return Utilities.base64EncodeWebSafe(bytesOrStr).replace(/=+$/, ''); }
function bamPin_(pin, muoi) {
  var s = muoi + ':' + pin;
  var d;
  for (var i = 0; i < 300; i++) { d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s); s = b64_(d) + muoi; }
  return b64_(d);
}
function taoToken_(nv, chuId, ghiDen) { // chuId: Chủ đang xem thay nhân viên này (phiên chỉ xem); ghiDen: được thao tác thay tới lúc này (ms)
  // Phiên thường 30 ngày, gắn dấu PIN (v): đổi / đặt lại PIN là phiên cũ mất hiệu lực. Xem thay: 12 giờ.
  var o = { n: nv.id, e: Date.now() + (chuId ? ONE.XEM_THAY_GIO : ONE.PHIEN_GIO) * 3600 * 1000 };
  if (chuId) { o.x = chuId; if (ghiDen) o.w = ghiDen; } else o.v = dauPin_(nv.id);
  var pl = JSON.stringify(o);
  var sig = Utilities.computeHmacSha256Signature(pl, khoaKy_());
  return b64_(pl) + '.' + b64_(sig);
}
/** Trả nhân viên (object nhan_vien) hoặc null. */
function kiemToken_(tok) {
  if (!tok || tok.indexOf('.') < 0) return null;
  var a = tok.split('.');
  var pl;
  try { pl = Utilities.newBlob(Utilities.base64DecodeWebSafe(a[0] + '==='.slice((a[0].length + 3) % 4))).getDataAsString(); } catch (e) { return null; }
  var sig = b64_(Utilities.computeHmacSha256Signature(pl, khoaKy_()));
  if (sig !== a[1]) return null;
  var o = JSON.parse(pl);
  if (!o.e || o.e < Date.now()) return null;
  if (o.v && o.v !== dauPin_(o.n)) return null;
  var nv = timNV_(o.n);
  if (!nv || nv.trang_thai === 'nghi') return null;
  if (o.x) { var chu = timNV_(o.x); if (!chu || chu.vai !== 'chu') return null; nv = JSON.parse(JSON.stringify(nv)); nv._xem_thay = o.x; if (o.w > Date.now()) nv._ghi_den = o.w; }
  return nv;
}

function docND_() { return docBang_('NT8', 'nguoi_dung'); }
function ghiND_(ds) { ghiObj_('NT8', 'nguoi_dung', COT_ND, ds); }
/** 8 ký tự đầu mã băm PIN hiện tại — gắn vào token để đổi PIN là phiên cũ hết hiệu lực. */
function dauPin_(nvId) { var r = docND_().filter(function (x) { return x.nv_id === nvId; })[0]; return String((r && r.pin_bam) || '').slice(0, 8); }
/** Ghi riêng 1 dòng (đăng nhập) thay vì ghi lại cả bảng; tiêu đề lệch thì ghi cả bảng như cũ. */
function ghiDongND_(ds, r) {
  var i = ds.indexOf(r), sh = soMoi_('NT8').getSheetByName('nguoi_dung');
  if (i < 0 || !sh || sh.getRange(1, 1, 1, COT_ND.length).getValues()[0].join('|') !== COT_ND.join('|')) return ghiND_(ds);
  sh.getRange(i + 2, 1, 1, COT_ND.length).setValues([COT_ND.map(function (c) { return r[c] == null ? '' : String(r[c]); })]);
  demMoi_('NT8.nguoi_dung'); delete _bangNho['NT8.nguoi_dung'];
  if (typeof _memoBang !== 'undefined') delete _memoBang['NT8.nguoi_dung'];
}

/** Danh sách tên cho màn đăng nhập (chỉ tên + phòng ban, không gì khác). */
function dsDangNhap_() {
  var nd = {}; docND_().forEach(function (x) { if (x.pin_bam) nd[x.nv_id] = 1; });
  return docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc'; })
    .map(function (x) { return { id: x.id, ten: x.ten_goi || x.ten, ten_day: x.ten || x.ten_goi, chuc_vu: x.chuc_vu || '', phong_ban: x.phong_ban, co_pin: !!nd[x.id] }; })
    .sort(function (a, b) { var t = function (s) { return String(s).trim().split(/\s+/).pop(); }; return t(a.ten_day).localeCompare(t(b.ten_day), 'vi') || String(a.ten_day).localeCompare(String(b.ten_day), 'vi'); });
}

function dangNhap_(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var ds = docND_(), now = Date.now();
    var r = ds.filter(function (x) { return x.nv_id === p.nv_id; })[0];
    if (!r || !r.pin_bam) return { ok: false, loi: 'Chưa có PIN. Nhờ anh Toàn đặt PIN ở Danh mục.' };
    if (r.khoa_den && Number(r.khoa_den) > now) return { ok: false, loi: 'Sai quá nhiều lần, thử lại sau ' + Math.ceil((Number(r.khoa_den) - now) / 60000) + ' phút.' };
    if (bamPin_(String(p.pin || ''), r.muoi) !== r.pin_bam) {
      r.sai_lien = Number(r.sai_lien || 0) + 1;
      if (r.sai_lien >= ONE.SAI_TOI_DA) { r.khoa_den = now + ONE.KHOA_PHUT * 60000; r.sai_lien = 0; }
      ghiDongND_(ds, r); Utilities.sleep(600);
      return { ok: false, loi: 'PIN không đúng.' };
    }
    r.sai_lien = 0; r.khoa_den = ''; r.dang_nhap_cuoi = bayGio_(); ghiDongND_(ds, r);
    var nv = timNV_(p.nv_id);
    if (!nv || nv.trang_thai === 'nghi') return { ok: false, loi: 'Tài khoản đã ngừng.' };
    nhatKyDN_(nv.id, 'dang_nhap');
    return { ok: true, token: taoToken_(nv), toi: hoSo_(nv), phong_ban: pbCua_(nv), phai_doi: String(r.phai_doi) === 'true' || r.phai_doi === true };
  } finally { lock.releaseLock(); }
}

function datPin_(nvId, pin, phaiDoi, ai) {
  if (!/^\d{4,6}$/.test(String(pin))) return { ok: false, loi: 'PIN phải 4–6 chữ số.' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var ds = docND_();
    var r = ds.filter(function (x) { return x.nv_id === nvId; })[0];
    if (!r) { r = { nv_id: nvId }; ds.push(r); }
    r.muoi = Utilities.getUuid(); r.pin_bam = bamPin_(String(pin), r.muoi);
    r.doi_luc = bayGio_(); r.phai_doi = !!phaiDoi; r.sai_lien = 0; r.khoa_den = ''; r.tu_doi = ai === nvId && !/^(\d)\1+$/.test(String(pin)) ? 'true' : ''; // PIN một số lặp lại (PIN chung) không tính là PIN riêng
    ghiND_(ds);
    nhatKy_(ai, phaiDoi ? 'dat_lai_pin' : 'doi_pin', 'NT8.nguoi_dung', nvId, null, null);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function nhatKyDN_(nvId, viec) {
  var sh = tabMoi_('NT8', 'nhat_ky_dang_nhap');
  if (sh.getLastRow() === 0) sh.appendRow(['luc', 'nv_id', 'viec']);
  sh.appendRow([bayGio_(), nvId, viec]);
}

/**
 * KHỞI TẠO CHỦ — anh chạy hàm này 1 lần trong trình sửa Apps Script (Chạy → taoMaKhoiTao).
 * Mã hiện ở Nhật ký thực thi, dùng 1 lần trong 24 giờ ở màn "Khởi tạo" của app.
 */
function taoMaKhoiTao() {
  var ma = String(Math.floor(100000 + Math.random() * 900000)) + '-' + Utilities.getUuid().slice(0, 4);
  var p = PropertiesService.getScriptProperties();
  p.setProperty('ONE_KHOI_TAO', JSON.stringify({ bam: bamPin_(ma, 'khoi-tao'), het: Date.now() + 24 * 3600 * 1000 }));
  Logger.log('MÃ KHỞI TẠO (dùng 1 lần, 24 giờ): ' + ma);
}
function khoiTao_(p) {
  var pr = PropertiesService.getScriptProperties();
  var k = pr.getProperty('ONE_KHOI_TAO');
  if (!k) return { ok: false, loi: 'Chưa có mã khởi tạo. Chạy hàm taoMaKhoiTao trong Apps Script.' };
  k = JSON.parse(k);
  if (k.het < Date.now() || bamPin_(String(p.ma || '').trim(), 'khoi-tao') !== k.bam) { Utilities.sleep(800); return { ok: false, loi: 'Mã khởi tạo sai hoặc hết hạn.' }; }
  var nv = timNV_(p.nv_id);
  if (!nv) return { ok: false, loi: 'Không thấy nhân viên.' };
  var r = datPin_(nv.id, p.pin, false, nv.id);
  if (!r.ok) return r;
  suaNV_(nv.id, { vai: 'chu', phong_ban: 'dieu-hanh,kinh-doanh,giao-van,kho,ke-toan,cskh' }, nv.id);
  pr.deleteProperty('ONE_KHOI_TAO');
  return dangNhap_({ nv_id: nv.id, pin: p.pin });
}
