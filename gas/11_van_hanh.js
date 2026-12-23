/**
 * VẬN HÀNH theo kỳ (ngày / tuần / tháng) + lịch tuần nhân sự từng khối — làm lại trang Khối + Vận hành của app Điều hành cũ.
 * Chỉ đọc bảng đã chép: NT6.cham_cong_gan_day, NT3.hoa_don_gan_day, NT2.ghe_tham, NT4.san_luong, NT1.nhan_vien.
 * Luật giữ như app cũ (09_van_hanh.js, anh chốt 17/10):
 *  - Ca 8:15–17:30. Vào sau 8:15 = muộn (mọi người). Ra trước 17:30 = về sớm CHỈ với kho + kế toán.
 *  - Giao ≥ 27 đơn/ngày (đơn = cửa hàng khác nhau có hóa đơn giao trong ngày). Sale ≥ 15 điểm/ngày (cửa hàng khác nhau ghé, trạng thái OK).
 *  - Người phải chấm = nhân viên (không phải Chủ / Quản lý) chức vụ Giao vận / Kinh doanh / NV Kho / Kế toán.
 */
var VH = { VAO: '08:15', RA: '17:30', CT_GIAO: 27, CT_SALE: 15, CHUC_VU: ['Giao vận', 'Kinh doanh', 'NV Kho', 'Kế toán'], VE_SOM: ['NV Kho', 'Kế toán'] };

function kieuNV_(cv) { return cv === 'Giao vận' ? 'giao' : cv === 'Kinh doanh' ? 'sale' : cv === 'NV Kho' ? 'kho' : 'kt'; }
function gioCua_(v) { var m = String(v || '').match(/(\d{1,2}):(\d{2})/); return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : ''; }

