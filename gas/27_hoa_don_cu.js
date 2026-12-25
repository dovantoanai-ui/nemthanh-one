/**
 * HÓA ĐƠN GIAO One → tab HoaDon của app giao hàng cũ (V-261221-03; anh 21/12/2026: "cho hóa đơn đổ sang sheet cũ luôn" + "OK code").
 * NGOẠI LỆ ghi hệ cũ thứ 2 (sau Kiểm tồn). KHÔNG ghi thẳng Sheet cũ và KHÔNG sửa code hệ cũ: One gửi qua ĐÚNG cửa app giao hàng cũ
 * đang dùng (POST van-don-sale loai 'hoadon', rồi 'anh_hoadon'). Hệ cũ tự làm như hóa đơn nhập bằng app cũ: giá CH, VAT, tên SP chuẩn,
 * NV quản lý, Tháng, cảnh báo giao nhầm / giá lệch, chống trùng theo row_id (gửi lại an toàn).
 * Trạng thái ở cột cu_tt của NT3.hoa_don_one: Chờ gửi → Chờ ảnh → Đã lên Sheet cũ | Chờ gửi bản sửa | Lỗi: …  (dòng cu_tt trống = phiếu cũ, không gửi).
 * Lưu / sửa xong trả lời NV NGAY; máy gửi bằng lịch 1 lần ~1 phút sau (hdcHen_, V-261221-04); chưa xong thì lượt đồng bộ 10 phút (chayDongBo) gửi lại.
 * Sửa / hủy: gửi qua cửa "sửa phiếu trong ngày" của app cũ (sua = {ma: lúc sửa}); phiếu ngày cũ app cũ từ chối → báo lỗi, QL sửa trên Sheet.
 */
var HDC = { CHO: 'Chờ gửi', ANH: 'Chờ ảnh', SUA: 'Chờ gửi bản sửa', XONG: 'Đã lên Sheet cũ', NGAY_QUET: 3,
  TT: { 'Giao': 'Giao', 'Đổi': 'Doi', 'Tặng': 'Tang', 'Thu hồi': 'Thu hoi', 'Hủy': 'Huy' },
  TTOAN: { 'Đã thanh toán': 'Da thanh toan', 'Một phần': 'Mot phan' } };

function hdcPost_(body) {
  try {
    var r = UrlFetchApp.fetch(ONE.VDS_WEB, { method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify(body), muteHttpExceptions: true, followRedirects: true });
    var t = r.getContentText();
    try { return JSON.parse(t); } catch (e) { return { ok: false, tamThoi: true, msg: 'máy chủ app cũ trả mã ' + r.getResponseCode() }; }
  } catch (e2) { return { ok: false, tamThoi: true, msg: String(e2 && e2.message || e2).slice(0, 120) }; }
}

/** Đọc các dòng của 1 phiếu trong NT3.hoa_don_one. */
function hdcDoc_(ma) {
  var sh = soMoi_('NT3').getSheetByName('hoa_don_one'); if (!sh) return null;
  var v = sh.getDataRange().getValues(), h = v[0].map(String), ds = [];
  for (var r = 1; r < v.length; r++) if (String(v[r][h.indexOf('ma')]) === String(ma)) {
    var o = { _hang: r + 1 }; h.forEach(function (k, i) { o[k] = v[r][i] == null ? '' : String(v[r][i]).trim(); }); ds.push(o);
  }
  return ds.length ? { sh: sh, h: h, ds: ds } : null;
}
function hdcGhiTT_(ma, tt) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var p = hdcDoc_(ma); if (!p) return;
    var iT = p.h.indexOf('cu_tt'), iL = p.h.indexOf('cu_luc'); if (iT < 0) return;
    p.ds.forEach(function (o) { p.sh.getRange(o._hang, iT + 1).setNumberFormat('@').setValue(tt); if (iL >= 0) p.sh.getRange(o._hang, iL + 1).setNumberFormat('@').setValue(bayGio_()); });
    demMoi_('NT3.hoa_don_one');
  } finally { lock.releaseLock(); }
}

