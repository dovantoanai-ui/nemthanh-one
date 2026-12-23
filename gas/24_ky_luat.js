/**
 * KỶ LUẬT VIỆC GIAO — anh chốt 15/12/2026 (V-261215-06), văn bản: 09_Drafts/quy-dinh-nhan-hoan-thanh-viec-giao_20261215.md
 *  - Không bấm "Nhận việc" trong 24 giờ (không tính Chủ nhật): trừ 100k nhân viên / 300k quản lý, 1 lần / việc.
 *  - Chậm hoàn thành: trừ 100k / 300k MỖI ngày chậm sau ngày hạn (không tính Chủ nhật).
 *  - Chỉ việc giao trên One (NT7.viec_one) tạo từ 16/12/2026; bỏ việc đã hủy; Chủ không thuộc đối tượng.
 *  - Trừ vào THƯỞNG hoàn thành công việc (không gọi là phạt — Điều 127 BLLĐ 2019). Máy chỉ TÍNH + hiện; anh duyệt rồi mới chuyển kế toán.
 * Giờ nhận / hoàn thành ghi ở cột nhan_luc / xong_luc (suaDong_ → klMoc_).
 */
var KLV = { TU: '2026-12-16', NV: 100000, QL: 300000, GIO_NHAN: 24 };

/** Gọi trong suaDong_ khi sửa viec_one: đóng dấu giờ nhận / hoàn thành. */
function klMoc_(cu, moi, row, h) {
  if (moi.trang_thai == null) return;
  var dat = function (k, gt) { var i = h.indexOf(k); if (i >= 0) row[i] = gt; };
  var lay = function (k) { var i = h.indexOf(k); return i >= 0 ? String(row[i] || '') : ''; };
  var tt = bo_dau_(moi.trang_thai), luc = bayGio_();
  if (!/cho nhan|huy/.test(tt) && !lay('nhan_luc')) dat('nhan_luc', luc);
  if (/hoan thanh|cho duyet/.test(tt)) { if (!lay('xong_luc')) dat('xong_luc', luc); } // giờ xong = lúc NV Báo xong (người giao duyệt chậm không tính cho NV)
  else dat('xong_luc', ''); // mở lại / làm lại → tính theo lần báo xong sau
}

