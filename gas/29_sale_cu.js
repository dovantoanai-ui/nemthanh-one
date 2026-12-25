/**
 * ĐƠN ĐẶT về kho · GHÉ THĂM có ảnh · CỬA HÀNG MỚI · GHI CHÚ cửa hàng (V-261222-06 đợt 2; anh duyệt "OK code" 22/12/2026).
 * Gửi qua ĐÚNG cửa app sale / giao hàng cũ đang dùng (vandon_ghi, vandon_len_don, ghe_tham, ch_moi, ch_note). Không ghi thẳng Sheet cũ.
 */
function ldTP_(nv) { return nv.vai === 'ql' && bo_dau_(nv.khoi) === 'kinh doanh'; } // trưởng phòng sale
function coSale_(nv) { return coQuyenPB_(nv, 'kinh-doanh') || coQuyenPB_(nv, 'giao-van') || ldTP_(nv); } // + trưởng phòng sale (anh 25/12/2026)

/* Đơn đặt trên One → Don_phat_sinh. maDon 'ONE-<mã>' để app cũ chống ghi đôi khi gửi lại. */
function donGui_(ma) {
  var p = PropertiesService.getScriptProperties(), k = 'ONE_DON_GUI|' + ma, lock = LockService.getScriptLock(), c = CacheService.getScriptCache();
  if (!p.getProperty(k)) return { ok: true, da_gui: true };
  lock.waitLock(20000);
  try { if (c.get(k)) return { ok: true, dang_gui: true }; c.put(k, '1', 120); } finally { lock.releaseLock(); }
  try {
    var ds = docBangSheet_('NT2', 'don_dat_one').filter(function (r) { return r.ma === ma && r.trang_thai !== 'Hủy'; });
    if (!ds.length) { p.deleteProperty(k); return { ok: true }; }
    var d0 = ds[0], gio = Date.now();
    var rows = ds.map(function (r) { return ['', d0.cua_hang, r.san_pham, Number(r.so_luong) || 0, '', 'order', 0, d0.ghi_chu || '', '', 'Chua giao', '', gio, '', 'sale_app', 'normal', '']; });
    var kq = hdcPost_({ loai: 'vandon_ghi', nv: '', sale: d0.nguoi_tao, maDon: 'ONE-' + ma, ngayGiao: ngayISO_(d0.ngay_giao),
      maMoi: ds.filter(function (r) { return r.mo_moi === 'Có'; }).map(function (r) { return r.san_pham; }), rows: rows });
    if (kq.ok) { p.deleteProperty(k); return { ok: true, nv_giao: kq.nv || '', ngay_giao: kq.ngayGiao || '', sale: d0.nguoi_tao }; }
    if (!kq.tamThoi) p.deleteProperty(k); // app cũ từ chối (CH dừng bán, chưa có NV giao…) → báo người lên đơn, không gửi lại mãi
    return { ok: false, tam_thoi: !!kq.tamThoi, loi: kq.msg || 'chưa ghi được sang kho' };
  } finally { c.remove(k); }
}
function donGuiApp_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return donGui_(String(p.ma || ''));
}
/* Dựng lại "Đơn hôm nay" ngay (chạy 1–6 phút bên app cũ; nếu quá giờ chờ thì lịch 30 phút của app cũ vẫn làm). */
function donLenNgay_(nv) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  hdcPost_({ loai: 'vandon_len_don', sale: vcTen_(nv) });
  return { ok: true };
}
function donGuiQuet_() {
  var p = PropertiesService.getScriptProperties();
  p.getKeys().filter(function (k) { return k.indexOf('ONE_DON_GUI|') === 0; }).slice(0, 10).forEach(function (k) {
    if (Date.now() - Number(p.getProperty(k)) > 86400000) p.deleteProperty(k); else donGui_(k.slice(12));
  });
}

