/**
 * Trang Việc gộp (anh chốt 16/12, V-261216-10): việc được giao + việc tôi giao trên 1 trang; Chủ thấy cả công ty.
 * Quyền: việc bắt đầu từ ai thì người đó (và Giám đốc) mới được Xác nhận hoàn thành / Làm lại / Bổ sung / Hủy.
 * Người nhận chỉ: Nhận việc (Đang làm) · Báo xong (Chờ duyệt) · Xin gia hạn · Phản hồi.
 * Việc hệ cũ (Telegram) chỉ xem — không ghi hệ cũ.
 */
var VIEC_NHAN_DUOC = ['Đang làm', 'Chờ duyệt', 'Xin gia hạn'];

function laNguoiGiao_(nv, r) { return nv.vai === 'chu' || r.nguoi_tao === (nv.ten_goi || nv.ten) || khopNguoi_(r.nguoi_tao, nv); }

/** Gắn vào GHI.viec_one.kiemSua — trả chuỗi lỗi hoặc ''. */
function viecKiemSua_(nv, cu, moi) {
  if (laNguoiGiao_(nv, cu)) return '';
  if (!khopNguoi_(cu.nguoi_nhan, nv)) return 'Chỉ người giao việc hoặc Giám đốc được sửa việc này.';
  if (Object.keys(moi).some(function (k) { return k !== 'trang_thai' && k !== 'ghi_chu'; })) return 'Người nhận chỉ đổi được trạng thái — đổi hạn / người nhận do người giao việc làm.';
  if (/hoan thanh|huy/.test(bo_dau_(cu.trang_thai))) return 'Việc đã đóng — chỉ người giao việc mở lại được.';
  if (moi.trang_thai === 'Chờ duyệt' && !coKetQua_(nv, cu)) return 'Cần nộp báo cáo kết quả (chữ / ảnh / file) rồi mới báo xong. Tải lại app nếu không thấy bảng báo cáo.';
  if (moi.trang_thai != null && VIEC_NHAN_DUOC.indexOf(moi.trang_thai) < 0) return 'Người nhận không tự tích Hoàn thành / Hủy được — bấm "Báo xong" để người giao xác nhận.';
  return '';
}

/* Báo xong phải kèm kết quả (anh 22/12): có dòng "✅ Kết quả" của người báo, gửi sau lần sửa việc gần nhất (bị "Làm lại" thì nộp mới). */
var KQ_DAU = '✅ Kết quả';
function coKetQua_(nv, cu) {
  var chuan = function (t) { return String(t || '').replace('T', ' '); }, moc = chuan(cu.sua_luc);
  return docBangSheet_('NT7', 'tien_do_viec_one').some(function (x) { return x.ma_viec === cu.ma && x.nv_id === nv.id && String(x.noi_dung).indexOf(KQ_DAU) === 0 && chuan(x.luc) >= moc; });
}

function viecTrang_(nv) {
  var chu = nv.vai === 'chu', moc = ngayCong_(homNay_(), -45);
  var gan = function (r, nguon) {
    var x = Object.assign({}, r); x._nguon = nguon;
    x.toi_nhan = khopNguoi_(r.nguoi_nhan, nv); x.toi_giao = r.nguoi_tao === (nv.ten_goi || nv.ten) || khopNguoi_(r.nguoi_tao, nv);
    x.quyen_giao = chu || x.toi_giao; x.quyen_nhan = x.toi_nhan; // hệ cũ cũng thao tác được (ghi viec_cu_one)
    return x;
  };
  var ds = docBang_('NT7', 'viec_one').map(function (r) { return gan(r, 'One'); })
    .concat(docBang_('NT7', 'viec').map(function (r) { return gan(r, 'hệ cũ'); }))
    .filter(function (x) {
      if (!chu && !x.toi_nhan && !x.toi_giao) return false;
      var dong = /huy/.test(bo_dau_(x.trang_thai)) || bcLaXong_(x.trang_thai);
      return !dong || String(ngayISO_(x.tao_luc) || '') >= moc; // việc đã đóng chỉ giữ 45 ngày
    });
  ds.sort(function (a, b) { var p = String(a.tao_luc || ''), q = String(b.tao_luc || ''); return p < q ? 1 : p > q ? -1 : 0; });
  ds = ds.slice(0, 600);
  var td = tdTheoViec_(), now = new Date(), ph = {}; try { ph = viecPhanHoi_(); } catch (e) {}
  ds.forEach(function (x) { x.ph = (ph[x.ma] || []).slice(-20); var l = td[x.ma] || []; x.td = l.slice(0, 15).map(tdGon_); x.td_so = l.length; x.td_ky = tdKy_(x, l, now); });
  return { ok: true, chu: chu, dong: ds };
}