/** Gửi 1 phiếu, mỗi phiếu chỉ 1 lượt chạy một lúc (app gọi gửi ngay + lịch hẹn + đồng bộ có thể trùng). Ghi thời gian vào log_dong_bo. */
function hdcGui_(ma) {
  var c = CacheService.getScriptCache(), k = 'hdc_gui|' + ma, lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { if (c.get(k)) return { tt: 'Đang gửi' }; c.put(k, '1', 360); } finally { lock.releaseLock(); }
  var bd = Date.now(), moc = [], kq;
  try { kq = hdcGui1_(ma, function (t) { moc.push(t + ' ' + Math.round((Date.now() - bd) / 1000) + 's'); }); return kq; }
  finally {
    c.remove(k);
    if (moc.length) try { tabMoi_('NT8', 'log_dong_bo').appendRow([bayGio_(), 'hd_gui', ma, '', '', Math.round((Date.now() - bd) / 1000), kq ? String(kq.msg || '') : 'bị cắt', moc.join(' · ') + (kq ? ' · ' + kq.tt : '')]); } catch (e) {}
  }
}
/** Mất phản hồi từ app cũ (V-261222-02): hỏi biên nhận hoadon_check xem dòng đã ghi chưa (phiếu sửa: ma~lúc sửa). Chỉ đọc. */
function hdcDaNhan_(id) {
  for (var lan = 0; lan < 2; lan++) {
    try {
      var j = JSON.parse(UrlFetchApp.fetch(ONE.VDS_WEB + '?loai=hoadon_check&ids=' + encodeURIComponent(id), { muteHttpExceptions: true }).getContentText());
      if (j.ok && (j.co || []).indexOf(id) >= 0) return true;
    } catch (e) {}
    if (!lan) Utilities.sleep(8000);
  }
  return false;
}
/** App gọi ngay sau khi lưu / sửa (nền, NV không phải chờ). Lịch hẹn + đồng bộ vẫn là đường dự phòng. */
function hdcGuiTay_(nv, p) {
  if (!coQuyenGhi_(nv, GHI.hoa_don_one)) return { ok: false, loi: 'Không có quyền.' };
  var k = hdcGui_(String(p.ma || ''));
  return { ok: true, cu_tt: k.tt, canh_bao: k.canhBao || '' };
}
function hdcGui1_(ma, moc) {
  var p = hdcDoc_(ma); if (!p) return { tt: '' };
  var d0 = p.ds[0], tt = d0.cu_tt;
  if (tt !== HDC.CHO && tt !== HDC.SUA && tt !== HDC.ANH) return { tt: tt };
  var huy = d0.trang_thai === 'Đã hủy', ngay = d0.ngay.slice(0, 10), cb = '';
  if (tt !== HDC.ANH) {
    var iTong = 0; p.ds.some(function (o, i) { if (o.tinh_trang === 'Giao') { iTong = i; return true; } return false; }); // tổng phiếu ở dòng Giao đầu tiên
    var rows = p.ds.map(function (o, i) {
      var dau = i === 0;
      // 19 cột như app giao hàng cũ (_buildHdRows): KL, giá, thành tiền từng dòng; CK / VAT / tổng cuối ở dòng đầu (V-261221-09)
      var so = function (v) { return v === '' || v == null ? '' : Number(v) || 0; };
      return [ma, ma + '_' + i, ngay, o.cua_hang, o.nguoi_tao, o.san_pham, huy ? 'Huy' : (HDC.TT[o.tinh_trang] || 'Giao'), huy ? 0 : (Number(o.so_luong) || 0),
        o.kl || '', '', huy ? '' : so(o.don_gia), huy ? '' : o.tinh_trang === 'Thu hồi' ? -Math.abs(so(o.thanh_tien)) || '' : so(o.thanh_tien),
        dau ? so(o.ck_pt) || 0 : '', dau ? so(o.ck_tien) || 0 : '', dau ? so(o.vat_pt) || 0 : '', dau ? so(o.vat_tien) || 0 : '', huy ? (dau ? 0 : '') : o.tinh_trang === 'Thu hồi' ? hdcThuHoi_(o, d0.vat_pt) : i === iTong ? so(d0.tong_cuoi) || 0 : '',
        dau ? (HDC.TTOAN[o.thanh_toan] || 'Chua thanh toan') : '', dau ? o.ghi_chu : ''];
    });
    var sua = null;
    if (tt === HDC.SUA || huy) { sua = {}; sua[ma] = String(Date.now()); }
    var k = hdcPost_({ loai: 'hoadon', ngay: ngay, device: 'NemThanh One', rows: rows, sua: sua });
    moc('gửi dòng');
    if (!k.ok && k.tamThoi && hdcDaNhan_(sua ? ma + '~' + sua[ma] : ma)) { k = { ok: true }; moc('đối chiếu: đã có'); }
    if (!k.ok) { // bận / lỗi mạng: giữ trạng thái, lượt sau gửi lại
      if (!k.tamThoi && !k.dangBan) { hdcGhiTT_(ma, 'Lỗi: ' + String(k.msg || '').slice(0, 120)); return { tt: 'Lỗi', msg: k.msg }; }
      return { tt: tt, msg: k.msg };
    }
    if (sua && (k.suaTuChoi || []).indexOf(ma) >= 0) { var l = 'Lỗi: phiếu ngày cũ, app cũ khóa sửa — báo QL sửa trên Sheet'; hdcGhiTT_(ma, l); return { tt: l }; }
    cb = k.canhBao || k.canhBaoGia || '';
    var choLyDo = !huy && !d0.tep_id && d0.khong_anh && d0.cu_anh !== '1';
    if (!choLyDo && (huy || !d0.tep_id || (tt === HDC.SUA && d0.cu_anh === '1'))) { hdcGhiTT_(ma, HDC.XONG); return { tt: HDC.XONG, canhBao: cb }; }
    hdcGhiTT_(ma, HDC.ANH); tt = HDC.ANH;
  }
  if (!d0.tep_id) { // "Không chụp được" (V-261221-09): lý do vào cột Link ảnh qua cửa anh_hoadon khongChup, như app cũ
    var kk = hdcPost_({ loai: 'anh_hoadon', khongChup: true, hdId: ma, lyDo: d0.khong_anh || '' });
    moc('gửi lý do');
    if (kk.ok) { hdcGhiTT_(ma, HDC.XONG); hdcCoAnh_(ma); return { tt: HDC.XONG, canhBao: cb }; }
    return { tt: HDC.ANH, msg: kk.msg, canhBao: cb };
  }
  // Ảnh hóa đơn → cột "Link ảnh" qua cửa anh_hoadon (anhId = mã phiếu: gửi lại không tạo file trùng)
  try {
    var f = DriveApp.getFileById(d0.tep_id), b = f.getBlob();
    var ka = hdcPost_({ loai: 'anh_hoadon', anh: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()),
      hdId: ma, ngay: ngay, tenCH: d0.cua_hang, anhId: ma });
    moc('gửi ảnh');
    if (ka.ok) { hdcGhiTT_(ma, HDC.XONG); hdcCoAnh_(ma); return { tt: HDC.XONG, canhBao: cb }; }
    return { tt: HDC.ANH, msg: ka.msg, canhBao: cb };
  } catch (e) { return { tt: HDC.ANH, msg: String(e && e.message || e).slice(0, 120) }; }
}
function hdcCoAnh_(ma) { // nhớ ảnh đã lên → lần sửa sau không gửi lại ảnh
  var p = hdcDoc_(ma); if (!p) return; var i = p.h.indexOf('cu_anh'); if (i < 0) return;
  p.ds.forEach(function (o) { p.sh.getRange(o._hang, i + 1).setNumberFormat('@').setValue('1'); });
}