/* Ghé thăm: ảnh kệ + tồn + SL đặt + kết quả, app cũ tự ghi tồn và lên đơn. */
function gtGui_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var msk = String(p.msk || ''), ch = String(p.cua_hang || '').trim();
  if (!msk || !ch) return { ok: false, loi: 'Thiếu cửa hàng.' };
  var kq = hdcPost_({ loai: 'ghe_tham', maSuKien: 'ONE-' + msk, sale: vcTen_(nv), tenCH: ch, lat: p.lat, lng: p.lng, saiSo: p.sai_so, anh: p.anh,
    gioBam: Date.now(), items: p.items || [], ketQua: p.ket_qua || [], ghiChu: p.ghi_chu || '', nhom: '' });
  if (!kq.ok) return { ok: false, loi: 'Chưa gửi được: ' + (kq.msg || '') + '. Bấm Gửi lại (không bị ghi đôi).' };
  var k = kq.kq || {};
  if (k.trangThai === 'TU CHOI') return { ok: false, tu_choi: true, loi: 'Bị từ chối: ' + (k.lyDo || '') };
  if (!kq.trungLap) {
    var sh = tabMoi_('NT2', 'ghe_tham_one'), o = GHI.ghe_tham_one;
    if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, o.cot.length).setValues([o.cot]); sh.setFrozenRows(1); }
    var dong = [o.tienTo + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMdd') + '-' + Utilities.getUuid().slice(0, 4), bayGio_(), vcTen_(nv), homNay_(), ch,
      (p.ket_qua || []).join(', '), (p.items || []).filter(function (x) { return x.ton !== ''; }).map(function (x) { return x.sp + ': ' + x.ton; }).join(' | '), String(p.ghi_chu || '')];
    sh.getRange(sh.getLastRow() + 1, 1, 1, dong.length).setNumberFormat('@').setValues([dong]);
    demMoi_('NT2.ghe_tham_one');
  }
  return { ok: true, len_don: k.lenDon || '' };
}

/* Cửa hàng mới (tiềm năng). Trả nguyên câu trả lời của app cũ: trùng tên / gần cửa hàng khác. */
function chMoiGui_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var kq = hdcPost_({ loai: 'ch_moi', maSuKien: 'ONE-' + String(p.msk || ''), nguoi: vcTen_(nv), tenCH: p.ten, loaiCH: p.loai_ch, chuSdt: p.chu, ketQua: p.ket_qua,
    ghiChu: p.ghi_chu, lat: p.lat, lng: p.lng, saiSo: p.sai_so, anh: p.anh, xacNhanGan: !!p.xac_nhan_gan });
  if (kq.ok) return { ok: true, ten: kq.ten };
  return { ok: false, loi: kq.msg || 'Lỗi', gan: (kq.ganCH || []).map(function (x) { return x.ten || x.tenCH || x.ch || ''; }) };
}

function chNoteDoc_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var k = vcGet_('loai=ch_notes&limit=30&tenCH=' + encodeURIComponent(String(p.cua_hang || '')));
  return k.ok ? { ok: true, ds: k.rows || [] } : { ok: false, loi: k.msg || 'App cũ báo lỗi.' };
}
function chNoteGhi_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var kq = hdcPost_({ loai: 'ch_note', tenCH: p.cua_hang, noiDung: p.noi_dung, nguoi: vcTen_(nv), vaiTro: nv.vai === 'nv' ? 'NV' : 'QL', kieu: p.van_de ? 'van_de' : '', maSuKien: 'ONE-' + String(p.msk || '') });
  return kq.ok ? { ok: true } : { ok: false, loi: kq.msg || 'Chưa lưu được.' };
}

/* Tủ hồ sơ của app sale cũ (tab TuHoSo): chỉ đọc danh sách link. */
function hoSoCu_(nv) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var k = vcGet_('loai=ho_so_list');
  return k.ok ? { ok: true, ds: k.rows || [] } : { ok: false, loi: k.msg || 'App cũ báo lỗi.' };
}
