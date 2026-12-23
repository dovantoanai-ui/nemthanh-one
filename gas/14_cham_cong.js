/**
 * CHẤM CÔNG trên One + BẢNG CÔNG từng người (anh giao 09/12/2026). Ghi vào sổ MỚI NT6 (không ghi Sheet cũ).
 * Người phải chấm = nhân viên vai 'nv', đang làm, chức vụ khác "Nghỉ việc". Quản lý (Toàn, Tâm, Hiển, Cường = vai chu / ql) KHÔNG chấm.
 * Chống chấm hộ giống app cũ (33_cham_cong): khóa máy (1 máy gắn 1 người) · chỉ chấm trong 300 m quanh Văn phòng / Kho HN / Kho TH
 *   (ngoài vùng hoặc không GPS → TỪ CHỐI, vẫn ghi dòng) · ảnh selfie · giờ lấy theo máy chủ.
 * Bảng công tính GIỐNG app cũ (52_ngay_cong, anh chốt 07/12):
 *   1 công = ngày có lần Vào ca hoặc Kết ca hợp lệ (OK). Thiếu kết ca vẫn tính công (ô vàng nhắc). TỪ CHỐI không tính.
 *   Ngày làm T2–T7; Chủ nhật có chấm vẫn tính ("làm ngày nghỉ"). Vắng = T2–T7 đã qua, từ ngày chấm hợp lệ đầu tiên, không có công.
 *   Muộn = vào sau 08:15 (mọi người, cả kho Thanh Hóa) — chỉ hiển thị, không trừ công. Lý do được Duyệt → ngày chưa có công được tính 1 công.
 * Nguồn: chấm công hệ cũ (NT6.cham_cong + cham_cong_gan_day, lý do NT6.cham_cong_ly_do) GỘP với chấm trên One (NT6.cham_cong_one, ly_do_cc_one).
 */
var CC = {
  BAN_KINH_M: 300, GPS_KEM_M: 200, LECH_GIO_PHUT: 5, ANH_TOI_DA: 48000,
  DIEM: [['Văn phòng', 20.981812, 105.853437], ['Kho HN', 21.038, 105.800], ['Kho TH', 19.777361, 105.783833]],
  MUON: { _: '08:15' }, // mọi người kể cả kho Thanh Hóa (anh chốt 17/10, app Điều hành cũ 09_van_hanh)
  COT: ['ma', 'luc', 'ngay', 'nv_id', 'nv', 'kieu', 'ket_qua', 'canh_bao', 'noi', 'cach_m', 'toa_do', 'sai_so_m', 'ma_may', 'co_anh', 'gio_may', 'lech_phut', 'ma_su_kien'],
  COT_MAY: ['ma_may', 'nv_id', 'nv', 'dang_ky_luc', 'lan_cuoi', 'trang_thai'],
  COT_LD: ['ma', 'gui_luc', 'ngay', 'nv_id', 'nv', 'loai', 'ghi_chu', 'trang_thai', 'nguoi_duyet', 'duyet_luc', 'ghi_chu_duyet'],
  LOAI_LD: ['Công tác', 'Quên chấm', 'Máy / camera / GPS lỗi', 'Nghỉ phép', 'Khác']
};

function phaiCham_(x) { return x && x.vai === 'nv' && x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc' && !sgRieng_(x); }
function xemHetCong_(nv) { return nv.vai === 'chu' || nv.vai === 'ql' || dsPB_(nv).indexOf('ke-toan') >= 0; }
function ccKhoang_(a1, o1, a2, o2) {
  var R = 6371000, r = Math.PI / 180, da = (a2 - a1) * r, dO = (o2 - o1) * r;
  var h = Math.sin(da / 2) * Math.sin(da / 2) + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dO / 2) * Math.sin(dO / 2);
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}
function ccNoi_(toaDo) {
  var m = String(toaDo || '').match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/); if (!m) return { noi: '', cach: null };
  var tot = { noi: '', cach: 1e12 };
  CC.DIEM.forEach(function (d) { var k = ccKhoang_(+m[1], +m[2], d[1], d[2]); if (k < tot.cach) tot = { noi: d[0], cach: k }; });
  return tot;
}
function ccBang_(ten, cot) { var sh = tabMoi_('NT6', ten); if (sh.getLastRow() === 0) { sh.appendRow(cot); sh.getRange(1, 1, sh.getMaxRows(), cot.length).setNumberFormat('@'); sh.setFrozenRows(1); } return sh; }

