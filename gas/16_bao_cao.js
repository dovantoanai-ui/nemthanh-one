/**
 * BÁO CÁO từng người (anh giao 15/12/2026): mỗi người thấy việc của mình (việc giao + kế hoạch tuần/tháng + Sổ ngày),
 * nhắn trả lời từng việc (kèm file), nộp báo cáo cuối ngày; quản lý trả lời + xem bảng theo người để kiểm soát hiệu quả / tính lương.
 * Ghi vào NT7.bao_cao_one (chỉ thêm dòng). File lên Drive (folder riêng, không chia sẻ) — xem/tải qua API, không mở link công khai.
 */
var BC = {
  COT: ['ma', 'luc', 'ngay', 'nv_id', 'nguoi_bc', 'nguoi', 'vai', 'loai', 'ma_viec', 'ten_viec', 'noi_dung', 'da_lam', 'vuong', 'mai', 'tep_ten', 'tep_id', 'tep_mime', 'nhan'],
  FOLDER_CHA: '1Oh11ajzaHiuthQG7i7CZ76r-SGKNuDH3', // 01_giam_doc_ceo_dieu_hanh (system-registry drive_folders)
  TEN_FOLDER: 'NemThanh One — tệp báo cáo',
  TEP_TOI_DA: 8 * 1024 * 1024
};
function bcLaQL_(nv) { return nv.vai === 'chu' || nv.vai === 'ql'; }
function bcPhaiBC_(x) { return x && x.vai !== 'chu' && x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc'; }
function bcNguoi_(nv, id) {
  if (!id || id === nv.id) return { ok: true, ng: nv };
  if (!bcLaQL_(nv)) return { ok: false, loi: 'Chỉ quản lý xem được báo cáo người khác.' };
  var ng = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === id; })[0];
  return ng ? { ok: true, ng: ng } : { ok: false, loi: 'Không thấy nhân viên.' };
}
function bcCuaNguoi_(r, ng, cot) { return khopNguoi_(r[cot], ng); }
function bcLaXong_(t) { return /hoan thanh|xong|dat$/.test(bo_dau_(t)); }

