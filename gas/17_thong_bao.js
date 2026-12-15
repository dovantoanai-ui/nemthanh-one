/**
 * THÔNG BÁO (chuông) — anh giao 15/12/2026: quản lý (chu / ql) gửi cho cả công ty, 1 phòng ban, hoặc vài nhân viên.
 * NT7.thong_bao_one (tin) + NT7.thong_bao_doc_one (ai đã đọc). Chỉ thêm dòng.
 */
var TB = { COT: ['ma', 'luc', 'nguoi_gui', 'tieu_de', 'noi_dung', 'pham_vi', 'gia_tri', 'ten_nhan'], COT_DOC: ['ma_tb', 'nv_id', 'luc'], NGAY_GIU: 45 };
function tbChoToi_(r, nv) {
  if (r.pham_vi === 'all') return true;
  var gt = String(r.gia_tri || '').split(',');
  if (r.pham_vi === 'pb') return dsPB_(nv).some(function (p) { return gt.indexOf(p) >= 0; });
  if (r.pham_vi === 'nv') return gt.indexOf(nv.id) >= 0;
  return false;
}
function tbDs_(nv) {
  var tu = ngayLui_(TB.NGAY_GIU), da = {};
  docBangSheet_('NT7', 'thong_bao_doc_one').forEach(function (r) { if (r.nv_id === nv.id) da[r.ma_tb] = 1; });
  var ds = docBangSheet_('NT7', 'thong_bao_one').filter(function (r) { return String(r.luc).slice(0, 10) >= tu && (tbChoToi_(r, nv) || r.nguoi_gui === (nv.ten_goi || nv.ten)); })
    .reverse().slice(0, 60).map(function (r) { return { ma: r.ma, luc: String(r.luc).replace('T', ' ').slice(0, 16), gui: r.nguoi_gui, td: r.tieu_de, nd: r.noi_dung, nhan: r.ten_nhan, da_doc: !!da[r.ma] || r.nguoi_gui === (nv.ten_goi || nv.ten) }; });
  return { ok: true, ds: ds, chua_doc: ds.filter(function (x) { return !x.da_doc; }).length, gui_duoc: nv.vai === 'chu' || nv.vai === 'ql' };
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
function tbThem_(gui, td, nd, pv, gt, ten) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = tabMoi_('NT7', 'thong_bao_one');
    if (sh.getLastRow() === 0) { sh.appendRow(TB.COT); sh.getRange(1, 1, sh.getMaxRows(), TB.COT.length).setNumberFormat('@'); }
    var ma = 'TB' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    sh.appendRow([ma, bayGio_(), gui, td, nd, pv, [].concat(gt || []).join(','), ten]);
    return ma;
  } finally { lock.releaseLock(); }
}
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