/** Màn chấm công hôm nay của người đang đăng nhập. */
function ccHomNay_(nv) {
  var nay = homNay_(), toi = ccLuot_(nv, nay, nay)[nay] || [];
  return { ok: true, phai_cham: phaiCham_(nv), hom_nay: nay, ban_kinh: CC.BAN_KINH_M, diem: CC.DIEM, luot: toi };
}

/** Chấm vào / ra. p = {kieu:'vao'|'ra', ma_may, lat, lng, sai_so, anh, gio_may, ma_su_kien} */
function ccCham_(nv, p) {
  if (!phaiCham_(nv)) return { ok: false, loi: 'Cấp quản lý không cần chấm công.' };
  if (p.kieu !== 'vao' && p.kieu !== 'ra') return { ok: false, loi: 'Thiếu kiểu chấm.' };
  var maMay = String(p.ma_may || '').slice(0, 40); if (maMay.length < 8) return { ok: false, loi: 'Thiếu mã máy.' };
  var msk = String(p.ma_su_kien || '').slice(0, 40);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = ccBang_('cham_cong_one', CC.COT);
    if (msk) { var cu = docBangSheet_('NT6', 'cham_cong_one').filter(function (r) { return r.ma_su_kien === msk; })[0]; if (cu) return { ok: true, lap_lai: true, dong: cu }; }
    var luc = bayGio_(), nay = luc.slice(0, 10), canh = [], kq = 'OK';
    // khóa máy
    var shM = ccBang_('cham_cong_may_one', CC.COT_MAY), mays = docBangSheet_('NT6', 'cham_cong_may_one');
    var may = mays.filter(function (r) { return r.ma_may === maMay && r.trang_thai !== 'Huy'; })[0];
    if (may && may.nv_id !== nv.id) { kq = 'TU CHOI'; canh.push('Máy này đã gắn cho ' + may.nv + ' — không chấm hộ được'); }
    if (!may) { shM.appendRow([maMay, nv.id, nv.ten_goi || nv.ten, luc, luc, 'Dang dung']); canh.push('máy mới'); }
    else if (may.nv_id === nv.id) { var i = mays.indexOf(may); shM.getRange(i + 2, 5).setValue(luc); }
    // GPS
    var lat = Number(p.lat), lng = Number(p.lng), ss = Math.round(Number(p.sai_so) || 0), noi = '', cach = '';
    if (!isFinite(lat) || !isFinite(lng) || (!lat && !lng)) { kq = 'TU CHOI'; canh.push('không có GPS'); }
    else { var n = ccNoi_(lat + ',' + lng); noi = n.noi; cach = n.cach;
      if (n.cach > CC.BAN_KINH_M) { kq = 'TU CHOI'; canh.push('cách ' + n.noi + ' ' + n.cach + ' m (chỉ chấm trong ' + CC.BAN_KINH_M + ' m)'); }
      if (ss > CC.GPS_KEM_M) canh.push('GPS kém ±' + ss + ' m'); }
    // giờ máy
    var lech = '';
    if (p.gio_may) { var gm = new Date(p.gio_may).getTime(); if (isFinite(gm)) { lech = Math.round((gm - Date.now()) / 60000); if (Math.abs(lech) > CC.LECH_GIO_PHUT) canh.push('giờ điện thoại lệch ' + lech + ' phút'); } }
    // ảnh
    var anh = String(p.anh || ''), coAnh = /^data:image\/jpeg;base64,/.test(anh) && anh.length <= CC.ANH_TOI_DA;
    if (!coAnh) canh.push('không có ảnh selfie' + (p.ly_do_anh ? ': ' + String(p.ly_do_anh).slice(0, 200) : ''));
    // trùng lượt
    // 2 tuần đầu chấm song song app cũ + One (anh chốt 09/12): chỉ xét trùng trong các lượt trên One
    var luot = (ccLuot_(nv, nay, nay)[nay] || []).filter(function (x) { return x.nguon === 'One'; }), daVao = luot.some(function (x) { return x.kieu === 'vao' && x.ok; });
    if (p.kieu === 'vao' && daVao) canh.push('vào ca lần 2');
    if (p.kieu === 'ra' && !daVao) canh.push('kết ca khi chưa vào ca');
    var ma = 'CC' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    var dong = [ma, luc, nay, nv.id, nv.ten_goi || nv.ten, p.kieu === 'vao' ? 'Vao ca' : 'Ket ca', kq, canh.join('; '), noi, cach, isFinite(lat) && lat ? lat.toFixed(6) + ',' + lng.toFixed(6) : '', ss || '', maMay, coAnh ? 'co' : '', p.gio_may || '', lech, msk];
    sh.appendRow(dong);
    if (coAnh) ccBang_('cham_cong_anh_one', ['ma', 'anh']).appendRow([ma, anh]);
    demMoi_('NT6.cham_cong_one');
    if (kq === 'OK') PropertiesService.getScriptProperties().setProperty('ONE_CC_GUI|' + ma, String(Date.now())); // chờ gửi sang app cũ
    var o = {}; CC.COT.forEach(function (c, i) { o[c] = dong[i]; });
    return { ok: kq === 'OK', ket_qua: kq, loi: kq === 'OK' ? '' : 'Bị từ chối: ' + canh.join('; '), canh_bao: canh.join('; '), dong: o };
  } finally { lock.releaseLock(); }
}

