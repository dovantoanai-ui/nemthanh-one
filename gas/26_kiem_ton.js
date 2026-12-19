/**
 * KIỂM TỒN tại quầy (V-261219-07, anh "Cho ghi, OK code" 19/12/2026; 19/12 chiều anh: "bỏ mức ít nhiều, chỉ cần số lượng,
 * về sheet sẽ tự căn cứ số lượng để lên đơn").
 * Quy trình anh: lên đơn giao hàng → NV kiểm lúc đó (chưa giao) → báo tồn + chụp ảnh quầy → hiện lên Sheet → máy lên đơn căn cứ số tồn.
 * Ghi: 07_ghi GHI.kiem_ton_one → NT3.kiem_ton_one (mỗi SP 1 dòng) + hàm dưới THÊM các dòng đó vào tab Kiem_ton của Sheet "Lên đơn máy".
 * Máy lên đơn đọc tab Kiem_ton (phần đọc + ngưỡng do chat chủ Lên đơn làm, không ở đây).
 * NGOẠI LỆ DUY NHẤT của luật "Sheet cũ chỉ đọc" (anh duyệt 19/12): chỉ ghi dòng MỚI cuối tab này (chưa có tab thì tạo);
 * không sửa / xóa dòng có sẵn, không đụng tab khác.
 */
var KT_TIEU_DE = ['Ngày kiểm', 'Giờ', 'Cửa hàng', 'Sản phẩm', 'Tồn', 'Người kiểm', 'Ảnh quầy', 'Mã phiếu'];
function ktDayLenDon_(nv, o, cacDong) {
  var cfg = ONE.LEN_DON_GHI;
  try {
    var ss = SpreadsheetApp.openById(cfg.id), sh = ss.getSheetByName(cfg.tab);
    if (!sh) { // tạo 1 lần: tiêu đề + cột ngày dạng dd/MM/yyyy
      sh = ss.insertSheet(cfg.tab);
      sh.getRange(1, 1, 1, KT_TIEU_DE.length).setValues([KT_TIEU_DE]);
      try { sh.setFrozenRows(1); sh.getRange(1, 1, 1, KT_TIEU_DE.length).setFontWeight('bold'); sh.getRange('A:A').setNumberFormat('dd/MM/yyyy'); } catch (e) {}
    }
    var h = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (x) { return String(x).trim(); });
    var cot = KT_TIEU_DE.map(function (t) { return h.indexOf(t); });
    if (cot.slice(0, 5).some(function (i) { return i < 0; })) throw new Error('tab ' + cfg.tab + ' đổi tiêu đề cột');
    var ngay = ktNgay_(o.ngay), gio = String(o.tao_luc || '').slice(11, 16), ai = nv.ten_goi || nv.ten;
    var rows = cacDong.map(function (x) {
      var r = h.map(function () { return ''; }), gt = [ngay, gio, o.cua_hang, x.san_pham, Number(x.ton), ai, o.anh || '', o.ma];
      cot.forEach(function (i, j) { if (i >= 0) r[i] = gt[j]; });
      return r;
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, h.length).setValues(rows);
    cacDong.forEach(function (x) { x.day_len_don = 'Đã đổ về ' + cfg.tab; });
    o.day_len_don_tom = 'đã đổ ' + rows.length + ' mã về Sheet Lên đơn máy (tab ' + cfg.tab + ')';
  } catch (e) {
    var loi = String(e && e.message || e);
    cacDong.forEach(function (x) { x.day_len_don = 'LỖI: ' + loi.slice(0, 150); });
    o.day_len_don_tom = 'CHƯA đổ được về Sheet Lên đơn máy (' + loi.slice(0, 80) + ') — báo vận đơn';
  }
}
/** 'yyyy-MM-dd' → Date 0h (múi giờ script = Asia/Ho_Chi_Minh). */
function ktNgay_(iso) {
  var p = String(iso || homNay_()).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