/** Màn Báo cáo của 1 người, 1 ngày. */
function bcXem_(nv, p) {
  var q = bcNguoi_(nv, p.nv_id); if (!q.ok) return q; var ng = q.ng;
  var ngay = ngayISO_(p.ngay) || homNay_(), tu = ngayCong_(ngay, -14), thang = ngay.slice(0, 7), tuan = tuanISO_(ngay);
  var viec = [];
  docBang_('NT7', 'viec_one').map(function (r) { r._nguon = 'One'; return r; }).concat(docBang_('NT7', 'viec').map(function (r) { r._nguon = 'hệ cũ'; return r; }))
    .forEach(function (r) {
      if (!bcCuaNguoi_(r, ng, 'nguoi_nhan') || /huy/.test(bo_dau_(r.trang_thai))) return;
      var xong = bcLaXong_(r.trang_thai), moc = String(r.sua_luc || r.tao_luc || '').slice(0, 10);
      if (xong && moc < tu) return; // việc xong lâu rồi thì thôi
      viec.push({ k: 'V:' + r.ma, loai: 'Việc giao', ten: r.viec, han: ngayISO_(r.han), tt: r.trang_thai, xong: xong, nguon: r._nguon, ma: r.ma, giao_boi: r.nguoi_tao, ghi_chu: r.ghi_chu, gap: r.uu_tien === 'Gấp' });
    });
  docBang_('NT7', 'ke_hoach_one').forEach(function (r) {
    if (!bcCuaNguoi_(r, ng, 'nguoi_tao') || r.trang_thai === 'Bỏ') return;
    if (!((r.ky === 'Tháng' && r.ky_gia_tri === thang) || (r.ky === 'Tuần' && r.ky_gia_tri === tuan))) return;
    viec.push({ k: 'K:' + r.ma, loai: 'Kế hoạch ' + String(r.ky).toLowerCase(), ten: r.muc_tieu + (r.chi_so_do ? ' — đo: ' + r.chi_so_do : ''), tt: r.trang_thai, xong: bcLaXong_(r.trang_thai), nguon: 'One', ma: r.ma });
  });
  docBang_('NT7', 'so_ngay_one').forEach(function (r) {
    if (!bcCuaNguoi_(r, ng, 'nguoi_tao') || r.trang_thai === 'Đã xóa') return;
    var d = ngayISO_(r.ngay); if (!(d === ngay || (d < ngay && d >= tu && r.xong !== '1'))) return;
    viec.push({ k: 'S:' + r.ma, loai: d === ngay ? 'Sổ ngày' : 'Sổ ngày (tồn ' + nhanNgay_(d) + ')', ten: r.viec, tt: r.xong === '1' ? 'Xong' : 'Chưa xong', xong: r.xong === '1', nguon: 'One', ma: r.ma });
  });
  var bc = docBangSheet_('NT7', 'bao_cao_one').filter(function (r) { return r.nv_id === ng.id; });
  var tl = {}; bc.forEach(function (r) { if (r.loai === 'tl' && String(r.ngay) >= tu) (tl[r.ma_viec] = tl[r.ma_viec] || []).push(bcGon_(r)); });
  viec.forEach(function (v) { v.tl = tl[v.k] || []; v.tre = !v.xong && v.han && v.han < ngay; });
  var thu = { 'Việc giao': 0 }; viec.sort(function (a, b) { return (a.xong - b.xong) || ((thu[a.loai] == null) - (thu[b.loai] == null)) || String(a.han || '9').localeCompare(String(b.han || '9')); });
  var ngayBC = bc.filter(function (r) { return r.loai === 'ngay' && ngayISO_(r.ngay) === ngay; }).map(bcGon_);
  var tlNgay = bc.filter(function (r) { return r.loai === 'tl' && r.ma_viec === 'N:' + ngay; }).map(bcGon_);
  var tu7 = ngayCong_(ngay, -7);
  var gap = bc.filter(function (r) { return r.loai === 'gap' && String(r.ngay) >= tu; }).reverse().map(function (r) { var o = bcGon_(r); o.k = 'G:' + r.ma; o.nhan = r.ten_viec; o.tl = tl[o.k] || []; return o; });
  var choToi = (ng.id === nv.id && bcLaQL_(nv)) ? docBangSheet_('NT7', 'bao_cao_one').filter(function (r) { return r.loai === 'gap' && String(r.ngay) >= tu7 && String(r.nhan || '').split(',').indexOf(nv.id) >= 0; })
    .reverse().map(function (r) { return { ma: r.ma, luc: String(r.luc).replace('T', ' ').slice(0, 16), nv_id: r.nv_id, nguoi: r.nguoi_bc, nd: r.noi_dung }; }) : [];
  return { ok: true, ngay: ngay, nguoi: { id: ng.id, ten: ng.ten || ng.ten_goi, chuc_vu: ng.chuc_vu }, la_toi: ng.id === nv.id, ql: bcLaQL_(nv), gap: gap, gap_cho_toi: choToi,
    viec: viec, bc_ngay: ngayBC, tl_ngay: tlNgay,
    dem: { tong: viec.length, xong: viec.filter(function (v) { return v.xong; }).length, tre: viec.filter(function (v) { return v.tre; }).length } };
}
function bcGon_(r) { return { ma: r.ma, luc: String(r.luc).replace('T', ' ').slice(0, 16), nguoi: r.nguoi, vai: r.vai, nd: r.noi_dung, da_lam: r.da_lam, vuong: r.vuong, mai: r.mai, tep: r.tep_id ? { id: r.tep_id, ten: r.tep_ten } : null }; }