/* ---------- Việc HỆ CŨ điều chỉnh trên One (anh duyệt 16/12, V-261216-12) ----------
 * Trạng thái / hạn / người nhận / ghi chú mới ghi vào NT7.viec_cu_one (1 dòng / mã việc) và PHỦ lên bảng viec khi đọc.
 * Sheet và bot Telegram cũ KHÔNG bị sửa. Quyền giống việc One (viecKiemSua_); Chủ đóng được hàng loạt. */
var VIEC_CU_COT = ['ma', 'trang_thai', 'han', 'nguoi_nhan', 'ghi_chu', 'nhan_luc', 'xong_luc', 'sua_luc', 'sua_boi', 'bao_cao'];
var VIEC_CU_PHU = ['trang_thai', 'han', 'nguoi_nhan', 'ghi_chu', 'nhan_luc', 'xong_luc', 'bao_cao'];
var VIEC_CU_SUA = ['trang_thai', 'han', 'nguoi_nhan', 'ghi_chu', 'bao_cao'];

/** Gọi từ docBang_('NT7','viec'): phủ thay đổi làm trên One lên việc hệ cũ. */
function viecCuPhu_(ds) {
  var ph = {}; docBangSheet_('NT7', 'viec_cu_one').forEach(function (r) { if (r.ma) ph[r.ma] = r; });
  if (!Object.keys(ph).length) return ds;
  return ds.map(function (r) {
    var o = ph[r.ma]; if (!o) return r;
    var x = Object.assign({}, r);
    VIEC_CU_PHU.forEach(function (k) { if (o[k] !== '' && o[k] != null) x[k] = o[k]; });
    x.sua_one = String(o.sua_boi || '') + ' ' + String(o.sua_luc || '').replace('T', ' ').slice(0, 16);
    return x;
  });
}

/** {ma: 'V…' | ['V…',…] (nhiều mã: chỉ Chủ), moi: {trang_thai?, han?, nguoi_nhan?, ghi_chu?}} */
/* ---------- BÁO CHUÔNG khi người nhận phản hồi việc (anh chốt 17/12 "Cả việc QL giao", V-261217-09) ----------
 * Người nhận Phản hồi / Nhận việc / Báo xong / Xin gia hạn / Cập nhật tiến độ → thông báo cá nhân cho người giao + Giám đốc (vai chu). */
function viecTim_(ma) { return docBang_('NT7', 'viec_one').concat(docBang_('NT7', 'viec')).filter(function (r) { return r.ma === ma; })[0] || null; }
function viecBao_(nv, vg, td, nd) {
  try {
    if (!vg || !khopNguoi_(vg.nguoi_nhan, nv) || vg.nguoi_tao === (nv.ten_goi || nv.ten) || khopNguoi_(vg.nguoi_tao, nv)) return;
    var ten = nv.ten_goi || nv.ten, nhan = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id !== nv.id && x.trang_thai !== 'nghi' && (x.vai === 'chu' || khopNguoi_(vg.nguoi_tao, x)); });
    if (!nhan.length) return;
    tbThem_(ten, td.replace('{ai}', ten) + ' [' + String(vg.viec || '').slice(0, 120) + ']', (nd ? String(nd).slice(0, 600) + '\n' : '') + 'Giao bởi ' + (vg.nguoi_tao || '—') + ' → Xem ở mục Việc.',
      'nv', nhan.map(function (x) { return x.id; }), nhan.map(function (x) { return x.ten_goi || x.ten; }).join(', '), 'viec:' + vg.ma);
  } catch (e) {}
}
/** Sau khi người nhận đổi trạng thái việc (One hoặc hệ cũ). */
function viecBaoTT_(nv, cu, moi) {
  if (!cu || moi.trang_thai == null || String(cu.trang_thai) === moi.trang_thai) return;
  var tt = moi.trang_thai, gc = String(moi.ghi_chu || '').split('\n').pop();
  if (tt === 'Chờ duyệt') viecBao_(nv, cu, '✅ {ai} báo xong việc — chờ xác nhận', '');
  else if (tt === 'Xin gia hạn') viecBao_(nv, cu, '⏳ {ai} xin gia hạn', gc.replace(/^\[[^\]]*\]\s*/, ''));
  else if (tt === 'Đang làm' && /cho nhan/.test(bo_dau_(cu.trang_thai))) viecBao_(nv, cu, '👍 {ai} đã nhận việc', '');
}
/** Phản hồi theo việc (bao_cao_one loai tl, ma_viec 'V:<mã>'). */
function viecPhanHoi_() {
  var m = {}; docBangSheet_('NT7', 'bao_cao_one').forEach(function (r) { if (r.loai === 'tl' && /^V:/.test(String(r.ma_viec))) (m[String(r.ma_viec).slice(2)] = m[String(r.ma_viec).slice(2)] || []).push(bcGon_(r)); });
  return m;
}

