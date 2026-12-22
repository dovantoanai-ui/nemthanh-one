/**
 * VẬN ĐƠN HÔM NAY + "ĐÃ GIAO" + ghim vị trí về hệ cũ (V-261222-06 đợt 1; anh 22/12/2026: "bổ sung nốt chức năng còn thiếu rồi khóa" + "OK code").
 * Đọc / ghi qua ĐÚNG cửa app giao hàng cũ đang dùng (GET loai=don_giao · POST vandon_status, toa_do). Không ghi thẳng Sheet cũ, không sửa code hệ cũ.
 */
var VC_TT = ['Da giao', 'Khong giao', 'Chua giao'];

function vcGet_(q) {
  try {
    var r = UrlFetchApp.fetch(ONE.VDS_WEB + '?' + q, { muteHttpExceptions: true, followRedirects: true });
    return JSON.parse(r.getContentText());
  } catch (e) { return { ok: false, msg: 'Không đọc được vận đơn từ app cũ, thử lại sau ít phút.' }; }
}
function vcTen_(nv) { return nv.ten_goi || nv.ten; }

/** Trạng thái giao hôm nay: bảng chép từ hệ cũ (chậm ≤ 10 phút), rồi đè bằng lượt bấm trên One. Khóa: nv|cửa hàng. */
function vcTrangThai_(ngay) {
  var ra = {};
  var them = function (nv, ch, tt) { ra[bo_dau_(nv) + '|' + bo_dau_(ch)] = tt; };
  docBang_('NT3', 'trang_thai_giao').forEach(function (r) { if (ngayISO_(r.ngay) === ngay) them(r.nv, r.cua_hang, r.trang_thai); });
  docBangSheet_('NT3', 'giao_tt_one').forEach(function (r) { if (ngayISO_(r.ngay) === ngay) them(r.nv, r.cua_hang, r.trang_thai); });
  return ra;
}

