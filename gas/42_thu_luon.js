/**
 * THU LUÔN MÀ GHI NỢ → THÔNG BÁO (V-261225-05, anh OK code 25/12/2026).
 * Luật anh chốt: cửa hàng khai "Công nợ" mà trả luôn = được, không báo. Cửa hàng khai "TT luôn" mà phiếu chưa ghi Đã thanh toán = không được, phải báo.
 * Mỗi phiếu báo 1 lần (NT7.thu_luon_bao_one), chỉ phiếu có ngày từ TL.TU. CHỈ báo, không tự sửa phiếu; sửa kiểu thu ở Chốt ngày (34_sua_lech.js).
 * TL.MO = false: chỉ Giám đốc nhận, chờ anh duyệt danh sách cửa hàng khai sai kiểu thu. true: thêm người giao + sale quản lý.
 */
var TL = { TAB: 'thu_luon_bao_one', TU: '2026-12-25', MO: false, COT: ['khoa', 'luc', 'ngay', 'cua_hang', 'nguoi_giao', 'tien', 'ma_tb'] };

/** H: dòng hóa đơn. ch: { tên cửa hàng bỏ dấu: kiểu thu bỏ dấu }. bo: khóa đã đóng "Không phải lỗi". Trả các phiếu có hàng giao, cửa hàng thu luôn, chưa ghi đã thu. */
function tlTim_(H, ch, bo, tu, den) {
  var ph = {};
  H.forEach(function (r) {
    var ngay = ngayISO_(r.ngay); if (!r.inv_id || ngay < tu || ngay > den) return;
    var tt = bo_dau_(r.tinh_trang).replace(/\s+/g, ''), x = ph[r.inv_id] = ph[r.inv_id] || { hd: String(r.inv_id), ngay: ngay, ch: r.cua_hang, nv: r.nguoi_giao || '', ql: '', tt: '', hang: 0, cuoi: null, giao: 0 };
    if (!x.tt && r.thanh_toan) x.tt = bo_dau_(r.thanh_toan); if (!x.ql && r.nv_quan_ly) x.ql = r.nv_quan_ly;
    if (r.thanh_tien_2 !== '' && r.thanh_tien_2 != null) x.cuoi = (x.cuoi || 0) + soTien_(r.thanh_tien_2);
    if (tt === 'giao') x.giao = 1; if (tt === 'giao' || tt === 'thuhoi') x.hang += soTien_(r.thanh_tien);
  });
  return Object.keys(ph).map(function (k) { return ph[k]; }).filter(function (x) {
    return x.giao && (ch[bo_dau_(x.ch)] || '').indexOf('luon') >= 0 && x.tt.indexOf('da thanh') !== 0 && !bo['thu|' + x.hd];
  }).map(function (x) { x.tien = Math.round(x.cuoi !== null ? x.cuoi : x.hang); return x; });
}
/** Gọi từ lượt đồng bộ 10 phút; bản hóa đơn chưa đổi thì thôi. */
function tlQuet_() {
  var p = PropertiesService.getScriptProperties(), ban = demBan_('NT3.hoa_don_gan_day'); if (p.getProperty('ONE_TL_BAN') === ban) return 0;
  var ch = {}, da = {}, n = 0; docBang_('NT1', 'cua_hang').forEach(function (r) { var t = bo_dau_(r.sieu_thi); if (t && !ch[t]) ch[t] = bo_dau_(r.thanh_toan); });
  docBangSheet_('NT7', TL.TAB).forEach(function (r) { da[r.khoa] = 1; });
  var ds = tlTim_(slHoaDon_(), ch, slNguon_().bo, TL.TU, homNay_()).filter(function (x) { return !da[x.hd]; });
  if (ds.length) {
    var het = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc'; }), tim = ttTim_(ntNV_());
    var sh = tabMoi_('NT7', TL.TAB); if (sh.getLastRow() === 0) sh.appendRow(TL.COT);
    ds.forEach(function (x) {
      var nhan = het.filter(function (a) { return a.vai === 'chu'; }), giao = ntAi_(x.ngay)(x.nv);
      if (TL.MO) het.forEach(function (a) { var q = x.ql && tim(x.ql); if (a.vai !== 'chu' && (a.id === giao.id || (q && q.id === a.id))) nhan.push(a); });
      // ghi sổ TRƯỚC, gửi sau: Sheet nghẽn thì thà sót, không gửi lặp (như 32_kho_lech.js)
      var h = sh.getRange(sh.getLastRow() + 1, 1, 1, TL.COT.length); h.setNumberFormat('@').setValues([[x.hd, bayGio_(), x.ngay, x.ch, giao.ten, String(x.tien), '']]); SpreadsheetApp.flush();
      var td = '🔴 Thu luôn mà ghi nợ: ' + x.ch, nd = [nhanNgay_(x.ngay), giao.ten + ' giao', slSo_(x.tien) + ' đ'].join(' · ') + '\nCửa hàng này thanh toán luôn. Đã thu tiền chưa?', ma = '';
      [true, false].forEach(function (dh) { // người vào được Điều hành: bấm tin mở đúng ngày để sửa
        var a = nhan.filter(function (b) { return coQuyenPB_(b, 'dieu-hanh') === dh; }); if (a.length) ma = tbThem_('NemThanh One', td, nd, 'nv', a.map(function (b) { return b.id; }), a.map(vcTen_).join(', '), dh ? 'chot_ngay:' + x.ngay : '');
      });
      h.getCell(1, TL.COT.length).setValue(ma); n++;
    });
  }
  p.setProperty('ONE_TL_BAN', ban); return n;
}