function viecCuSua_(nv, p) {
  var cuMot = !Array.isArray(p.ma) || p.ma.length === 1 ? viecTim_(String([].concat(p.ma)[0])) : null;
  var k = viecCuSua0_(nv, p);
  if (k.ok && cuMot && p.moi) viecBaoTT_(nv, cuMot, p.moi);
  return k;
}
/** Xác nhận hoàn thành / Hủy hàng loạt — việc One + hệ cũ (V-261218-06). {ma: [...], moi: {trang_thai}} */
function viecSuaNhieu_(nv, p) {
  var mas = [].concat(p.ma || []).map(String).filter(String).slice(0, 300), tt = String((p.moi || {}).trang_thai || '');
  if (!mas.length) return { ok: false, loi: 'Chưa chọn việc.' };
  if (['Hoàn thành', 'Đã hủy'].indexOf(tt) < 0) return { ok: false, loi: 'Hàng loạt chỉ Xác nhận hoàn thành / Hủy.' };
  var one = {}; docBang_('NT7', 'viec_one').forEach(function (r) { one[r.ma] = 1; });
  var maOne = mas.filter(function (m) { return one[m]; }), maCu = mas.filter(function (m) { return !one[m]; });
  var so = 0, loi = [];
  if (maOne.length) {
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var sh = soMoi_('NT7').getSheetByName('viec_one'), v = sh.getDataRange().getValues(), h = v[0], iMa = h.indexOf('ma'), moi = { trang_thai: tt }, can = {};
      maOne.forEach(function (m) { can[m] = 1; });
      for (var r = 1; r < v.length; r++) {
        var ma = String(v[r][iMa]); if (!can[ma]) continue; delete can[ma];
        var cu = {}; h.forEach(function (k, i) { cu[k] = v[r][i]; });
        var lk = viecKiemSua_(nv, cu, moi); if (lk) { loi.push(ma + ': ' + lk); continue; }
        v[r][h.indexOf('trang_thai')] = tt; klMoc_(cu, moi, v[r], h);
        var iL = h.indexOf('sua_luc'), iB = h.indexOf('sua_boi'); if (iL >= 0) v[r][iL] = bayGio_(); if (iB >= 0) v[r][iB] = nv.ten_goi || nv.ten;
        sh.getRange(r + 1, 1, 1, h.length).setNumberFormat('@').setValues([v[r].map(String)]); so++;
      }
      if (so) { demMoi_('NT7.viec_one'); nhatKy_(nv.id, 'sua_nhieu_viec_one', 'NT7.viec_one', maOne.slice(0, 20).join(','), null, moi); }
    } finally { lock.releaseLock(); }
  }
  if (maCu.length) { var k = viecCuSua0_(nv, { ma: maCu, moi: { trang_thai: tt } }); so += k.so || 0; loi = loi.concat(k.loi_mot || (k.ok ? [] : [k.loi])); }
  if (!so) return { ok: false, loi: loi[0] || 'Không đổi được việc nào.', loi_mot: loi };
  return { ok: true, so: so, loi_mot: loi };
}