function vanHanh_(nv, p) {
  if (!coQuyenPB_(nv, 'dieu-hanh')) return { ok: false, loi: 'Không có quyền.' };
  var nay = homNay_(), ngay = ngayISO_(p.ngay) || nay, ky = ['ngay', 'tuan', 'thang'].indexOf(p.ky) >= 0 ? p.ky : 'tuan';
  var tu, den;
  if (ky === 'ngay') { tu = den = ngay; }
  else if (ky === 'tuan') { var d0 = new Date(ngay + 'T00:00:00'), t = d0.getDay(); d0.setDate(d0.getDate() + (t === 0 ? -6 : 1 - t)); tu = Utilities.formatDate(d0, ONE_TZ_(), 'yyyy-MM-dd'); d0.setDate(d0.getDate() + 6); den = Utilities.formatDate(d0, ONE_TZ_(), 'yyyy-MM-dd'); }
  else { tu = ngay.slice(0, 8) + '01'; den = Utilities.formatDate(new Date(+ngay.slice(0, 4), +ngay.slice(5, 7), 0), ONE_TZ_(), 'yyyy-MM-dd'); }
  // QL chỉ xem khối của mình
  var khoi = String(p.khoi || '');
  if (nv.vai !== 'chu') { var toi = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === nv.id; })[0]; if (toi && toi.khoi) khoi = toi.khoi; }
  var khoa = ['vh3', ky, tu, den, khoi, nay, ['NT6.cham_cong_gan_day', 'NT3.hoa_don_gan_day', 'NT2.ghe_tham', 'NT4.san_luong', 'NT1.nhan_vien'].map(demBan_).join('.')].join('|');
  var k = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa)), dem = demLay_(k); if (dem) return dem;

  var ngays = []; for (var d = tu; d <= den; d = ngayCong_(d, 1)) ngays.push(d);
  var nguoi = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.vai !== 'chu' && x.vai !== 'ql' && VH.CHUC_VU.indexOf(x.chuc_vu) >= 0 && !sgRieng_(x) && (!khoi || x.khoi === khoi); })
    .map(function (x) { return { ten: x.ten_goi || x.ten, ten_day: x.ten, chuc_vu: x.chuc_vu, khoi: x.khoi || 'Khác', kieu: kieuNV_(x.chuc_vu), o: {} }; });
  var tim = function (ten) { var a = bo_dau_(ten); if (!a) return null; return nguoi.filter(function (n) { var t = bo_dau_(n.ten), t2 = bo_dau_(n.ten_day); return a === t || a === t2 || (' ' + a + ' ').indexOf(' ' + t + ' ') >= 0; })[0] || null; };
  var o = function (n, d) { return n.o[d] || (n.o[d] = { vao: '', ra: '', ch: {}, tien: 0, sl: 0 }); };
  docBang_('NT6', 'cham_cong_gan_day').forEach(function (r) {
    var d = ngayISO_(r.ngay); if (!d || d < tu || d > den || String(r.ket_qua).toUpperCase() !== 'OK') return;
    var n = tim(r.nv); if (!n) return; var x = o(n, d), g = gioCua_(r.gio_cham_chuan), kv = bo_dau_(r.kieu);
    if (/vao/.test(kv)) { if (!x.vao || g < x.vao) x.vao = g; } else if (/ket|ra/.test(kv)) { if (g > x.ra) x.ra = g; }
  });
  docBang_('NT3', 'hoa_don_gan_day').forEach(function (r) {
    var d = ngayISO_(r.ngay), laGiao = /giao/.test(bo_dau_(r.tinh_trang)); if (!d || d < tu || d > den) return;
    var n = tim(r.nguoi_giao); if (!n || n.kieu !== 'giao') return; var x = o(n, d); if (laGiao && r.cua_hang) x.ch[r.cua_hang] = 1; x.tien += tienHD_(r);
  });
  docBang_('NT2', 'ghe_tham').forEach(function (r) {
    var d = ngayISO_(r.ngay); if (!d || d < tu || d > den || String(r.trang_thai).toUpperCase() !== 'OK') return;
    var n = tim(r.sale); if (!n || n.kieu !== 'sale') return; o(n, d).ch[r.cua_hang] = 1;
  });
  docBang_('NT4', 'san_luong').forEach(function (r) {
    var d = ngayISO_(r.ngay); if (!d || d < tu || d > den) return;
    var n = tim(r.nhan_vien); if (!n || n.kieu !== 'kho') return; o(n, d).sl += soTien_(r.so_luong);
  });
  var tom = { nguoi: nguoi.length, cong: 0, muon: 0, ve_som: 0, quen: 0, vang: 0 };
  var ra = nguoi.map(function (n) {
    var t = { cong: 0, muon: 0, ve_som: 0, quen: 0, vang: 0, so: 0, tien: 0, sl: 0, ngay_dat: 0, ngay_lam: 0 }, cells = {};
    ngays.forEach(function (d) {
      if (d > nay) { cells[d] = null; return; }
      var x = n.o[d] || { vao: '', ra: '', ch: {}, tien: 0, sl: 0 }, so = Object.keys(x.ch).length;
      var c = { vao: x.vao, ra: x.ra, so: so, tien: x.tien, sl: x.sl };
      if (x.vao) { t.cong++; if (x.vao > VH.VAO) { c.muon = 1; t.muon++; } }
      if (x.ra && x.ra < VH.RA && VH.VE_SOM.indexOf(n.chuc_vu) >= 0) { c.ve_som = 1; t.ve_som++; }
      if (x.vao && !x.ra && d < nay) { c.quen = 1; t.quen++; }
      if (!x.vao && !x.ra && !so && new Date(d + 'T00:00:00').getDay() !== 0) { c.vang = 1; t.vang++; }
      var ct = n.kieu === 'giao' ? VH.CT_GIAO : n.kieu === 'sale' ? VH.CT_SALE : 0;
      if (ct && (x.vao || so)) { t.ngay_lam++; if (so >= ct) { c.dat = 1; t.ngay_dat++; } else c.dat = 0; }
      t.so += so; t.tien += x.tien; t.sl += x.sl; cells[d] = c;
    });
    ['cong', 'muon', 've_som', 'quen', 'vang'].forEach(function (kk) { tom[kk] += t[kk]; });
    return { ten: n.ten, chuc_vu: n.chuc_vu, khoi: n.khoi, kieu: n.kieu, tong: t, ngay: cells };
  }).sort(function (a, b) { return a.khoi < b.khoi ? -1 : a.khoi > b.khoi ? 1 : a.kieu < b.kieu ? -1 : a.kieu > b.kieu ? 1 : a.ten < b.ten ? -1 : 1; });
  var kq = { ok: true, ky: ky, tu: tu, den: den, hom_nay: nay, khoi: khoi, khoa_khoi: nv.vai !== 'chu', ngays: ngays, nguoi: ra, tom: tom,
    luat: 'Ca ' + VH.VAO + '–' + VH.RA + ' · muộn = vào sau ' + VH.VAO + ' · về sớm chỉ tính kho + kế toán · giao đạt ≥ ' + VH.CT_GIAO + ' cửa hàng/ngày · sale đạt ≥ ' + VH.CT_SALE + ' điểm ghé/ngày · vắng = ngày thường không chấm, không có số',
    tinh_luc: bayGio_() };
  demGhi_(k, kq, den < nay ? 21600 : 300);
  return kq;
}
function ngayCong_(d, n) { var x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return Utilities.formatDate(x, ONE_TZ_(), 'yyyy-MM-dd'); }