/* ===== Phiếu thiếu ảnh (V-261222-03): phiếu nhập trên One chưa có ảnh chụp ("Không chụp được"); nhắc đến khi bổ sung đủ (V-261222-04) ===== */
var HDC_NGAY_ANH = 60; // ảnh bổ sung gửi lỗi thì lịch còn gửi lại trong chừng này ngày
/** Tổng cuối của 1 dòng Thu hồi (số âm, trừ cả VAT) — như app cũ: mỗi dòng Thu hồi tự mang tổng của nó. */
function hdcThuHoi_(x, vat) { return x.tinh_trang === 'Thu hồi' ? -Math.round(Math.abs(Number(x.thanh_tien) || 0) * (1 + (Number(vat) || 0) / 100)) || 0 : 0; }
/** Đơn giống hệt đã có: cùng cửa hàng + ngày + sản phẩm + loại + số lượng (V-261223-01). Tìm ở phiếu One và bản chép tab HoaDon. */
function hdcTrung_(o, cacDong) {
  var gon = function (s) { return bo_dau_(s).replace(/\s+/g, ''); }, ch = gon(o.cua_hang), bo = {}, m = {};
  var khoa = function (ds) { var t = {}; ds.forEach(function (x) { var tt = gon(x.tinh_trang), k = gon(x.san_pham) + '|' + tt; if (tt !== 'huy') t[k] = (t[k] || 0) + (Number(String(x.so_luong).replace(',', '.')) || 0); }); return Object.keys(t).sort().map(function (k) { return k + '|' + t[k]; }).join(';'); };
  var can = khoa(cacDong); if (!can) return null;
  var them = function (r, ma, nguoi, anh) { if (!ma || bo[ma] || gon(r.cua_hang) !== ch || ngayISO_(r.ngay) !== o.ngay) return; (m[ma] = m[ma] || { ma: ma, nguoi: nguoi, anh: anh || '', ds: [] }).ds.push({ san_pham: r.san_pham, tinh_trang: r.tinh_trang, so_luong: r.so_luong }); };
  docBangSheet_('NT3', 'hoa_don_one').forEach(function (r) { if (r.trang_thai === 'Đã hủy') bo[r.ma] = 1; them(r, String(r.ma), r.nguoi_tao, r.anh); });
  var one = Object.assign({}, m);
  // bản chép HoaDon của riêng ngày đó, nhớ tới lần chép sau → lưu phiếu không bị chậm vì đọc lại 62 ngày
  var kd = 'hdtrung|' + demBan_('NT3.hoa_don_gan_day') + '|' + o.ngay, cu = demLay_(kd);
  if (!cu) { cu = docBang_('NT3', 'hoa_don_gan_day').filter(function (r) { return ngayISO_(r.ngay) === o.ngay; }).map(function (r) { return { inv_id: r.inv_id, ngay: o.ngay, cua_hang: r.cua_hang, nguoi_giao: r.nguoi_giao, san_pham: r.san_pham, tinh_trang: r.tinh_trang, so_luong: r.so_luong }; }); demGhi_(kd, cu, 3600); }
  cu.forEach(function (r) { if (!one[r.inv_id]) them(r, String(r.inv_id || ''), r.nguoi_giao); });
  var k = Object.keys(m).filter(function (x) { return khoa(m[x].ds) === can; })[0];
  return k ? m[k] : null;
}
function hdcNgayTruoc_(n) { return Utilities.formatDate(new Date(Date.now() - n * 864e5), ONE_TZ_(), 'yyyy-MM-dd'); }
var HDC_HAN_NO = 2; // đơn có hàng Giao mà không có ảnh = "Nợ phiếu", hạn 2 ngày (anh 23/12, V-261223-01)
/** Mọi phiếu chưa có ảnh. no = có dòng Giao; con = số ngày còn lại (âm = quá hạn). */
function hdcDsThieu_() {
  var m = {}, ds = [], nay = Date.parse(homNay_());
  docBangSheet_('NT3', 'hoa_don_one').forEach(function (o) {
    if (!o.ma || o.tep_id || o.trang_thai === 'Đã hủy') return;
    if (!m[o.ma]) ds.push(m[o.ma] = { ma: String(o.ma), ngay: ngayISO_(o.ngay), cua_hang: o.cua_hang, nguoi: o.nguoi_tao, ly_do: o.khong_anh, no: false, con: HDC_HAN_NO - Math.round((nay - Date.parse(ngayISO_(o.tao_luc))) / 864e5) });
    if (o.tinh_trang === 'Giao') m[o.ma].no = true;
  });
  return ds.reverse();
}
/** Người nhập thấy phiếu của mình; Chủ thấy hết; quản lý thấy thêm phiếu nợ quá hạn của mọi người (qua_han). */
function hdcThieuAnh_(nv) {
  var ghi = coQuyenGhi_(nv, GHI.hoa_don_one), ql = nv.vai === 'chu' || nv.vai === 'ql'; if (!ghi && !ql) return { ok: false, loi: 'Không có quyền.' };
  var ds = hdcDsThieu_(), toi = String(nv.ten_goi || nv.ten);
  return { ok: true, ds: ds.filter(function (x) { return nv.vai === 'chu' || x.nguoi === toi; }), qua_han: ql ? ds.filter(function (x) { return x.no && x.con < 0; }) : [] };
}
/** Chụp bổ sung ảnh cho phiếu thiếu; p = {ma, tep}. Lưu Drive, ghi vào phiếu, đặt "Chờ ảnh" để gửi sang Sheet cũ. */
function hdcBoSungAnh_(nv, p, keToan) { // keToan: gọi từ 43_giai_trinh.js, quyền đã kiểm ở đó
  if (!keToan && !coQuyenGhi_(nv, GHI.hoa_don_one)) return { ok: false, loi: 'Không có quyền.' };
  var ma = String(p.ma || ''), d = hdcDoc_(ma); if (!d) return { ok: false, loi: 'Không thấy phiếu.' };
  var d0 = d.ds[0];
  if (!keToan && nv.vai !== 'chu' && nv.vai !== 'ql' && d0.nguoi_tao !== String(nv.ten_goi || nv.ten)) return { ok: false, loi: 'Chỉ bổ sung ảnh cho phiếu của mình.' };
  if (d0.trang_thai === 'Đã hủy') return { ok: false, loi: 'Phiếu đã hủy.' };
  if (d0.tep_id) return { ok: true, ma: ma, lap_lai: true };
  if (!p.tep || !p.tep.b64 || !/^image\//.test(String(p.tep.mime || ''))) return { ok: false, loi: 'Cần 1 ảnh chụp phiếu.' };
  if (CacheService.getScriptCache().get('hdc_gui|' + ma)) return { ok: false, loi: 'Phiếu đang gửi sang Sheet cũ — chờ 1 phút rồi chụp lại.' };
  var tp = bcLuuTep_(p.tep, nv); if (!tp.ok) return tp;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    d = hdcDoc_(ma); if (!d) return { ok: false, loi: 'Không thấy phiếu.' };
    var moi = { tep_ten: tp.ten, tep_id: tp.id, tep_mime: tp.mime, anh: 'https://drive.google.com/file/d/' + tp.id + '/view', cu_anh: '', sua_luc: bayGio_(), sua_boi: nv.ten_goi || nv.ten };
    if (d.ds[0].cu_tt === HDC.XONG) moi.cu_tt = HDC.ANH;
    d.ds.forEach(function (o) { Object.keys(moi).forEach(function (k) { var i = d.h.indexOf(k); if (i >= 0) d.sh.getRange(o._hang, i + 1).setNumberFormat('@').setValue(moi[k]); }); });
    demMoi_('NT3.hoa_don_one');
    nhatKy_(nv.id, 'bo_sung_anh_hd', 'NT3.hoa_don_one', ma, null, { tep_id: tp.id });
  } finally { lock.releaseLock(); }
  if (d.ds[0].cu_tt) hdcHen_();
  return { ok: true, ma: ma };
}

