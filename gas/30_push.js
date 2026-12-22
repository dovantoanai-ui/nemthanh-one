/* Chuông đẩy lên điện thoại (anh 22/12): máy chủ chuông (Cloudflare) hỏi mỗi 3 phút xem ai có tin / việc mới.
 * CHỈ trả MÃ tin và mã việc, không trả nội dung nên không cần đăng nhập. Máy người dùng chạm vào mới mở app đọc. */
function pushCho_(p) {
  var ids = [].concat(p.ids || []).map(String).slice(0, 100), ds = {};
  if (!ids.length) return { ok: true, ds: ds };
  var tu = ngayLui_(1), nvs = docBang_('NT1', 'nhan_vien');
  var tb = docBangSheet_('NT7', 'thong_bao_one').filter(function (r) { return String(r.luc).slice(0, 10) >= tu; });
  var viec = docBang_('NT7', 'viec_one').filter(function (r) { return String(r.tao_luc).slice(0, 10) >= tu && r.trang_thai === 'Chờ nhận'; });
  nvs.forEach(function (nv) {
    if (ids.indexOf(String(nv.id)) < 0 || nv.trang_thai === 'nghi') return;
    var ten = nv.ten_goi || nv.ten;
    ds[nv.id] = {
      tb: tb.filter(function (r) { return r.nguoi_gui !== ten && tbChoToi_(r, nv); }).map(function (r) { return String(r.ma); }),
      viec: viec.filter(function (r) { return r.nguoi_tao !== ten && khopNguoi_(r.nguoi_nhan, nv); }).map(function (r) { return String(r.ma); })
    };
  });
  return { ok: true, ds: ds };
}