/** Gom các lượt chấm (cũ + One) của 1 người theo ngày: {ngay: [{gio, kieu:'vao'|'ra', ok, noi, nguon, canh_bao, ma}]} */
function ccLuot_(nv, tu, den, sanCo) {
  var ra = {}, khoa = [bo_dau_(nv.ten_goi), bo_dau_(nv.ten)].filter(String);
  var cua = function (ten) { var a = bo_dau_(ten); return a && khoa.indexOf(a) >= 0; }; // khớp ĐÚNG tên gọi / họ tên (tránh 'Quang' lọt vào 'Nguyễn Quang Huy')
  var them = function (d, x) { (ra[d] = ra[d] || []).push(x); };
  var src = sanCo || ccNguon_();
  src.cu.forEach(function (r) {
    var d = ngayISO_(r.ngay); if (!d || d < tu || d > den || !cua(r.nv)) return;
    var n = ccNoi_(r.toa_do), ln = bo_dau_(r.loi_nhan); if (!n.noi || n.cach > CC.BAN_KINH_M) n.noi = /kho th/.test(ln) ? 'Kho TH' : /kho hn/.test(ln) ? 'Kho HN' : '';
    them(d, { gio: gioCua_(r.gio_cham_chuan), kieu: /vao/.test(bo_dau_(r.kieu)) ? 'vao' : 'ra', ok: String(r.ket_qua).toUpperCase() === 'OK', noi: n.noi, nguon: 'app cũ', canh_bao: r.canh_bao || '', ma: r.ma_su_kien || '' });
  });
  src.moi.forEach(function (r) {
    var d = ngayISO_(r.ngay); if (!d || d < tu || d > den || r.nv_id !== nv.id) return;
    them(d, { gio: gioCua_(r.luc), kieu: r.kieu === 'Vao ca' ? 'vao' : 'ra', ok: r.ket_qua === 'OK', noi: r.noi, nguon: 'One', canh_bao: r.canh_bao || '', ma: r.ma });
  });
  Object.keys(ra).forEach(function (d) { ra[d].sort(function (a, b) { return a.gio < b.gio ? -1 : 1; }); });
  return ra;
}
function ccNguon_() {
  var cu = docBangSheet_('NT6', 'cham_cong'), co = {};
  var laOne = function (r) { return String(r.ma_su_kien || '').indexOf('ONE-') === 0; }; // dòng One gửi sang app cũ: đã đếm ở cham_cong_one
  cu.forEach(function (r) { co[r._dong] = 1; });
  docBangSheet_('NT6', 'cham_cong_gan_day').forEach(function (r) { if (!co[r._dong]) cu.push(r); });
  var ldCu = docBangSheet_('NT6', 'cham_cong_ly_do'), ldMoi = docBangSheet_('NT6', 'ly_do_cc_one');
  cu = cu.filter(function (r) { return !laOne(r); });
  return { cu: cu, moi: docBangSheet_('NT6', 'cham_cong_one'), ld_cu: ldCu, ld_moi: ldMoi };
}

