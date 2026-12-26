/**
 * ĐƠN ĐẶT về kho · GHÉ THĂM có ảnh · CỬA HÀNG MỚI · GHI CHÚ cửa hàng (V-261222-06 đợt 2; anh duyệt "OK code" 22/12/2026).
 * Ghé thăm / cửa hàng mới / ghi chú: gửi qua ĐÚNG cửa app cũ đang dùng (ghe_tham, ch_moi, ch_note). Đơn đặt: ghi Sheet "Lên đơn máy" (V-261226-15).
 */
function ldTP_(nv) { return nv.vai === 'ql' && bo_dau_(nv.khoi) === 'kinh doanh'; } // trưởng phòng sale
function coSale_(nv) { return coQuyenPB_(nv, 'kinh-doanh') || coQuyenPB_(nv, 'giao-van') || ldTP_(nv); } // + trưởng phòng sale (anh 25/12/2026)

/* Đơn đặt trên One → tab Don_bo_sung của Sheet "Lên đơn máy" (V-261226-15, anh "OK code" 26/12: bỏ lên đơn qua vận đơn sale).
   Lượt 5h30 đúng ngày giao máy tự lấy; đơn giao trong ngày sau 5h30 phải có người bấm menu "Lên đơn bổ sung" ở Sheet đó.
   Mã đơn nằm trong Ghi chú "(sale_app: <tên> · <mã>)" (phiếu in tự bỏ phần này) → gửi lại không ghi đôi. NV giao để trống: máy tự chọn. */
var DON_COT = ['Ngày giao', 'Cửa hàng', 'Sản phẩm', 'SL', 'NV giao', 'Ghi chú'];
function donGui_(ma) {
  var p = PropertiesService.getScriptProperties(), k = 'ONE_DON_GUI|' + ma;
  if (!p.getProperty(k)) return { ok: true, da_gui: true };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (!p.getProperty(k)) return { ok: true, da_gui: true };
    var ds = docBangSheet_('NT2', 'don_dat_one').filter(function (r) { return r.ma === ma && r.trang_thai !== 'Hủy'; });
    if (!ds.length) { p.deleteProperty(k); return { ok: true, da_gui: true }; }
    var d0 = ds[0], ngay = ngayISO_(d0.ngay_giao), nay = homNay_(), chk = bo_dau_(d0.cua_hang);
    var tuChoi = function (loi) { p.deleteProperty(k); return { ok: false, loi: loi }; }; // sai thật → báo người lên đơn, không gửi lại mãi
    var ch = docBang_('NT1', 'cua_hang').filter(function (r) { return bo_dau_(r.sieu_thi) === chk; })[0] || {};
    if (/dung|dong cua/.test(bo_dau_(ch.tinh_trang))) return tuChoi('Cửa hàng đang "' + ch.tinh_trang + '" trong danh mục.');
    if (Date.now() - Number(p.getProperty(k)) < 3600000 && ngay < nay) return tuChoi('Ngày giao đã qua.');
    if (ngay && (ktNgay_(ngay) - ktNgay_(nay)) / 86400000 > 7) return tuChoi('Ngày giao xa quá 7 ngày.');
    var sh = SpreadsheetApp.openById(ONE.LEN_DON_GHI.id).getSheetByName(ONE.LEN_DON_GHI.tab_don);
    if (!sh) throw new Error('không thấy tab ' + ONE.LEN_DON_GHI.tab_don);
    var v = sh.getDataRange().getValues(), h = v[0].map(function (x) { return String(x).trim(); }), cot = DON_COT.map(function (t) { return h.indexOf(t); });
    if (cot.some(function (c) { return c < 0; })) throw new Error('tab ' + ONE.LEN_DON_GHI.tab_don + ' đổi tiêu đề cột');
    if (!v.some(function (r) { return String(r[cot[5]]).indexOf(ma + ')') >= 0; })) {
      var rows = ds.map(function (r) {
        var o = h.map(function () { return ''; }), ghi = (d0.ghi_chu ? d0.ghi_chu + ' ' : '') + (r.mo_moi === 'Có' ? '[mã mới] ' : '') + '(sale_app: ' + d0.nguoi_tao + ' · ' + ma + ')';
        [ktNgay_(ngay), d0.cua_hang, r.san_pham, Number(r.so_luong) || '', '', ghi].forEach(function (x, n) { o[cot[n]] = x; });
        return o;
      });
      var o2 = sh.getRange(sh.getLastRow() + 1, 1, rows.length, h.length);
      o2.clearDataValidations(); // ô chọn cấm giá trị ngoài danh sách: cửa hàng vừa thêm chưa có trong đó. Lượt sáng máy đặt lại ô chọn
      o2.setValues(rows); SpreadsheetApp.flush();
    }
    p.deleteProperty(k);
    var gio = Utilities.formatDate(new Date(), ONE_TZ_(), 'HH:mm');
    return { ok: true, ngay_giao: ngay, can_bam: ngay <= nay && gio >= '05:30', tinh: bo_dau_(ch.quan) === 'tinh' };
  } catch (e) { return { ok: false, tam_thoi: true, loi: String(e && e.message || e).slice(0, 150) }; } // còn khóa → lịch 10 phút gửi lại
  finally { lock.releaseLock(); }
}
function donGuiApp_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return donGui_(String(p.ma || ''));
}
function donGuiQuet_() {
  var p = PropertiesService.getScriptProperties();
  p.getKeys().filter(function (k) { return k.indexOf('ONE_DON_GUI|') === 0; }).slice(0, 10).forEach(function (k) {
    if (Date.now() - Number(p.getProperty(k)) > 86400000) p.deleteProperty(k); else donGui_(k.slice(12));
  });
}