function klNgay_(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/); return m ? new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : null; }
function klChuoi_(d) { return Utilities.formatDate(d, ONE_TZ_(), "yyyy-MM-dd'T'HH:mm:ss"); }
/** Cộng N giờ, bỏ qua trọn ngày Chủ nhật. */
function klCongGio_(d, gio) {
  var t = new Date(d.getTime()), con = gio * 3600000;
  while (con > 0) {
    if (t.getDay() === 0) { t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1); continue; }
    var cuoi = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1), du = cuoi - t;
    if (du >= con) { t = new Date(t.getTime() + con); con = 0; } else { con -= du; t = cuoi; }
  }
  return t;
}
/** Các ngày chậm (không Chủ nhật) sau ngày hạn tới hết ngày `den` (yyyy-MM-dd). */
function klNgayCham_(han, den) {
  var ds = [], d = klNgay_(han), e = klNgay_(den); if (!d || !e) return ds;
  d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  while (d <= e) { if (d.getDay() !== 0) ds.push(Utilities.formatDate(d, ONE_TZ_(), 'yyyy-MM-dd')); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
  return ds;
}

/** Tình trạng kỷ luật của 1 việc One (đã lọc ≥ KLV.TU) với giờ hiện tại. */
function klViec_(r, now) {
  var tao = klNgay_(r.tao_luc); if (!tao) return null;
  var hanNhan = klCongGio_(tao, KLV.GIO_NHAN), nhan = klNgay_(r.nhan_luc), xong = bcLaXong_(r.trang_thai), xongLuc = klNgay_(r.xong_luc);
  if (!nhan && !/cho nhan/.test(bo_dau_(r.trang_thai))) nhan = klNgay_(r.sua_luc); // đã đổi trạng thái trước khi có cột giờ nhận
  var nayS = Utilities.formatDate(now, ONE_TZ_(), 'yyyy-MM-dd'), han = ngayISO_(r.han);
  var den = xongLuc ? Utilities.formatDate(xongLuc, ONE_TZ_(), 'yyyy-MM-dd') : xong ? (String(r.sua_luc || '').slice(0, 10) || nayS) : nayS;
  return {
    han_nhan: klChuoi_(hanNhan),
    tre_nhan: nhan ? nhan > hanNhan : now > hanNhan, // chưa nhận mà quá hạn cũng tính
    con_nhan_gio: nhan ? null : Math.round((hanNhan - now) / 360000) / 10,
    ngay_cham: han ? klNgayCham_(han, den) : [],
    han: han, xong: xong
  };
}

/** Người nhận (danh mục NV) của 1 việc, bỏ Chủ. */
function klNguoi_(r, dsNV) { return dsNV.filter(function (n) { return n.vai !== 'chu' && khopNguoi_(r.nguoi_nhan, n); }); }
function klMuc_(n) { return n.vai === 'ql' ? KLV.QL : KLV.NV; }

/** Route ky_luat {thang}: Chủ xem hết; QL xem người cùng phòng ban + mình; NV xem của mình. */
function kyLuat_(nv, p) {
  var thang = /^\d{4}-\d{2}$/.test(p.thang || '') ? p.thang : homNay_().slice(0, 7), now = new Date();
  var dsNV = docBang_('NT1', 'nhan_vien').filter(function (n) { return n.trang_thai !== 'nghi'; });
  var pbToi = dsPB_(nv);
  var thay = function (n) { return nv.vai === 'chu' || n.id === nv.id || (nv.vai === 'ql' && dsPB_(n).some(function (x) { return pbToi.indexOf(x) >= 0; })); };
  var dong = [];
  docBang_('NT7', 'viec_one').forEach(function (r) {
    if (String(r.tao_luc).slice(0, 10) < KLV.TU || /huy/.test(bo_dau_(r.trang_thai))) return;
    var k = klViec_(r, now); if (!k) return;
    klNguoi_(r, dsNV).filter(thay).forEach(function (n) {
      var muc = klMuc_(n), base = { ma: r.ma, viec: r.viec, giao: r.nguoi_tao, nv_id: n.id, ten: n.ten_goi || n.ten, vai: n.vai === 'ql' ? 'Quản lý' : 'Nhân viên', trang_thai: r.trang_thai };
      if (k.tre_nhan && k.han_nhan.slice(0, 7) === thang)
        dong.push(Object.assign({}, base, { loi: 'Không nhận trong 24 giờ', mo_ta: 'Hạn nhận ' + k.han_nhan.replace('T', ' ').slice(0, 16) + (r.nhan_luc ? ' · nhận ' + String(r.nhan_luc).replace('T', ' ').slice(0, 16) : ' · chưa nhận'), so_ngay: 0, tien: muc, ngay: k.han_nhan.slice(0, 10) }));
      var ng = k.ngay_cham.filter(function (d) { return d.slice(0, 7) === thang; });
      if (ng.length) dong.push(Object.assign({}, base, { loi: k.xong ? 'Hoàn thành chậm' : 'Quá hạn, chưa xong', mo_ta: 'Hạn ' + k.han + ' · chậm ' + ng.length + ' ngày trong tháng' + (k.xong ? '' : ' (còn tăng)'), so_ngay: ng.length, tien: muc * ng.length, dang_chay: !k.xong, ngay: ng[0] }));
    });
  });
  var tong = {};
  dong.forEach(function (d) { var t = tong[d.nv_id] = tong[d.nv_id] || { nv_id: d.nv_id, ten: d.ten, vai: d.vai, so_loi: 0, so_ngay: 0, tien: 0 }; t.so_loi++; t.so_ngay += d.so_ngay; t.tien += d.tien; });
  return { ok: true, thang: thang, tu: KLV.TU, muc: { nv: KLV.NV, ql: KLV.QL }, dong: dong, tong: Object.keys(tong).map(function (k) { return tong[k]; }).sort(function (a, b) { return b.tien - a.tien; }) };
}

/** Câu nhắc thêm cho chuông cá nhân (việc One ≥ 16/12). */
function klNhac_(r, nv) {
  if (String(r.tao_luc).slice(0, 10) < KLV.TU || !r.ma || String(r.ma).indexOf('VO') !== 0 || nv.vai === 'chu') return '';
  var k = klViec_(r, new Date()); if (!k) return '';
  var muc = klMuc_(nv), t = [];
  if (k.con_nhan_gio != null) t.push(k.con_nhan_gio > 0 ? 'Nhận trước ' + k.han_nhan.slice(11, 16) + ' ' + k.han_nhan.slice(8, 10) + '/' + k.han_nhan.slice(5, 7) + ' (quá giờ trừ ' + (muc / 1000) + 'k)' : 'Đã quá 24 giờ chưa nhận: trừ ' + (muc / 1000) + 'k');
  if (k.ngay_cham.length) t.push('Chậm ' + k.ngay_cham.length + ' ngày: đang trừ ' + (muc * k.ngay_cham.length / 1000) + 'k, mỗi ngày thêm ' + (muc / 1000) + 'k');
  return t.length ? ' ⚠️ ' + t.join(' · ') + '.' : '';
}