/** Bảng công tháng của 1 người. */
function ccCongNguoi_(nv, thang, src) {
  var tu = thang + '-01', den = Utilities.formatDate(new Date(+thang.slice(0, 4), +thang.slice(5, 7), 0), ONE_TZ_(), 'yyyy-MM-dd'), nay = homNay_();
  var luot = ccLuot_(nv, '2000-01-01', den, src);
  var dau = Object.keys(luot).filter(function (d) { return luot[d].some(function (x) { return x.ok; }); }).sort()[0] || '';
  var khoa = [bo_dau_(nv.ten_goi), bo_dau_(nv.ten)];
  var ld = {};
  src.ld_cu.forEach(function (r) { if (khoa.indexOf(bo_dau_(r.nv)) < 0) return; var d = ngayISO_(r.ngay_cong); if (d) ld[d] = { tt: r.trang_thai === 'Duyet' ? 'Duyệt' : r.trang_thai === 'Tu choi' ? 'Từ chối' : 'Chờ duyệt', loai: r.loai, ghi_chu: r.ghi_chu, nguon: 'app cũ' }; });
  src.ld_moi.forEach(function (r) { if (r.nv_id !== nv.id) return; var d = ngayISO_(r.ngay); if (d) ld[d] = { tt: r.trang_thai, loai: r.loai, ghi_chu: r.ghi_chu, nguon: 'One', ma: r.ma }; });
  var t = { cong: 0, muon: 0, vang: 0, thieu_ra: 0, thieu_vao: 0, ngay_nghi: 0, tu_choi: 0, cho_duyet: 0 }, ngays = [];
  for (var d = tu; d <= den; d = ngayCong_(d, 1)) {
    var ls = luot[d] || [], ok = ls.filter(function (x) { return x.ok; }), thu = new Date(d + 'T00:00:00').getDay();
    var vao = ok.filter(function (x) { return x.kieu === 'vao'; })[0], raL = ok.filter(function (x) { return x.kieu === 'ra'; }).slice(-1)[0];
    var c = { ngay: d, thu: thu, vao: vao ? vao.gio : '', ra: raL ? raL.gio : '', noi: (vao || raL || {}).noi || '', cong: 0, ghi: [], tu_choi: ls.length - ok.length, ly_do: ld[d] || null, tuong_lai: d > nay };
    if (ok.length) { c.cong = 1; }
    else if (ld[d] && ld[d].tt === 'Duyệt') { c.cong = 1; c.ghi.push('công theo lý do đã duyệt'); }
    if (vao && vao.gio > (CC.MUON[c.noi] || CC.MUON._)) { c.muon = 1; t.muon++; c.ghi.push('muộn'); }
    if (vao && !raL && d < nay) { c.thieu_ra = 1; t.thieu_ra++; c.ghi.push('thiếu kết ca'); }
    if (raL && !vao) { c.thieu_vao = 1; t.thieu_vao++; c.ghi.push('thiếu vào ca'); }
    if (thu === 0 && c.cong) { t.ngay_nghi++; c.ghi.push('làm ngày nghỉ'); }
    if (!c.cong && thu !== 0 && d < nay && dau && d >= dau) { c.vang = 1; t.vang++; }
    if (c.tu_choi) { t.tu_choi++; c.ghi.push('có lần chấm bị từ chối'); }
    if (ld[d] && ld[d].tt === 'Chờ duyệt') t.cho_duyet++;
    t.cong += c.cong; ngays.push(c);
  }
  return { nv_id: nv.id, ten: nv.ten_goi || nv.ten, ten_day: nv.ten, chuc_vu: nv.chuc_vu, khoi: nv.khoi || '', tong: t, ngays: ngays };
}