function viecCuSua0_(nv, p) {
  var mas = [].concat(p.ma || []).map(String).filter(String).slice(0, 300);
  if (!mas.length) return { ok: false, loi: 'Chưa chọn việc.' };
  // hàng loạt: từ 18/12 (V-261218-06) quản lý cũng làm được — quyền xét TỪNG việc ở viecKiemSua_ (chỉ việc mình giao)
  var g = GHI.viec_one, moi = {};
  try { Object.keys(p.moi || {}).forEach(function (k) { if (VIEC_CU_SUA.indexOf(k) < 0) throw new Error('Không sửa được cột ' + k); moi[k] = kiemGT_(k, g.sua[k], p.moi[k]); }); }
  catch (e) { return { ok: false, loi: e.message }; }
  if (!Object.keys(moi).length) return { ok: false, loi: 'Không có gì để sửa.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var goc = {}; docBang_('NT7', 'viec').forEach(function (r) { goc[r.ma] = r; }); // đã phủ thay đổi cũ
    var sh = tabMoi_('NT7', 'viec_cu_one');
    if (sh.getLastRow() === 0) { sh.appendRow(VIEC_CU_COT); sh.getRange(1, 1, sh.getMaxRows(), VIEC_CU_COT.length).setNumberFormat('@'); }
    var v = sh.getDataRange().getValues(), h = v[0], vt = {};
    for (var i = 1; i < v.length; i++) vt[String(v[i][0])] = i;
    var so = 0, loi = [], them = [];
    mas.forEach(function (ma) {
      var cu = goc[ma]; if (!cu) { loi.push(ma + ': không thấy việc'); return; }
      var lk = viecKiemSua_(nv, cu, moi); if (lk) { loi.push((mas.length > 1 ? ma + ': ' : '') + lk); return; }
      var row = vt[ma] != null ? v[vt[ma]].slice() : h.map(function (c) { return c === 'ma' ? ma : ''; });
      Object.keys(moi).forEach(function (k) { row[h.indexOf(k)] = String(moi[k]); });
      if (moi.trang_thai != null) {
        if (!row[h.indexOf('nhan_luc')] && cu.nhan_luc) row[h.indexOf('nhan_luc')] = String(cu.nhan_luc);
        klMoc_(cu, moi, row, h);
      }
      row[h.indexOf('sua_luc')] = bayGio_(); row[h.indexOf('sua_boi')] = nv.ten_goi || nv.ten;
      if (vt[ma] != null) sh.getRange(vt[ma] + 1, 1, 1, row.length).setValues([row]); else them.push(row);
      so++;
    });
    if (them.length) sh.getRange(sh.getLastRow() + 1, 1, them.length, h.length).setValues(them);
    if (so) { demMoi_('NT7.viec'); nhatKy_(nv.id, 'sua_viec_cu', 'viec_cu_one', mas.slice(0, 20).join(','), null, moi); }
    if (!so) return { ok: false, loi: loi[0] || 'Không sửa được.' };
    return { ok: true, so: so, loi_mot: loi };
  } finally { lock.releaseLock(); }
}

/** Mở file đính kèm của việc: người giao, người nhận, Giám đốc (V-261216-13). */
function viecTep_(nv, p) {
  var r = docBang_('NT7', 'viec_one').filter(function (x) { return x.tep_id && x.tep_id === p.id; })[0];
  if (!r) { var t = docBangSheet_('NT7', 'tien_do_viec_one').filter(function (x) { return x.tep_id && x.tep_id === p.id; })[0]; // file của lần cập nhật tiến độ
    if (t) { r = docBang_('NT7', 'viec_one').concat(docBang_('NT7', 'viec')).filter(function (x) { return x.ma === t.ma_viec; })[0]; if (r) r = Object.assign({}, r, { tep_id: t.tep_id, tep_ten: t.tep_ten }); } }
  if (!r) return { ok: false, loi: 'Không thấy file.' };
  if (!laNguoiGiao_(nv, r) && !khopNguoi_(r.nguoi_nhan, nv)) return { ok: false, loi: 'Không có quyền xem file này.' };
  var b = DriveApp.getFileById(r.tep_id).getBlob();
  if (b.getBytes().length > BC.TEP_TOI_DA) return { ok: false, loi: 'File lớn quá, mở trên Drive.' };
  return { ok: true, ten: r.tep_ten, mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
}

/* ---------- BÁO CÁO TIẾN ĐỘ việc giao (anh duyệt 17/12, V-261217-03) ----------
 * viec_one.bao_cao / viec_cu_one.bao_cao: 'Không' | 'Hằng ngày' | 'Hằng tuần'.
 * Mỗi lần cập nhật ghi 1 dòng NT7.tien_do_viec_one. Hạn: ngày → trước 21:00 (bỏ Chủ nhật); tuần → trước 21:00 thứ Bảy.
 * Chỉ nhắc (chuông), không phạt. Chỉ tính việc đang làm / xin gia hạn. */
var TD = { COT: ['ma', 'luc', 'ngay', 'tuan', 'ma_viec', 'nguon', 'nv_id', 'nguoi', 'noi_dung', 'phan_tram', 'tep_ten', 'tep_id', 'tep_mime'], GIO_HAN: 21, GIO_NHAC: 16 };

function tdTheoViec_() {
  var m = {}; docBangSheet_('NT7', 'tien_do_viec_one').forEach(function (r) { if (r.ma_viec) (m[r.ma_viec] = m[r.ma_viec] || []).push(r); });
  Object.keys(m).forEach(function (k) { m[k].sort(function (a, b) { return String(a.luc) < String(b.luc) ? 1 : -1; }); });
  return m;
}
/** Tình trạng báo tiến độ kỳ hiện tại của 1 việc. */
function tdKy_(r, ds, now) {
  var kieu = String(r.bao_cao || ''), ngay = /ngay/.test(bo_dau_(kieu)), tuan = /tuan/.test(bo_dau_(kieu));
  if (!ngay && !tuan) return null;
  var tz = ONE_TZ_(), nay = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), gio = Number(Utilities.formatDate(now, tz, 'H')), thu = Number(Utilities.formatDate(now, tz, 'u'));
  var dangLam = /dang lam|gia han/.test(bo_dau_(r.trang_thai));
  var daBao = (ds || []).some(function (x) { return ngay ? String(x.ngay) === nay : String(x.tuan) === tuanISO_(nay); });
  var can = dangLam && !daBao && !(ngay && thu === 7);
  return { kieu: ngay ? 'ngay' : 'tuan', da_bao: daBao, can: can,
    nhac: can && (ngay ? gio >= TD.GIO_NHAC : thu >= 5),
    qua_han: can && (ngay ? gio >= TD.GIO_HAN : (thu === 6 && gio >= TD.GIO_HAN) || thu === 7) };
}
function tdGon_(x) { return { luc: String(x.luc).replace('T', ' ').slice(0, 16), nguoi: x.nguoi, nd: x.noi_dung, pt: x.phan_tram, tep_ten: x.tep_ten, tep_id: x.tep_id }; }

