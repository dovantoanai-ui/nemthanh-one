/**
 * THÔNG BÁO (chuông) — anh giao 15/12/2026: quản lý (chu / ql) gửi cho cả công ty, 1 phòng ban, hoặc vài nhân viên.
 * NT7.thong_bao_one (tin) + NT7.thong_bao_doc_one (ai đã đọc). Chỉ thêm dòng.
 */
var TB = { COT: ['ma', 'luc', 'nguoi_gui', 'tieu_de', 'noi_dung', 'pham_vi', 'gia_tri', 'ten_nhan', 'lien'], COT_DOC: ['ma_tb', 'nv_id', 'luc'], NGAY_GIU: 45 };
function tbChoToi_(r, nv) {
  if (r.pham_vi === 'all') return true;
  var gt = String(r.gia_tri || '').split(',');
  if (r.pham_vi === 'pb') return dsPB_(nv).some(function (p) { return gt.indexOf(p) >= 0; });
  if (r.pham_vi === 'nv') return gt.indexOf(nv.id) >= 0;
  return false;
}
/** Tin cũ chưa có cột lien: dò việc theo tên trong [ ]. Trùng tên thì bỏ qua, không đoán. */
function tbLien_(r, theoTen) {
  if (r.lien) return r.lien;
  if (/trả lời báo cáo của bạn|Cần hỗ trợ gấp/.test(r.tieu_de)) return 'bc';
  var m = /mục Việc/.test(r.noi_dung) && String(r.tieu_de).match(/\[(.*)\]$/), v = m && theoTen()[m[1]];
  return v && v !== 'trung' ? 'viec:' + v : '';
}
function tbDs_(nv) {
  var tu = ngayLui_(TB.NGAY_GIU), da = {};
  docBangSheet_('NT7', 'thong_bao_doc_one').forEach(function (r) { if (r.nv_id === nv.id) da[r.ma_tb] = 1; });
  var ds = docBangSheet_('NT7', 'thong_bao_one').filter(function (r) { return String(r.luc).slice(0, 10) >= tu && (tbChoToi_(r, nv) || r.nguoi_gui === (nv.ten_goi || nv.ten)); })
    .reverse().slice(0, 60);
  var xn = {}, xnCua = {}; tbXn_().forEach(function (r) { (xn[r.ma_tb] = xn[r.ma_tb] || []).push(r.ten); if (r.nv_id === nv.id) xnCua[r.ma_tb] = 1; });
  var toi = nv.ten_goi || nv.ten, _tt = null;
  var theoTen = function () { if (!_tt) { _tt = {}; docBang_('NT7', 'viec_one').concat(docBang_('NT7', 'viec')).forEach(function (v) { var k = String(v.viec || '').slice(0, 120); _tt[k] = _tt[k] ? 'trung' : v.ma; }); } return _tt; };
  ds = ds.map(function (r) {
    var cty = r.pham_vi !== 'nv', cuaToi = r.nguoi_gui === toi; // công ty = gửi cả công ty / phòng ban; cá nhân = gửi riêng (trả lời báo cáo, hỗ trợ gấp…)
    return { ma: r.ma, luc: String(r.luc).replace('T', ' ').slice(0, 16), gui: r.nguoi_gui, td: r.tieu_de, nd: r.noi_dung, nhan: r.ten_nhan, lien: tbLien_(r, theoTen), muc: cty ? 'cty' : 'cn',
      da_doc: !!da[r.ma] || cuaToi, da_xn: !!xnCua[r.ma] || cuaToi, cua_toi: cuaToi, xn: cuaToi || nv.vai === 'chu' ? (xn[r.ma] || []) : null };
  });
  // nhắc cá nhân có dấu ✓ Đã đọc (V-261218-07): khóa = nội dung nhắc (+ ngày nếu quá hạn) → đổi trạng thái / sang ngày mới với việc quá hạn thì hiện lại
  var nay = homNay_(), gt = []; try { gt = gtrNhac_(nv); } catch (e) {}
  var cn = gt.concat(tbCaNhan_(nv)).map(function (x) { var y = Object.assign({}, x); y.k = 'cn:' + tbBam_(x.td + '|' + (x.tre || x.loai === 'gt' ? nay : '')); y.da_doc = !!da[y.k]; return y; });
  var chua = ds.filter(function (x) { return x.muc === 'cty' ? !x.da_xn : !x.da_doc; }).length + cn.filter(function (x) { return x.can && !x.da_doc; }).length;
  return { ok: true, ds: ds, ca_nhan: cn, chua_doc: chua, gui_duoc: nv.vai === 'chu' || (nv.vai === 'ql' && !sgRieng_(nv)) };
}
function tbGui_(nv, p) {
  if (nv.vai !== 'chu' && nv.vai !== 'ql') return { ok: false, loi: 'Chỉ quản lý được gửi thông báo.' };
  var td = String(p.tieu_de || '').trim().slice(0, 150), nd = String(p.noi_dung || '').trim().slice(0, 3000);
  if (!td) return { ok: false, loi: 'Nhập tiêu đề.' };
  var pv = p.pham_vi, gt = [], ten = '';
  if (pv === 'all') ten = 'Cả công ty';
  else if (pv === 'pb') { var pbs = docPB_(); gt = [].concat(p.gia_tri || []).filter(function (x) { return pbs.some(function (b) { return b.id === x; }); });
    ten = 'Phòng ' + pbs.filter(function (b) { return gt.indexOf(b.id) >= 0; }).map(function (b) { return b.ten; }).join(', '); }
  else if (pv === 'nv') { var nvs = docBang_('NT1', 'nhan_vien'); gt = [].concat(p.gia_tri || []).filter(function (x) { return nvs.some(function (n) { return n.id === x; }); });
    ten = nvs.filter(function (n) { return gt.indexOf(n.id) >= 0; }).map(function (n) { return n.ten || n.ten_goi; }).join(', '); }
  else return { ok: false, loi: 'Chọn gửi cho ai.' };
  if (pv !== 'all' && !gt.length) return { ok: false, loi: 'Chưa chọn phòng ban / người nhận.' };
  return { ok: true, ma: tbThem_(nv.ten_goi || nv.ten, td, nd, pv, gt, ten), ten_nhan: ten };
}
/** lien: bấm tin thì mở gì — 'viec:<mã>' | 'bc[:ngay|tuan|thang[:kỳ]]' | 'cham_cong' | 'ban_do' | 'kho_lech[:ngày]' | 'no_phieu' | 'giai_trinh[:nhóm]' | 'ch_dm' */
function tbThem_(gui, td, nd, pv, gt, ten, lien) {
  if (_thayMat) return ''; // Chủ đang thử dưới tên nhân viên: không báo tin tới ai (V-261226-21)
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = tabMoi_('NT7', 'thong_bao_one');
    if (sh.getLastRow() === 0) { sh.appendRow(TB.COT); sh.getRange(1, 1, sh.getMaxRows(), TB.COT.length).setNumberFormat('@'); }
    else if (sh.getLastColumn() < TB.COT.length) sh.getRange(1, TB.COT.length).setValue('lien');
    var ma = 'TB' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    sh.appendRow([ma, bayGio_(), gui, td, nd, pv, [].concat(gt || []).join(','), ten, lien || '']);
    return ma;
  } finally { lock.releaseLock(); }
}
function tbBam_(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function tbDoc_(nv, p) {
  var ma = [].concat(p.ma || []).slice(0, 100); if (!ma.length) return { ok: true };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = tabMoi_('NT7', 'thong_bao_doc_one');
    if (sh.getLastRow() === 0) { sh.appendRow(TB.COT_DOC); sh.getRange(1, 1, sh.getMaxRows(), 3).setNumberFormat('@'); }
    var luc = bayGio_(); sh.getRange(sh.getLastRow() + 1, 1, ma.length, 3).setValues(ma.map(function (m) { return [String(m), nv.id, luc]; }));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- 15/12 (anh giao): chuông 2 mục — CÁ NHÂN (tự sinh: đi muộn, chấm công, việc chưa xong) · CÔNG TY (tin quản lý gửi, có nút Xác nhận) ---------- */
TB.COT_XN = ['ma_tb', 'nv_id', 'ten', 'luc'];
/** Cảnh báo cá nhân tự sinh (không lưu). can: true = cần làm (tính vào số đỏ). Đệm 10 phút / người. */
function tbCaNhan_(nv) {
  var k = 'tbcn|' + nv.id + '|' + homNay_() + '|' + Math.floor(new Date().getMinutes() / 10) + new Date().getHours(), dem = demLay_(k); if (dem) return dem;
  var ds = [], nay = homNay_(), gio = Utilities.formatDate(new Date(), ONE_TZ_(), 'HH:mm');
  try {
    if (phaiCham_(nv)) {
      var cg = ccCongNguoi_(nv, nay.slice(0, 7), ccNguon_()), hn = cg.ngays.filter(function (c) { return c.ngay === nay; })[0];
      if (hn && hn.thu !== 0 && !hn.vao && gio > VH.VAO) ds.push({ loai: 'cc', lien: 'cham_cong', can: true, td: '⏰ Hôm nay chưa chấm VÀO ca', nd: 'Chấm ở mục Chấm công & bảng công. Quên / có lý do thì gửi lý do để quản lý duyệt.' });
      if (hn && hn.muon) ds.push({ loai: 'muon', lien: 'cham_cong', can: false, td: '🕘 Hôm nay đi muộn (vào ' + hn.vao + ')', nd: 'Giờ chuẩn ' + VH.VAO + '.' });
      cg.ngays.filter(function (c) { return c.ngay < nay && (c.thieu_ra || c.vang || c.thieu_vao) && !c.ly_do; }).slice(-5).forEach(function (c) {
        ds.push({ loai: 'cc', lien: 'cham_cong', can: true, td: '📋 Ngày ' + c.ngay.slice(8) + '/' + c.ngay.slice(5, 7) + ': ' + (c.vang ? 'không có chấm công' : c.thieu_ra ? 'thiếu kết ca' : 'thiếu vào ca'), nd: 'Chưa có lý do — gửi lý do ở mục Chấm công để không bị trừ công.' });
      });
      if (cg.tong.muon) ds.push({ loai: 'muon', lien: 'cham_cong', can: false, td: '🕘 Tháng này đi muộn ' + cg.tong.muon + ' lần', nd: cg.ngays.filter(function (c) { return c.muon; }).map(function (c) { return c.ngay.slice(8) + '/' + c.ngay.slice(5, 7) + ' (' + c.vao + ')'; }).join(', ') });
      if (cg.tong.cho_duyet) ds.push({ loai: 'cc', lien: 'cham_cong', can: false, td: '⏳ ' + cg.tong.cho_duyet + ' lý do chấm công đang chờ duyệt', nd: '' });
    }
  } catch (e) {}
  if (nv.vai === 'chu') try { var gtc = gtrCho_(); if (gtc) ds.push({ loai: 'viec', lien: 'giai_trinh', can: true, td: '📋 ' + gtc + ' dòng giải trình chờ duyệt', nd: 'Mở mục Cần giải trình để đóng dòng hoặc hỏi thêm.' }); } catch (e) {}
  var tdM = {}, tdNow = new Date(); try { tdM = tdTheoViec_(); } catch (e) {}
  docBang_('NT7', 'viec_one').concat(docBang_('NT7', 'viec')).forEach(function (r) {
    if (/huy/.test(bo_dau_(r.trang_thai)) || bcLaXong_(r.trang_thai)) return;
    var ky = r.bao_cao ? tdKy_(r, tdM[r.ma], tdNow) : null; // báo tiến độ (V-261217-03): chỉ nhắc, không phạt
    if (ky && ky.qua_han && !khopNguoi_(r.nguoi_nhan, nv) && (r.nguoi_tao === (nv.ten_goi || nv.ten) || khopNguoi_(r.nguoi_tao, nv)))
      ds.push({ loai: 'viec', lien: 'viec:' + r.ma, can: false, td: '⚠️ ' + (r.nguoi_nhan || '—') + ' chưa báo tiến độ: ' + r.viec, nd: 'Việc báo ' + (ky.kieu === 'ngay' ? 'hằng ngày — hạn 21:00 hôm nay' : 'hằng tuần — hạn 21:00 thứ Bảy') + '. Xem ở mục Việc → Tôi giao.' });
    if (ky && ky.nhac && khopNguoi_(r.nguoi_nhan, nv))
      ds.push({ loai: 'viec', lien: 'viec:' + r.ma, can: true, tre: ky.qua_han, td: '📅 Chưa báo tiến độ ' + (ky.kieu === 'ngay' ? 'hôm nay' : 'tuần này') + ': ' + r.viec, nd: 'Hạn ' + (ky.kieu === 'ngay' ? '21:00 hôm nay' : '21:00 thứ Bảy') + '. Bấm Cập nhật tiến độ ở mục Việc.' });
    if (/cho duyet/.test(bo_dau_(r.trang_thai))) { // NV đã báo xong → nhắc người giao xác nhận
      if ((r.nguoi_tao === (nv.ten_goi || nv.ten) || khopNguoi_(r.nguoi_tao, nv)))
        ds.push({ loai: 'viec', lien: 'viec:' + r.ma, can: true, td: '✅ Chờ xác nhận hoàn thành: ' + r.viec, nd: (r.nguoi_nhan || '—') + ' đã báo xong. Bấm Xác nhận hoàn thành / Làm lại ở mục Việc.' });
      return;
    }
    if (!khopNguoi_(r.nguoi_nhan, nv)) return;
    var han = ngayISO_(r.han), tre = han && han < nay, cho = /cho nhan/.test(bo_dau_(r.trang_thai));
    ds.push({ loai: 'viec', lien: 'viec:' + r.ma, can: true, td: (tre ? '🔴 Quá hạn: ' : cho ? '🆕 Việc mới chờ nhận: ' : '📌 Chưa xác nhận hoàn thành: ') + r.viec,
      nd: 'Giao bởi ' + (r.nguoi_tao || '—') + (han ? ' · hạn ' + han.slice(8) + '/' + han.slice(5, 7) : '') + ' · trạng thái: ' + (r.trang_thai || '—') + '. Bấm Nhận việc / Báo xong ở mục Việc.' + klNhac_(r, nv), tre: tre });
  });
  try { bckChuaNop_(nv).forEach(function (x) { ds.push({ loai: 'bc', lien: 'bc:' + x.kieu + ':' + x.ky, can: true, tre: !x.hom_nay, td: (x.hom_nay ? '📝 Hôm nay hạn nộp ' : '🔴 Chưa nộp ') + (x.kieu === 'tuan' ? 'báo cáo tuần ' + x.ky.slice(5) : 'báo cáo tháng ' + x.ky.slice(5) + '/' + x.ky.slice(0, 4)), nd: 'Hạn ' + x.han.slice(8) + '/' + x.han.slice(5, 7) + '. Nộp ở mục Báo cáo → ' + (x.kieu === 'tuan' ? 'Tuần' : 'Tháng') + '.' }); }); } catch (e) {}
  try { // nợ phiếu quá hạn → báo quản lý (V-261223-01); khối Sản xuất không phụ trách hóa đơn giao
    var no = nv.vai === 'ql' && bo_dau_(nv.khoi) !== 'san xuat' ? hdcDsThieu_().filter(function (x) { return x.no && x.con < 0; }) : [];
    if (no.length) ds.push({ loai: 'anh', lien: 'no_phieu', can: true, tre: true, td: '🧾 ' + no.length + ' đơn giao nợ phiếu quá hạn', nd: no.slice(0, 5).map(function (x) { return x.nguoi + ': ' + x.cua_hang + ' (' + nhanNgay_(x.ngay) + ')'; }).join(', ') + (no.length > 5 ? '…' : '') });
  } catch (e) {}
  ds.sort(function (a, b) { return (b.can - a.can) || ((b.tre ? 1 : 0) - (a.tre ? 1 : 0)); });
  demGhi_(k, ds, 600);
  return ds;
}
function tbXn_() { return docBangSheet_('NT7', 'thong_bao_xn_one'); }
/** Xác nhận đã nhận thông báo công ty. */
function tbXacNhan_(nv, p) {
  var ma = String(p.ma || ''); if (!ma) return { ok: false, loi: 'Thiếu mã.' };
  if (tbXn_().some(function (r) { return r.ma_tb === ma && r.nv_id === nv.id; })) return { ok: true };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = tabMoi_('NT7', 'thong_bao_xn_one');
    if (sh.getLastRow() === 0) { sh.appendRow(TB.COT_XN); sh.getRange(1, 1, sh.getMaxRows(), 4).setNumberFormat('@'); }
    sh.appendRow([ma, nv.id, nv.ten || nv.ten_goi, bayGio_()]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
