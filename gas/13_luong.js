/**
 * LƯƠNG — mục "Lương" trong app (V-261209-04). Anh chốt 09/12/2026: ai đăng nhập One thì mục Lương hiện cuống lương CỦA NGƯỜI ĐÓ ngay, không hỏi PIN lần nữa.
 * Cuống lương là file PDF trên Drive, mỗi tháng 1 link. One KHÔNG giữ số tiền: chỉ giữ link trong NT6.luong_link (sổ khóa).
 * Action `luong_cua_toi` CẦN token (đi sau kiemToken_ ở 09_web.js): người xem = người của token, KHÔNG nhận nv_id từ yêu cầu → không giả mạo được.
 * Cổng duy nhất là đăng nhập (PIN + khóa sai PIN + phiên 12 giờ ở 02_xac_thuc.js). Không còn đường công khai nào để đoán PIN (bản đầu có `luong_xem` + khóa riêng: đã gỡ).
 * Bảng luong_link KHÔNG khai trong BANG (05_doc.js) / GHI (07_ghi.js) / DONG_BO (00_cau_hinh.js): không có đường đọc/ghi chung nào chạm tới.
 * Bảng: thang (2026-12) · nv_id · ten · link_drive · tao_luc. Khớp người bằng nv_id, KHÔNG khớp bằng tên.
 * Chỉ vai `chu` được xem người khác (xem_nv_id) + nhận danh sách người có cuống lương (ds_nguoi); vai khác xin người khác → từ chối.
 * Chỉ người trang_thai = 'dang_lam' xem được.
 * NHẬT KÝ NT8.nhat_ky (viec 'luong_xem'): kết quả 'ok' / 'tu_choi' + số tháng; KHÔNG ghi link. Lặp y hệt trong 60 giây chỉ ghi 1 dòng.
 *
 * RỦI RO ĐÃ BIẾT (anh chấp nhận):
 *  - Điện thoại đang đăng nhập (phiên 12 giờ) mà người khác cầm lên thì thấy nút mở cuống lương; link Drive "ai có link" ai có link cũng mở được và không thu hồi được
 *    bằng đổi PIN. Muốn thu hồi: tắt chia sẻ ở file Drive, hoặc xóa dòng trong luong_link.
 *  - Đoán PIN 4 số ở màn đăng nhập (khóa sai PIN của đăng nhập chặn, xem 02_xac_thuc.js) rồi vào được Lương như vào mọi mục khác.
 *  - Dòng nhân viên có trang_thai trống / mat_nguon: Danh mục One cho đăng nhập nhưng mục Lương chặn (báo rõ lý do).
 */
var LUONG = {
  SO: 'NT6', TAB: 'luong_link',
  COT: ['thang', 'nv_id', 'ten', 'link_drive', 'tao_luc'],
  NHAT_KY_GIAY: 60               // dòng nhật ký y hệt lặp trong 60 giây chỉ ghi 1 lần
};

/**
 * CÀI BẢNG — chạy trong trình sửa Apps Script (Chạy → taoBangLuongLink) nếu cần dựng lại tab. Chạy lại không hại gì (idempotent):
 * tạo tab luong_link trong NT6 + dòng tiêu đề nếu chưa có; không đụng dòng dữ liệu đã có.
 */
function taoBangLuongLink() {
  var sh = tabMoi_(LUONG.SO, LUONG.TAB);
  var n = LUONG.COT.length;
  sh.getRange('A:' + String.fromCharCode(64 + n)).setNumberFormat('@'); // NGUYÊN cột (cả dòng sẽ thêm sau): "2026-12" không bị Sheet tự đổi thành ngày
  var coTieuDe = sh.getLastRow() > 0;
  if (!coTieuDe) sh.getRange(1, 1, 1, n).setValues([LUONG.COT]);
  sh.setFrozenRows(1);
  var tieuDe = coTieuDe ? sh.getRange(1, 1, 1, n).getValues()[0].map(String).join('|') : LUONG.COT.join('|');
  var kq = LUONG.SO + '.' + LUONG.TAB + ': ' + Math.max(0, sh.getLastRow() - 1) + ' dòng dữ liệu'
    + (tieuDe === LUONG.COT.join('|') ? '' : ' — CẢNH BÁO: dòng tiêu đề khác chuẩn (' + LUONG.COT.join(', ') + ')');
  Logger.log(kq);
  return kq;
}

/** Chuỗi gọn từ ô / tham số (cắt 80 ký tự: nv_id thật chỉ vài chục ký tự). */
function luongChuoi_(v) { return String(v == null ? '' : v).trim().slice(0, 80); }

/** Tháng "YYYY-MM" từ ô tháng ("2026-12", ngày "2026-12-01", hoặc "12/2026") hoặc ''. */
function luongThang_(v) {
  var s = String(v == null ? '' : v).trim(), m = s.match(/^(\d{4})-(\d{1,2})/), y, t;
  if (m) { y = m[1]; t = Number(m[2]); }
  else { m = s.match(/^(\d{1,2})\/(\d{4})$/); if (!m) return ''; y = m[2]; t = Number(m[1]); }
  return t >= 1 && t <= 12 ? y + '-' + ('0' + t).slice(-2) : '';
}