/** {ma_viec, noi_dung, phan_tram?, tep?} — người nhận (hoặc người giao / Chủ) cập nhật tiến độ. */
function tdGui_(nv, p) {
  var ma = String(p.ma_viec || ''), nd = String(p.noi_dung || '').trim().slice(0, 3000);
  var kq = !!p.ket_qua; // báo cáo kết quả khi Báo xong: chữ hoặc file, mỗi file 1 lần gửi
  if (!nd && !(kq && p.tep && p.tep.b64)) return { ok: false, loi: 'Nhập nội dung đã làm.' };
  if (kq) nd = KQ_DAU + (nd ? ': ' + nd : ' (file đính kèm)');
  var pt = kq ? '100' : String(p.phan_tram == null ? '' : p.phan_tram).trim();
  if (pt && !(/^\d{1,3}$/.test(pt) && Number(pt) <= 100)) return { ok: false, loi: '% hoàn thành là số 0–100.' };
  var nguon = 'One', r = docBang_('NT7', 'viec_one').filter(function (x) { return x.ma === ma; })[0];
  if (!r) { r = docBang_('NT7', 'viec').filter(function (x) { return x.ma === ma; })[0]; nguon = 'hệ cũ'; }
  if (!r) return { ok: false, loi: 'Không thấy việc.' };
  if (!khopNguoi_(r.nguoi_nhan, nv) && !laNguoiGiao_(nv, r)) return { ok: false, loi: 'Chỉ người nhận / người giao việc cập nhật được tiến độ.' };
  if (/hoan thanh|huy/.test(bo_dau_(r.trang_thai))) return { ok: false, loi: 'Việc đã đóng.' };
  var tep = null; if (p.tep && p.tep.b64) { tep = bcLuuTep_(p.tep, nv); if (!tep.ok) return tep; }
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = tabMoi_('NT7', 'tien_do_viec_one');
    if (sh.getLastRow() === 0) { sh.appendRow(TD.COT); sh.getRange(1, 1, sh.getMaxRows(), TD.COT.length).setNumberFormat('@'); sh.setFrozenRows(1); }
    var luc = bayGio_(), ngay = luc.slice(0, 10);
    var o = { ma: 'TD' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10), luc: luc, ngay: ngay, tuan: tuanISO_(ngay),
      ma_viec: ma, nguon: nguon, nv_id: nv.id, nguoi: nv.ten_goi || nv.ten, noi_dung: nd, phan_tram: pt,
      tep_ten: tep ? tep.ten : '', tep_id: tep ? tep.id : '', tep_mime: tep ? tep.mime : '' };
    sh.getRange(sh.getLastRow() + 1, 1, 1, TD.COT.length).setNumberFormat('@').setValues([TD.COT.map(function (k) { return String(o[k]); })]);
  } finally { lock.releaseLock(); }
  if (!kq) viecBao_(nv, r, '📈 {ai} cập nhật tiến độ' + (pt ? ' ' + pt + '%' : ''), nd + (tep ? ' (📎 ' + tep.ten + ')' : ''));
  return { ok: true, ma: o.ma, dong: tdGon_(o) };
}