/** Gọi sau khi ghi phiếu mới (09_web 'ghi'). */
function ghiVaHdc_(nv, p) {
  var k = ghiMoi_(nv, p);
  if (k.ok && p.bang === 'hoa_don_one') { hdcHen_(); k.cu_tt = HDC.CHO; } // V-261221-04: không bắt NV chờ app cũ (đo 21/12: ~4 phút)
  return k;
}
/** Gọi sau khi sửa phiếu (09_web 'sua'): đã từng gửi thì gửi bản sửa. */
function suaVaHdc_(nv, p) {
  var k = suaDong_(nv, p);
  if (k.ok && p.bang === 'hoa_don_one') {
    var d = hdcDoc_(p.ma), tt = d ? d.ds[0].cu_tt : '';
    if (tt) { // phiếu gửi qua One (cu_tt trống = phiếu cũ, không gửi)
      if (tt !== HDC.CHO) hdcGhiTT_(p.ma, HDC.SUA);
      hdcHen_(); k.cu_tt = tt !== HDC.CHO ? HDC.SUA : HDC.CHO;
    }
  }
  return k;
}

/** Hẹn 1 lượt gửi sau ~1 phút (lịch 1 lần, đã có lịch chờ thì thôi). Lỗi tạo lịch → lượt đồng bộ 10 phút vẫn gửi. */
function hdcHen_() {
  try {
    var c = CacheService.getScriptCache(); if (c.get('hdc_hen')) return;
    if (ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'hdcChayHen'; })) return;
    ScriptApp.newTrigger('hdcChayHen').timeBased().after(60 * 1000).create(); c.put('hdc_hen', '1', 50);
  } catch (e) {}
}
function hdcChayHen() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'hdcChayHen') ScriptApp.deleteTrigger(t); });
  hdcQuet_();
}