/** Gửi trả lời 1 việc (loai tl) hoặc báo cáo cuối ngày (loai ngay). Người của báo cáo = nv_id (quản lý trả lời vào báo cáo người khác). */
function bcGui_(nv, p) {
  var q = bcNguoi_(nv, p.nv_id); if (!q.ok) return q; var ng = q.ng;
  var loai = p.kieu === 'ngay' ? 'ngay' : 'tl';
  if (loai === 'ngay' && ng.id !== nv.id) return { ok: false, loi: 'Báo cáo cuối ngày chỉ người đó nộp.' };
  var nd = String(p.noi_dung || '').trim().slice(0, 3000), daLam = String(p.da_lam || '').trim().slice(0, 3000), vuong = String(p.vuong || '').trim().slice(0, 2000), mai = String(p.mai || '').trim().slice(0, 2000);
  if (!nd && !daLam && !p.tep) return { ok: false, loi: loai === 'ngay' ? 'Ghi "Đã làm" trước khi nộp.' : 'Nhập nội dung hoặc chọn file.' };
  if (loai === 'tl' && !/^[VKSNGWM]:/.test(String(p.ma_viec || ''))) return { ok: false, loi: 'Thiếu việc.' };
  var tep = null;
  if (p.tep) { tep = bcLuuTep_(p.tep, ng); if (!tep.ok) return tep; }
  var ngay = loai === 'ngay' ? (ngayISO_(p.ngay) || homNay_()) : homNay_();
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = bcTab_();
    var ma = 'BC' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    var o = { ma: ma, luc: bayGio_(), ngay: ngay, nv_id: ng.id, nguoi_bc: ng.ten_goi || ng.ten, nguoi: nv.ten || nv.ten_goi, vai: nv.vai, loai: loai,
      ma_viec: loai === 'tl' ? String(p.ma_viec) : '', ten_viec: String(p.ten_viec || '').slice(0, 300), noi_dung: nd, da_lam: daLam, vuong: vuong, mai: mai,
      tep_ten: tep ? tep.ten : '', tep_id: tep ? tep.id : '', tep_mime: tep ? tep.mime : '' };
    sh.appendRow(BC.COT.map(function (c) { return o[c]; }));
    demMoi_('NT7.bao_cao_one');
  } finally { lock.releaseLock(); }
  if (ng.id === nv.id && /^V:/.test(o.ma_viec)) { // nhân viên phản hồi việc được giao → báo chuông người giao
    var mv = o.ma_viec.slice(2), vg = docBang_('NT7', 'viec_one').concat(docBang_('NT7', 'viec')).filter(function (r) { return r.ma === mv; })[0];
    var ngGiao = vg && docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id !== nv.id && khopNguoi_(vg.nguoi_tao, x); })[0];
    if (ngGiao) tbThem_(nv.ten || nv.ten_goi, '💬 ' + (nv.ten || nv.ten_goi) + ' phản hồi việc', '[' + (vg.viec || '') + '] ' + (nd || '(file đính kèm)') + '\n→ Xem ở Báo cáo › Bảng theo người.', 'nv', [ngGiao.id], ngGiao.ten || ngGiao.ten_goi);
  }
  if (ng.id !== nv.id) tbThem_(nv.ten || nv.ten_goi, '💬 ' + (nv.ten || nv.ten_goi) + ' trả lời báo cáo của bạn', (o.ten_viec ? '[' + o.ten_viec + '] ' : '') + (nd || '(file đính kèm)'), 'nv', [ng.id], ng.ten || ng.ten_goi);
  return { ok: true, ma: ma, dong: bcGon_(o) };
}
function bcFolder_() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('BC_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.getFolderById(BC.FOLDER_CHA).createFolder(BC.TEN_FOLDER); pr.setProperty('BC_FOLDER', f.getId()); return f;
}
function bcLuuTep_(t, ng) {
  try {
    var b = Utilities.base64Decode(String(t.b64 || '')); if (!b.length) return { ok: false, loi: 'File rỗng.' };
    if (b.length > BC.TEP_TOI_DA) return { ok: false, loi: 'File quá 8 MB — nén / chụp nhỏ lại.' };
    var ten = homNay_() + '_' + bo_dau_(ng.ten_goi || ng.ten).replace(/\s+/g, '-') + '_' + String(t.ten || 'tep').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
    var f = bcFolder_().createFile(Utilities.newBlob(b, t.mime || 'application/octet-stream', ten));
    return { ok: true, id: f.getId(), ten: String(t.ten || ten).slice(0, 80), mime: f.getMimeType() };
  } catch (e) {
    return { ok: false, loi: /permission|quyền|authoriz|DriveApp/i.test(String(e)) ? 'Máy chủ chưa được cấp quyền lưu file (chờ anh Toàn cấp). Tạm thời gửi chữ, chưa đính kèm file.' : 'Lưu file lỗi: ' + e };
  }
}
/** Tải file đính kèm: người của báo cáo hoặc quản lý. */
function bcTep_(nv, p) {
  var r = docBangSheet_('NT7', 'bao_cao_one').filter(function (x) { return x.tep_id && x.tep_id === p.id; })[0];
  if (!r) return { ok: false, loi: 'Không thấy file.' };
  if (r.nv_id !== nv.id && !bcLaQL_(nv)) return { ok: false, loi: 'Không có quyền xem file này.' };
  var f = DriveApp.getFileById(r.tep_id), b = f.getBlob();
  if (b.getBytes().length > BC.TEP_TOI_DA) return { ok: false, loi: 'File lớn quá, mở trên Drive.' };
  return { ok: true, ten: r.tep_ten, mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
}

/** Bảng quản lý theo tháng: mỗi người — việc giao (hạn trong tháng), xong, trễ, kế hoạch đạt, số ngày nộp báo cáo / ngày làm. */
function bcTong_(nv, p) {
  if (!bcLaQL_(nv)) return { ok: false, loi: 'Chỉ quản lý xem bảng này.' };
  var thang = /^\d{4}-\d{2}$/.test(p.thang || '') ? p.thang : homNay_().slice(0, 7), nay = homNay_();
  var ds = docBang_('NT1', 'nhan_vien').filter(bcPhaiBC_).filter(function (x) { return nv.vai === 'chu' || x.vai === 'nv' || x.id === nv.id; });
  var viec = docBang_('NT7', 'viec_one').concat(docBang_('NT7', 'viec')).filter(function (r) { return ngayISO_(r.han).slice(0, 7) === thang && !/huy/.test(bo_dau_(r.trang_thai)); });
  var kh = docBang_('NT7', 'ke_hoach_one').filter(function (r) { return r.trang_thai !== 'Bỏ' && (r.ky_gia_tri === thang || (r.ky === 'Tuần' && String(r.ky_gia_tri).slice(0, 4) === thang.slice(0, 4) && tuanThang_(r.ky_gia_tri) === thang)); });
  var bc = docBangSheet_('NT7', 'bao_cao_one').filter(function (r) { return String(r.ngay).slice(0, 7) === thang; });
  var ngayLam = []; for (var d = thang + '-01'; d.slice(0, 7) === thang && d <= nay; d = ngayCong_(d, 1)) if (new Date(d + 'T00:00:00Z').getUTCDay() !== 0) ngayLam.push(d);
  var dong = ds.map(function (x) {
    var v = viec.filter(function (r) { return khopNguoi_(r.nguoi_nhan, x); });
    var xong = v.filter(function (r) { return bcLaXong_(r.trang_thai); });
    var dungHan = xong.filter(function (r) { var l = String(r.sua_luc || '').slice(0, 10); return !l || !r.han || l <= ngayISO_(r.han); });
    var tre = v.filter(function (r) { return !bcLaXong_(r.trang_thai) && ngayISO_(r.han) < nay; });
    var k = kh.filter(function (r) { return khopNguoi_(r.nguoi_tao, x); }), kDat = k.filter(function (r) { return r.trang_thai === 'Đạt'; });
    var cua = bc.filter(function (r) { return r.nv_id === x.id; });
    var ngayNop = {}; cua.forEach(function (r) { if (r.loai === 'ngay') ngayNop[ngayISO_(r.ngay)] = 1; });
    var soNop = ngayLam.filter(function (d) { return ngayNop[d]; }).length;
    var kyNop = {}; docBangSheet_('NT7', 'bao_cao_one').forEach(function (r) { if (r.nv_id === x.id && (r.loai === 'tuan' || r.loai === 'thang')) kyNop[r.ma_viec] = String(r.ngay).slice(0, 10); });
    var tuans = bctTuan_(thang), tNop = tuans.filter(function (w) { return kyNop['W:' + w]; }), tDung = tNop.filter(function (w) { return kyNop['W:' + w] <= bckHan_('tuan', w); });
    return { id: x.id, ten: x.ten || x.ten_goi, chuc_vu: x.chuc_vu, viec: v.length, xong: xong.length, dung_han: dungHan.length, tre: tre.length, kh: k.length, kh_dat: kDat.length,
      nop: soNop, ngay_lam: ngayLam.length, tl: cua.filter(function (r) { return r.loai === 'tl' && (r.nguoi === x.ten || r.nguoi === x.ten_goi); }).length,
      pt_dung_han: v.length ? Math.round(dungHan.length * 100 / v.length) : null, pt_nop: ngayLam.length ? Math.round(soNop * 100 / ngayLam.length) : null,
      tuan: tuans.length, tuan_nop: tNop.length, tuan_dung: tDung.length, thang_nop: kyNop['M:' + thang] ? (kyNop['M:' + thang] <= bckHan_('thang', thang) ? 'đúng hạn' : 'trễ') : '' };
  });
  return { ok: true, thang: thang, ngay_lam: ngayLam.length, dong: dong,
    gc: 'Việc giao tính theo HẠN trong tháng (One + hệ cũ, bỏ việc hủy). Đúng hạn = báo xong không muộn hơn hạn (việc hệ cũ không có giờ xong → tính đúng hạn khi đã xong). Ngày làm = T2–T7 đã qua trong tháng. Chưa có mức thưởng / phạt — anh chốt sau.' };
}
/** Các tuần (thứ Năm thuộc tháng) đã đến hạn (Thứ 7 ≤ hôm nay) và áp dụng từ BCK.TU. */
function bctTuan_(thang) {
  var ra = [], nay = homNay_(); for (var d = thang + '-01'; d.slice(0, 7) === thang; d = ngayCong_(d, 1)) { var w = tuanISO_(d); if (ra.indexOf(w) < 0 && tuanThang_(w) === thang) { var h = bckHan_('tuan', w); if (h >= BCK.TU && h <= nay) ra.push(w); } }
  return ra;
}
function tuanThang_(tuan) { // 'YYYY-Www' → tháng của ngày thứ Năm tuần đó
  var m = String(tuan).match(/^(\d{4})-W(\d{2})$/); if (!m) return '';
  var j4 = new Date(Date.UTC(+m[1], 0, 4)), t2 = new Date(j4); t2.setUTCDate(j4.getUTCDate() - ((j4.getUTCDay() || 7) - 1) + (+m[2] - 1) * 7 + 3);
  return t2.toISOString().slice(0, 7);
}

/** Anh chạy 1 lần trong trình sửa Apps Script để cấp quyền Drive (tạo sẵn folder tệp báo cáo). */
function capQuyenDrive() { var f = bcFolder_(); Logger.log('OK folder: ' + f.getName() + ' — ' + f.getUrl()); }

function bcTab_() {
  var sh = tabMoi_('NT7', 'bao_cao_one');
  if (sh.getLastRow() === 0) { sh.appendRow(BC.COT); sh.getRange(1, 1, sh.getMaxRows(), BC.COT.length).setNumberFormat('@'); }
  else if (sh.getLastColumn() < BC.COT.length) sh.getRange(1, 1, 1, BC.COT.length).setValues([BC.COT]); // thêm cột mới (nhan) vào tiêu đề cũ
  return sh;
}
/** Danh sách người nhận hỗ trợ gấp: Giám đốc (chu) + quản lý (ql). */
function bcNguoiNhanGap_() {
  return docBang_('NT1', 'nhan_vien').filter(function (x) { return (x.vai === 'chu' || x.vai === 'ql') && x.trang_thai !== 'nghi'; })
    .map(function (x) { return { id: x.id, ten: x.ten || x.ten_goi, chuc_vu: x.chuc_vu, vai: x.vai }; });
}
/** Hỗ trợ / phản hồi gấp: ghi vào báo cáo của người gửi + bấm chuông người nhận. */
function bcGap_(nv, p) {
  var ds = bcNguoiNhanGap_(), nhan = ds.filter(function (x) { return [].concat(p.nhan || []).indexOf(x.id) >= 0 && x.id !== nv.id; });
  if (!nhan.length) return { ok: false, loi: 'Chọn người nhận (quản lý hoặc giám đốc).' };
  var nd = String(p.noi_dung || '').trim().slice(0, 3000); if (!nd && !p.tep) return { ok: false, loi: 'Nhập nội dung cần hỗ trợ.' };
  var tep = null; if (p.tep) { tep = bcLuuTep_(p.tep, nv); if (!tep.ok) return tep; }
  var ten = nhan.map(function (x) { return x.ten; }).join(', '), ma;
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = bcTab_();
    ma = 'BC' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    var o = { ma: ma, luc: bayGio_(), ngay: homNay_(), nv_id: nv.id, nguoi_bc: nv.ten || nv.ten_goi, nguoi: nv.ten || nv.ten_goi, vai: nv.vai, loai: 'gap', ma_viec: '', ten_viec: ten,
      noi_dung: nd, tep_ten: tep ? tep.ten : '', tep_id: tep ? tep.id : '', tep_mime: tep ? tep.mime : '', nhan: nhan.map(function (x) { return x.id; }).join(',') };
    sh.appendRow(BC.COT.map(function (c) { return o[c] == null ? '' : o[c]; }));
    demMoi_('NT7.bao_cao_one');
  } finally { lock.releaseLock(); }
  tbThem_(nv.ten || nv.ten_goi, '🆘 Cần hỗ trợ gấp — ' + (nv.ten || nv.ten_goi), nd + (tep ? '\n📎 ' + tep.ten : '') + '\n→ Mở Báo cáo để trả lời (mục "Hỗ trợ gấp gửi tôi").', 'nv', nhan.map(function (x) { return x.id; }), ten);
  return { ok: true, ma: ma, ten_nhan: ten };
}
