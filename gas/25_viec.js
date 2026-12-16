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
  if (moi.trang_thai != null && VIEC_NHAN_DUOC.indexOf(moi.trang_thai) < 0) return 'Người nhận không tự tích Hoàn thành / Hủy được — bấm "Báo xong" để người giao xác nhận.';
  return '';
}

function viecTrang_(nv) {
  var chu = nv.vai === 'chu', moc = ngayCong_(homNay_(), -45);
  var gan = function (r, nguon) {
    var x = Object.assign({}, r); x._nguon = nguon;
    x.toi_nhan = khopNguoi_(r.nguoi_nhan, nv); x.toi_giao = r.nguoi_tao === (nv.ten_goi || nv.ten) || khopNguoi_(r.nguoi_tao, nv);
    if (nguon === 'One') { x.quyen_giao = chu || x.toi_giao; x.quyen_nhan = x.toi_nhan; }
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
  return { ok: true, chu: chu, dong: ds.slice(0, 600) };
}