/** Anh chạy 1 LẦN trong trình sửa Apps Script (Chạy → hdcCapQuyen) rồi bấm Cho phép: cấp quyền gọi web app cũ (chỉ ĐỌC biên nhận, không ghi gì). */
function hdcCapQuyen() {
  var t = UrlFetchApp.fetch(ONE.VDS_WEB + '?loai=hoadon_check&ids=HDTHU', { muteHttpExceptions: true }).getContentText();
  Logger.log('Đã có quyền gọi app cũ: ' + t.slice(0, 80)); hdcQuet_();
}

/** Lượt đồng bộ 10 phút: gửi lại phiếu chưa xong trong NGAY_QUET ngày gần đây. */
function hdcQuet_() {
  var sh = soMoi_('NT3').getSheetByName('hoa_don_one'); if (!sh || sh.getLastRow() < 2) return;
  var v = sh.getDataRange().getValues(), h = v[0].map(String), iM = h.indexOf('ma'), iT = h.indexOf('cu_tt'), iN = h.indexOf('tao_luc'); if (iT < 0) return;
  var moc = Utilities.formatDate(new Date(Date.now() - HDC.NGAY_QUET * 864e5), ONE_TZ_(), 'yyyy-MM-dd'), da = {}, bd = Date.now();
  for (var r = 1; r < v.length; r++) {
    var ma = String(v[r][iM]), tt = String(v[r][iT]);
    if (da[ma] || (tt !== HDC.CHO && tt !== HDC.SUA && tt !== HDC.ANH) || String(v[r][iN]).slice(0, 10) < (tt === HDC.ANH ? hdcNgayTruoc_(HDC_NGAY_ANH) : moc)) continue;
    da[ma] = 1; if (Date.now() - bd > 120000) break;
    try { hdcGui_(ma); } catch (e) {}
  }
}