/**
 * Đọc NT6.luong_link → mảng object theo tiêu đề. KHÔNG dùng docBang_: ô tháng bị Sheet đổi thành NGÀY (Date) phải đổi về "YYYY-MM" ở đây,
 * theo múi giờ CỦA SỔ — Date là nửa đêm của ngày đó THEO MÚI GIỜ SỔ, đổi sang múi giờ khác sẽ lệch tháng (vd sổ ở GMT+9, đổi sang ICT → ngày 30/11).
 */
function luongDocDong_() {
  var ss = soMoi_(LUONG.SO), sh = ss.getSheetByName(LUONG.TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getDataRange().getValues(), h = v.shift().map(String), tz = ss.getSpreadsheetTimeZone() || ONE_TZ_();
  return v.map(function (r) {
    var o = {};
    h.forEach(function (k, i) { var x = r[i]; o[k] = x instanceof Date ? (k === 'thang' ? Utilities.formatDate(x, tz, 'yyyy-MM') : giaTri_(x)) : x; });
    return o;
  });
}

/** Chỉ link Drive / Docs của Google, https, không ký tự lạ. */
function luongLinkHopLe_(s) { return /^https:\/\/(drive|docs)\.google\.com\/[^\s<>"'\\]+$/i.test(String(s == null ? '' : s).trim()); }

/**
 * Nhật ký NT8.nhat_ky qua nhatKy_ có sẵn: ai = nv_id người xin (từ token), id = người được xem, kq = ok / tu_choi, số tháng trả. KHÔNG ghi link.
 * Lặp y hệt trong 60 giây chỉ ghi 1 dòng. Lỗi ghi nhật ký không được làm hỏng việc xem.
 */
function luongNhatKy_(ai, id, kq, soThang) {
  try {
    var c = CacheService.getScriptCache(), k = 'luong_nk|' + ai + '|' + id + '|' + kq;
    if (c.get(k)) return;
    c.put(k, '1', LUONG.NHAT_KY_GIAY);
    nhatKy_(ai, 'luong_xem', LUONG.SO + '.' + LUONG.TAB, id, null, { kq: kq, so_thang: soThang });
  } catch (e) {}
}

/** Bị từ chối → ghi nhật ký 'tu_choi' (người này đã đăng nhập nên nói rõ lý do). */
function luongTuChoi_(ai, loi, them) {
  luongNhatKy_(ai, '', 'tu_choi', 0);
  var r = { ok: false, loi: loi };
  if (them) Object.keys(them).forEach(function (k) { r[k] = them[k]; });
  return r;
}

/**
 * Action `luong_cua_toi` (CẦN token; `nv` = người của token, do kiemToken_ trả). Vào: (tuỳ chọn) xem_nv_id — chỉ Chủ.
 * Ra: {ok, nguoi:{nv_id, ten}, thang:[{thang, link}] mới nhất trước} (+ ds_nguoi nếu người xin là Chủ).
 */
function luongCuaToi_(nv, p) {
  if (nv.trang_thai !== 'dang_lam') return luongTuChoi_(nv.id, 'Tài khoản chưa ở trạng thái "đang làm" nên chưa xem được cuống lương. Nhờ anh Toàn kiểm tra Danh mục.');
  var laChu = nv.vai === 'chu', xem = luongChuoi_(p && p.xem_nv_id), dich = nv;
  if (xem && xem !== nv.id) {
    if (!laChu) return luongTuChoi_(nv.id, 'Chỉ xem được cuống lương của chính mình.');
    dich = timNV_(xem);
    if (!dich) return luongTuChoi_(nv.id, 'Không thấy người này.', { khong_thay: true });
  }

  var theo = {}, coDong = {};
  luongDocDong_().forEach(function (r) {
    var nid = luongChuoi_(r.nv_id); if (!nid) return;
    coDong[nid] = 1;
    if (nid !== dich.id) return;
    var t = luongThang_(r.thang), l = String(r.link_drive == null ? '' : r.link_drive).trim();
    if (t && luongLinkHopLe_(l)) theo[t] = l; // trùng tháng: dòng nằm sau (nạp lại) thắng
  });
  var thang = Object.keys(theo).sort().reverse().map(function (t) { return { thang: t, link: theo[t] }; });
  var kq = { ok: true, nguoi: { nv_id: dich.id, ten: dich.ten_goi || dich.ten }, thang: thang };
  if (laChu) { // chỉ người có trong danh mục (nv_id "mồ côi" trong luong_link không được liệt kê)
    kq.ds_nguoi = Object.keys(coDong).map(function (nid) { var x = timNV_(nid); return x ? { nv_id: nid, ten: x.ten_goi || x.ten } : null; })
      .filter(Boolean).sort(function (a, b) { return String(a.ten).localeCompare(String(b.ten), 'vi'); });
  }
  luongNhatKy_(nv.id, dich.id, 'ok', thang.length);
  return kq;
}