/* Ghé thăm: ảnh kệ + tồn + kết quả → app cũ (ghi tồn). SL đặt → đơn đặt One như Lên đơn nhanh (V-261226-15), app cũ không lên đơn nữa. */
function gtGui_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var msk = String(p.msk || ''), ch = String(p.cua_hang || '').trim();
  if (!msk || !ch) return { ok: false, loi: 'Thiếu cửa hàng.' };
  var items = p.items || [], dat = items.filter(function (x) { return Number(x.dat) > 0; });
  if (dat.length) { // kiểm trước khi gửi: đã ghi ghé thăm rồi thì đơn không được trượt vì sai tên
    if (dsCuaHang_().indexOf(ch) < 0) return { ok: false, loi: 'Cửa hàng "' + ch + '" không có trong danh mục, chọn lại từ gợi ý.' };
    var la = dat.filter(function (x) { return dsSanPham_().indexOf(x.sp) < 0; });
    if (la.length) return { ok: false, loi: 'Sản phẩm "' + la[0].sp + '" không có trong danh mục, bỏ số đặt của dòng này.' };
  }
  var ghiChu = [p.ghi_chu || '', dat.length ? 'Đặt: ' + dat.map(function (x) { return x.sp + ' ' + x.dat; }).join(', ') : ''].filter(String).join(' · ');
  var kq = hdcPost_({ loai: 'ghe_tham', maSuKien: 'ONE-' + msk, sale: vcTen_(nv), tenCH: ch, lat: p.lat, lng: p.lng, saiSo: p.sai_so, anh: p.anh,
    gioBam: Date.now(), items: items.map(function (x) { return { sp: x.sp, ton: x.ton, dat: 0 }; }), ketQua: p.ket_qua || [], ghiChu: ghiChu, nhom: '' });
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
  var don = '';
  if (dat.length) { // gửi lại cùng mã ghé thăm → ghiMoi_ trả đúng đơn cũ, không lên đôi
    var d = ghiMoi_(nv, { bang: 'don_dat_one', ma_su_kien: 'GT' + msk, dong: { ngay_giao: homNay_(), cua_hang: ch, ghi_chu: 'Ghé thăm', chi_tiet: dat.map(function (x) { return { san_pham: x.sp, so_luong: x.dat }; }) } });
    if (d.ok) { var g = donGui_(d.ma); don = d.ma + (g.ok ? (g.can_bam ? ' (giao hôm nay: báo vận đơn bấm "Lên đơn bổ sung")' : '') : g.tam_thoi ? ' (chưa sang Sheet Lên đơn máy, máy tự gửi lại)' : ' KHÔNG lên được: ' + g.loi); }
    else don = 'CHƯA lên được đơn (' + d.loi + '), vào Lên đơn nhanh lên lại';
  }
  return { ok: true, len_don: don };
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