/** API bảng công: {thang:'yyyy-MM', nv_id?}. Người thường chỉ xem mình; Chủ / Quản lý / Kế toán xem mọi người. */
function bangCong_(nv, p) {
  var thang = /^\d{4}-\d{2}$/.test(p.thang || '') ? p.thang : homNay_().slice(0, 7), src = ccNguon_();
  var dsNV = docBang_('NT1', 'nhan_vien').filter(phaiCham_), xem = xemHetCong_(nv);
  var ai = xem && p.nv_id ? dsNV.filter(function (x) { return x.id === p.nv_id; })[0] : (phaiCham_(nv) ? nv : null);
  var kq = { ok: true, thang: thang, xem_het: xem, phai_cham: phaiCham_(nv), loai_ly_do: CC.LOAI_LD };
  if (ai) kq.nguoi = ccCongNguoi_(ai, thang, src);
  if (xem) kq.tong_hop = dsNV.map(function (x) { var c = ccCongNguoi_(x, thang, src); return { nv_id: x.id, ten: c.ten, chuc_vu: c.chuc_vu, khoi: c.khoi, tong: c.tong }; })
    .sort(function (a, b) { return a.khoi < b.khoi ? -1 : a.khoi > b.khoi ? 1 : a.ten < b.ten ? -1 : 1; });
  if (xem) kq.cho_duyet = src.ld_moi.filter(function (r) { return r.trang_thai === 'Chờ duyệt'; }).map(function (r) { return { ma: r.ma, ngay: ngayISO_(r.ngay), nv: r.nv, loai: r.loai, ghi_chu: r.ghi_chu, gui_luc: r.gui_luc }; });
  return kq;
}

/** Gửi lý do cho 1 ngày (≤ 7 ngày trước). */
function ccLyDo_(nv, p) {
  if (!phaiCham_(nv)) return { ok: false, loi: 'Cấp quản lý không cần chấm công.' };
  var nay = homNay_(), d = ngayISO_(p.ngay), gc = String(p.ghi_chu || '').trim();
  if (!d || d > nay || d < ngayCong_(nay, -7)) return { ok: false, loi: 'Chỉ gửi lý do cho ngày trong 7 ngày gần đây.' };
  if (CC.LOAI_LD.indexOf(p.loai) < 0) return { ok: false, loi: 'Chọn loại lý do.' };
  if (gc.length < 5) return { ok: false, loi: 'Ghi rõ lý do (ít nhất 5 chữ).' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = ccBang_('ly_do_cc_one', CC.COT_LD);
    var trung = docBangSheet_('NT6', 'ly_do_cc_one').some(function (r) { return r.nv_id === nv.id && ngayISO_(r.ngay) === d && r.trang_thai !== 'Từ chối'; });
    if (trung) return { ok: false, loi: 'Ngày này đã có lý do đang chờ / đã duyệt.' };
    var ma = 'LD' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss');
    sh.appendRow([ma, bayGio_(), d, nv.id, nv.ten_goi || nv.ten, p.loai, gc.slice(0, 500), 'Chờ duyệt', '', '', '']);
    return { ok: true, ma: ma };
  } finally { lock.releaseLock(); }
}

/** Duyệt / từ chối lý do (Chủ, Quản lý). */
function ccDuyet_(nv, p) {
  if (nv.vai !== 'chu' && nv.vai !== 'ql') return { ok: false, loi: 'Chỉ quản lý duyệt được.' };
  if (['Duyệt', 'Từ chối'].indexOf(p.trang_thai) < 0) return { ok: false, loi: 'Trạng thái sai.' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var ds = docBangSheet_('NT6', 'ly_do_cc_one'), i = -1;
    ds.forEach(function (r, k) { if (r.ma === p.ma) i = k; });
    if (i < 0) return { ok: false, loi: 'Không thấy lý do.' };
    tabMoi_('NT6', 'ly_do_cc_one').getRange(i + 2, 8, 1, 4).setValues([[p.trang_thai, nv.ten_goi || nv.ten, bayGio_(), String(p.ghi_chu || '').slice(0, 300)]]);
    nhatKy_(nv.id, 'duyet_ly_do_cc', 'ly_do_cc_one', p.ma, ds[i].trang_thai, p.trang_thai);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** Xem ảnh selfie 1 lượt chấm trên One (Chủ / Quản lý / chính người đó). */
function ccAnh_(nv, p) {
  var r = docBangSheet_('NT6', 'cham_cong_one').filter(function (x) { return x.ma === p.ma; })[0];
  if (!r) return { ok: false, loi: 'Không thấy lượt chấm.' };
  if (r.nv_id !== nv.id && nv.vai !== 'chu' && nv.vai !== 'ql') return { ok: false, loi: 'Không có quyền.' };
  var a = docBangSheet_('NT6', 'cham_cong_anh_one').filter(function (x) { return x.ma === p.ma; })[0];
  return { ok: true, anh: a ? a.anh : '' };
}
