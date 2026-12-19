/**
 * KIỂM TỒN tại quầy (V-261219-07, anh "Cho ghi, OK code" 19/12/2026).
 * Quy trình anh: lên đơn giao hàng → NV kiểm lúc đó (chưa giao) → báo tồn + chụp ảnh quầy → hiện lên Sheet → ít thì lên đơn, nhiều thì kiểm đợt sau.
 * Ghi: 07_ghi GHI.kiem_ton_one → NT3.kiem_ton_one (mỗi SP 1 dòng). SP chọn "Nhiều · kiểm đợt sau" → hàm dưới THÊM 1 dòng vào tab
 * Khong_len_don của Sheet "Lên đơn máy" (máy lên đơn 5h30 đọc: không tự lên CH × SP đó tới hết "Đến ngày").
 * NGOẠI LỆ DUY NHẤT của luật "Sheet cũ chỉ đọc" (anh duyệt 19/12): chỉ ghi dòng MỚI cuối tab này; không sửa / xóa dòng có sẵn, không đụng tab khác.
 */
function ktDayKhongLen_(nv, o, cacDong) {
  var NHIEU = 'Nhiều · kiểm đợt sau', cfg = ONE.LEN_DON_GHI;
  cacDong.forEach(function (x) { x.khong_len_don = ''; });
  var nhieu = cacDong.filter(function (x) { return x.muc === NHIEU; });
  if (!nhieu.length) return;
  var tu = ktNgay_(o.ngay, 0), den = ktNgay_(o.ngay, cfg.so_ngay), denTxt = Utilities.formatDate(den, ONE_TZ_(), 'dd/MM');
  try {
    var sh = SpreadsheetApp.openById(cfg.id).getSheetByName(cfg.tab);
    if (!sh) throw new Error('không thấy tab ' + cfg.tab);
    var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); });
    var cot = { ch: h.indexOf('Cửa hàng'), sp: h.indexOf('Sản phẩm'), tu: h.indexOf('Từ ngày'), den: h.indexOf('Đến ngày'), ly: h.indexOf('Lý do'), ai: h.indexOf('Người ghi') };
    if (cot.ch < 0 || cot.sp < 0 || cot.tu < 0 || cot.den < 0) throw new Error('tab ' + cfg.tab + ' đổi tiêu đề cột');
    var gio = String(o.tao_luc || '').slice(11, 16), ai = (nv.ten_goi || nv.ten) + ' (One)';
    var rows = nhieu.map(function (x) {
      var r = h.map(function () { return ''; });
      r[cot.ch] = o.cua_hang; r[cot.sp] = x.san_pham; r[cot.tu] = tu; r[cot.den] = den;
      if (cot.ly >= 0) r[cot.ly] = 'Kiểm tồn ' + gio + ': còn ' + x.ton + (o.anh ? ' · ảnh quầy: ' + o.anh : '') + ' · mã ' + o.ma;
      if (cot.ai >= 0) r[cot.ai] = ai;
      return r;
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, h.length).setValues(rows);
    nhieu.forEach(function (x) { x.khong_len_don = 'Đã ghi tới ' + denTxt; });
    o.khong_len_don_tom = nhieu.length + ' SP không lên đơn tới ' + denTxt;
  } catch (e) {
    nhieu.forEach(function (x) { x.khong_len_don = 'LỖI: ' + String(e && e.message || e).slice(0, 150); });
    o.khong_len_don_tom = 'CHƯA ghi được Khong_len_don (' + String(e && e.message || e).slice(0, 80) + ') — báo vận đơn ghi tay';
  }
}
/** 'yyyy-MM-dd' + n ngày → Date 0h (múi giờ script = Asia/Ho_Chi_Minh). */
function ktNgay_(iso, n) {
  var p = String(iso || homNay_()).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + (n || 0));
}