function vdHomNay_(nv, p) {
  if (!coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var tatCa = !!p.tat_ca && (nv.vai === 'chu' || nv.vai === 'ql');
  var k = vcGet_('loai=don_giao&nv=' + encodeURIComponent(tatCa ? 'all' : vcTen_(nv)) + (p.moi ? '&refresh=1' : ''));
  if (!k.ok) return { ok: false, loi: k.msg || 'App cũ báo lỗi.' };
  var tt = vcTrangThai_(homNay_()), ds = [], viTri = {}, td = toaDoDangDung_(), chTheoTen = {};
  docBang_('NT1', 'cua_hang').forEach(function (r) { if (r.sieu_thi) chTheoTen[bo_dau_(r.sieu_thi)] = r.id; });
  (k.rows || []).forEach(function (r) {
    var khoa = bo_dau_(r.nvGiao) + '|' + bo_dau_(r.tenCH), x = viTri[khoa];
    if (x === undefined) {
      x = viTri[khoa] = ds.length;
      var chId = chTheoTen[bo_dau_(r.tenCH)] || '';
      ds.push({ cua_hang: r.tenCH, nv: r.nvGiao, quan: r.quan || '', dia_chi: r.diaChi || '', ghi_chu_ch: r.ghiChuCH || '', map: r.mapUrl || '',
        ch_id: chId, toa_do: td[chId] || '', gap: r.loaiGiao === 'gap', tt: tt[khoa] || 'Chua giao', sp: [] });
    }
    ds[x].gap = ds[x].gap || r.loaiGiao === 'gap';
    ds[x].sp.push({ sp: r.sanPham, sl: r.soLuong, ghi_chu: r.ghiChuSP || '', don: r.lyDo === 'order' });
  });
  return { ok: true, ngay: homNay_(), ds: ds, hoan: vdHoanDs_(nv, tatCa) };
}

function vdTrangThaiGhi_(nv, p) {
  if (!coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var ch = String(p.cua_hang || '').trim(), tt = String(p.tt || ''), quanLy = nv.vai === 'chu' || nv.vai === 'ql';
  if (!ch || VC_TT.indexOf(tt) < 0) return { ok: false, loi: 'Thiếu cửa hàng hoặc trạng thái.' };
  var ten = quanLy && p.nv ? String(p.nv).trim() : vcTen_(nv);
  if (!ten) return { ok: false, loi: 'Dòng này chưa có NV giao.' };
  var ngay = homNay_(), kq = hdcPost_({ loai: 'vandon_status', ngay: ngay, nv: ten, tenCH: ch, trangThai: tt });
  if (!kq.ok) return { ok: false, loi: 'Chưa ghi được sang app cũ: ' + (kq.msg || '') + '. Bấm lại.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = tabMoi_('NT3', 'giao_tt_one');
    if (sh.getLastRow() === 0) { sh.appendRow(['ngay', 'nv', 'cua_hang', 'trang_thai', 'luc', 'nguoi_bam']); sh.getRange(1, 1, sh.getMaxRows(), 6).setNumberFormat('@'); }
    sh.appendRow([ngay, ten, ch, tt, bayGio_(), vcTen_(nv)]); // thêm dòng, dòng sau đè dòng trước khi đọc
    demMoi_('NT3.giao_tt_one');
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/** Ghim xong trên One → gửi sang danh mục cũ. Hệ cũ không ghi đè vị trí đã có. */
function vcGhimCu_(nv, tenCH, toaDo, cach, saiSo) {
  var kq = hdcPost_({ loai: 'toa_do', tenCH: tenCH, toaDo: toaDo, nv: vcTen_(nv), nvLog: vcTen_(nv), cach: cach, saiSo: saiSo });
  return kq.ok ? '' : String(kq.msg || 'chưa ghi được sang app cũ').slice(0, 250);
}

/* ---------- CHẤM CÔNG → tab ChamCong cũ ---------- */
// Chấm trên One được duyệt (OK) thì gửi sang app cũ. Mã máy cố định theo người ('one-<id>') nên không vướng khóa máy bên cũ.
// Mã sự kiện 'ONE-<mã lượt>' để bên cũ chống ghi đôi, và để bảng công One bỏ dòng này khi đọc lại (14_cham_cong.js).
function ccGuiCu_(ma) {
  var p = PropertiesService.getScriptProperties(), k = 'ONE_CC_GUI|' + ma;
  if (!p.getProperty(k)) return { ok: true };
  var d = docBangSheet_('NT6', 'cham_cong_one').filter(function (r) { return r.ma === ma; })[0];
  if (!d) { p.deleteProperty(k); return { ok: true }; }
  var nv = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === d.nv_id; })[0];
  var anh = docBangSheet_('NT6', 'cham_cong_anh_one').filter(function (r) { return r.ma === ma; })[0];
  var td = String(d.toa_do || '').split(','), bam = Utilities.parseDate(String(d.luc).replace('T', ' '), ONE_TZ_(), 'yyyy-MM-dd HH:mm:ss').getTime();
  var kq = hdcPost_({ loai: 'cham_cong', kieu: d.kieu === 'Vao ca' ? 'vao' : 'ra', nv: nv ? vcTen_(nv) : d.nv, maMay: 'one-' + d.nv_id, maSuKien: 'ONE-' + ma,
    gioBam: bam, gioGui: Date.now(), lat: td[0] || '', lng: td[1] || '', saiSo: d.sai_so_m || '', anh: anh ? anh.anh : '', thietBi: 'NemThanh One' });
  if (!kq.ok) return { ok: false, loi: kq.msg || 'chưa ghi được sang app cũ' };
  p.deleteProperty(k);
  return { ok: true, kq_cu: kq.kq ? kq.kq.ketQua : '' };
}
function ccGuiCuQuet_() {
  var p = PropertiesService.getScriptProperties();
  p.getKeys().filter(function (k) { return k.indexOf('ONE_CC_GUI|') === 0; }).slice(0, 10).forEach(function (k) {
    if (Date.now() - Number(p.getProperty(k)) > 3 * 86400000) p.deleteProperty(k); // bên cũ không nhận giờ quá 3 ngày
    else ccGuiCu_(k.slice(11));
  });
}

/* ---------- VIỆC & ĐƠN ĐƯỢC ĐẨY (Telegram) của app giao hàng cũ ---------- */
function nvCu_(nv) {
  if (!coQuyenPB_(nv, 'giao-van') && !coQuyenPB_(nv, 'kinh-doanh')) return { ok: false, loi: 'Không có quyền.' };
  var k = vcGet_('loai=nhiem_vu&nv=' + encodeURIComponent(vcTen_(nv)));
  return k.ok ? { ok: true, viec: k.viec || [], don: k.don || [] } : { ok: false, loi: k.msg || 'App cũ báo lỗi.' };
}
function nvCuBam_(nv, p) {
  if (!coQuyenPB_(nv, 'giao-van') && !coQuyenPB_(nv, 'kinh-doanh')) return { ok: false, loi: 'Không có quyền.' };
  var lam = p.lam === 'xong' ? 'xong' : 'nhan';
  var k = vcGet_('loai=nhiem_vu_bam&ma=' + encodeURIComponent(String(p.ma || '')) + '&nv=' + encodeURIComponent(vcTen_(nv)) + '&lam=' + lam);
  return k.ok ? { ok: true, trang_thai: k.trangThai } : { ok: false, loi: k.msg || 'App cũ báo lỗi.' };
}

/* ---------- HOÃN GIAO (anh 22/12): cửa hàng còn hàng → ghi tồn, hẹn ngày quay lại, chụp kệ. NT3.hoan_giao_one ---------- */
var HOAN_COT = ['ma', 'luc', 'ngay', 'nv_id', 'nv', 'cua_hang', 'sl_ton', 'ngay_quay_lai', 'ghi_chu', 'tep_id', 'xong_luc'];
function vdHoanDs_(nv, tatCa) {
  var tu = ngayLui_(30);
  return docBangSheet_('NT3', 'hoan_giao_one').filter(function (r) { return !r.xong_luc && ngayISO_(r.ngay) >= tu && (tatCa || r.nv_id === nv.id); })
    .map(function (r) { return { ma: r.ma, ngay: ngayISO_(r.ngay), nv: r.nv, cua_hang: r.cua_hang, sl_ton: r.sl_ton, quay_lai: ngayISO_(r.ngay_quay_lai), ghi_chu: r.ghi_chu, tep_id: r.tep_id }; });
}
function vdHoan_(nv, p) {
  if (!coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var ch = String(p.cua_hang || '').trim().slice(0, 200), sl = Number(p.sl_ton), sau = Number(p.sau);
  if (!ch) return { ok: false, loi: 'Thiếu cửa hàng.' };
  if (p.sl_ton === '' || !(sl >= 0 && sl <= 100000)) return { ok: false, loi: 'Nhập số lượng còn tồn tại cửa hàng.' };
  if ([2, 3, 7].indexOf(sau) < 0) return { ok: false, loi: 'Chọn ngày quay lại.' };
  if (!(p.tep && p.tep.b64)) return { ok: false, loi: 'Cần chụp ảnh kệ hàng.' };
  var tep = bcLuuTep_(p.tep, nv); if (!tep.ok) return tep;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = tabMoi_('NT3', 'hoan_giao_one');
    if (sh.getLastRow() === 0) { sh.appendRow(HOAN_COT); sh.getRange(1, 1, sh.getMaxRows(), HOAN_COT.length).setNumberFormat('@'); }
    var nay = homNay_(), ma = 'HG' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    sh.appendRow([ma, bayGio_(), nay, nv.id, vcTen_(nv), ch, String(sl), ngayCong_(nay, sau), String(p.ghi_chu || '').trim().slice(0, 300), tep.id, '']);
    return { ok: true, ma: ma };
  } finally { lock.releaseLock(); }
}
function vdHoanTim_(nv, ma) {
  var r = docBangSheet_('NT3', 'hoan_giao_one').filter(function (x) { return x.ma === ma; })[0];
  return r && (r.nv_id === nv.id || nv.vai === 'chu' || nv.vai === 'ql') ? r : null;
}
function vdHoanXong_(nv, p) {
  if (!vdHoanTim_(nv, String(p.ma || ''))) return { ok: false, loi: 'Không thấy lượt hoãn của bạn.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = tabMoi_('NT3', 'hoan_giao_one'), v = sh.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) if (String(v[i][0]) === String(p.ma)) sh.getRange(i + 1, HOAN_COT.indexOf('xong_luc') + 1).setNumberFormat('@').setValue(bayGio_());
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function vdHoanAnh_(nv, p) {
  var r = docBangSheet_('NT3', 'hoan_giao_one').filter(function (x) { return x.tep_id && x.tep_id === p.id; })[0];
  if (!r || !vdHoanTim_(nv, r.ma)) return { ok: false, loi: 'Không xem được ảnh này.' };
  var b = DriveApp.getFileById(r.tep_id).getBlob();
  return { ok: true, ten: 'hoan-giao.jpg', mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
}
