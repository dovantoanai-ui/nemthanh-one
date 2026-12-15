/**
 * BẢNG KIỂM SOÁT trang chủ (anh giao 15/12/2026) — theo khung Dashboard Kinh doanh HN cũ, tính trực tiếp từ sổ One (chỉ đọc).
 * Chỉ Chủ / Quản lý. So sánh CÙNG KỲ: tháng này ngày 1→N với tháng trước ngày 1→N (N = ngày mới nhất có hóa đơn tháng này).
 * Tiền = tienHD_ (cùng luật app cũ: thành tiền sau CK/VAT, thu hồi trừ). Nguồn hóa đơn 62 ngày (NT3.hoa_don_gan_day).
 */
var KS_NGUON = ['NT3.hoa_don_gan_day', 'NT3.loi_hoa_don', 'NT1.cua_hang', 'NT2.kpi_thang'];
function kiemSoat_(nv) {
  if (nv.vai !== 'chu' && nv.vai !== 'ql') return { ok: false, loi: 'Chỉ quản lý xem bảng kiểm soát.' };
  var khoa = 'ks|' + homNay_() + '|' + KS_NGUON.map(demBan_).join('|');
  var k = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa));
  var kq = demLay_(k);
  if (!kq) { kq = ksTinh_(); kq.ok = true; kq.tinh_luc = bayGio_(); demGhi_(k, kq, 21600); }
  kq.hom_nay = ksHomNay_(nv); // phần vận hành hôm nay: đệm riêng 10 phút
  return kq;
}
function ksTinh_() {
  var nay = homNay_(), thC = nay.slice(0, 7);
  var dP = new Date(+thC.slice(0, 4), +thC.slice(5, 7) - 2, 1), thP = Utilities.formatDate(dP, ONE_TZ_(), 'yyyy-MM');
  var hd = bang_('NT3', 'hoa_don_gan_day');
  var N = 0; hd.forEach(function (r) { var d = ngayISO_(r.ngay); if (d && d.slice(0, 7) === thC && d <= nay) N = Math.max(N, +d.slice(8)); });
  if (!N) N = +nay.slice(8);
  var soNgayP = new Date(+thP.slice(0, 4), +thP.slice(5, 7), 0).getDate(), soNgayC = new Date(+thC.slice(0, 4), +thC.slice(5, 7), 0).getDate();
  var chDM = {}; bang_('NT1', 'cua_hang').forEach(function (c) { if (c.sieu_thi) chDM[bo_dau_(c.sieu_thi)] = c; });
  var moi = function () { return { C: 0, P: 0, PF: 0, chC: {}, chP: {}, gC: 0, dC: 0, gP: 0, dP: 0, ngC: {} }; };
  var T = moi(), sale = {}, giao = {}, quan = {}, chuoi = {}, sp = {}, ch = {}, ngayC = {}, ngayP = {};
  var lay = function (o, key) { return o[key] || (o[key] = moi()); };
  hd.forEach(function (r) {
    var d = ngayISO_(r.ngay); if (!d) return; var th = d.slice(0, 7), ng = +d.slice(8); if (th !== thC && th !== thP) return;
    var ky = th === thC ? 'C' : 'P', cungKy = ng <= N; var v = tienHD_(r), q = so_(r.so_luong), tt = r.tinh_trang, chK = r.cua_hang;
    var dm = chDM[bo_dau_(chK)] || {};
    var nhom = [T, lay(sale, r.nv_quan_ly || dm.nv_quan_ly || '(chưa gán)'), lay(giao, r.nguoi_giao || '(trống)'), lay(quan, r.quan || dm.quan || 'Khác'), lay(chuoi, dm.chuoi || 'Lẻ / chưa khớp'), lay(sp, r.san_pham || '?'), lay(ch, chK || '?')];
    nhom.forEach(function (o) {
      if (ky === 'P') o.PF += v; // cả tháng trước
      if (!cungKy) return;
      o[ky] += v;
      if (tt === 'Giao') { o['ch' + ky][chK] = 1; o['g' + ky] += q; if (ky === 'C') (o.ngC[d] = o.ngC[d] || {})[chK] = 1; }
      if (tt === 'Doi') o['d' + ky] += q;
    });
    if (ky === 'C') cong_(ngayC, ng, v); else cong_(ngayP, ng, v);
    if (ch[chK]) { ch[chK].sale = r.nv_quan_ly || dm.nv_quan_ly; ch[chK].quan = r.quan || dm.quan; }
  });
  var pt = function (a, b) { return b ? Math.round((a - b) * 1000 / b) / 10 : null; };
  var tl = function (d, g) { return g ? Math.round(d * 1000 / g) / 10 : 0; };
  var dong = function (m, them) {
    return Object.keys(m).map(function (k) { var o = m[k]; return [k, o.C, o.P, pt(o.C, o.P), Object.keys(o.chC).length, Object.keys(o.chP).length, o.gC, o.dC, tl(o.dC, o.gC)].concat(them ? them(k, o) : []); })
      .filter(function (x) { return x[1] || x[2]; }).sort(function (a, b) { return b[1] - a[1]; });
  };
  var COT = ['', 'Tháng này', 'Cùng kỳ T trước', '±%', 'CH giao', 'CH cùng kỳ', 'SL giao', 'SL đổi', '% đổi'];
  // mở mới
  var mm = {}; try { mm = dsMoMoi_(thC); } catch (e) {}
  var m0s = mm.m0_sale || {}, m0Tong = mm.the ? mm.the[0].v : null;
  // KPI công ty
  var kpiCT = bang_('NT2', 'kpi_thang').filter(function (r) { return String(r.thang).slice(0, 7) === thC && /cong ty/.test(bo_dau_(r.cap)) && !r.sp_nhom; })[0];
  var ctDS = kpiCT ? soTien_(kpiCT.doanh_so) : null;
  // lỗi hóa đơn chưa sửa theo người giao
  var loi = {}; bang_('NT3', 'loi_hoa_don').forEach(function (r) { if (!/da sua|xong/.test(bo_dau_(r.trang_thai))) cong_(loi, r.nv || '?', 1); });
  // độ phủ: CH tháng trước có giao (cả tháng) mà tháng này chưa giao
  var roi = Object.keys(ch).filter(function (k) { var o = ch[k]; return o.PF > 0 && !Object.keys(o.chC).length && !o.C; })
    .map(function (k) { return [k, ch[k].sale || '—', ch[k].quan || '—', Math.round(ch[k].PF)]; }).sort(function (a, b) { return b[3] - a[3]; });
  var dangBan = Object.keys(chDM).filter(function (k) { return !/dung|dong cua/.test(bo_dau_(chDM[k].tinh_trang)); }).length;
  var chC = Object.keys(T.chC).length;
  // cửa hàng giảm mạnh (cùng kỳ, DT P ≥ 1 tr, giảm ≥ 30%)
  var giam = Object.keys(ch).filter(function (k) { var o = ch[k]; return o.P >= 1e6 && o.C < o.P * 0.7; })
    .map(function (k) { var o = ch[k]; return [k, o.sale || '—', Math.round(o.C), Math.round(o.P), pt(o.C, o.P)]; }).sort(function (a, b) { return (a[2] - a[3]) - (b[2] - b[3]); }).slice(0, 40);
  var nhip = Math.round(T.C / N * soNgayC);
  var canh = [];
  if (pt(T.C, T.P) != null && pt(T.C, T.P) < 0) canh.push('🔴 Doanh số cùng kỳ giảm ' + Math.abs(pt(T.C, T.P)) + '% so tháng trước.');
  if (ctDS && nhip < ctDS) canh.push('⚠️ Theo nhịp hiện tại cả tháng ước ' + soVN_(nhip) + ' đ, thấp hơn KPI công ty ' + soVN_(ctDS) + ' đ (' + Math.round(nhip * 100 / ctDS) + '%).');
  if (tl(T.dC, T.gC) > 25) canh.push('⚠️ Tỉ lệ đổi / giao tháng này ' + tl(T.dC, T.gC) + '%.');
  if (roi.length) canh.push('⚠️ ' + roi.length + ' cửa hàng tháng trước có giao, tháng này CHƯA có hóa đơn giao (DT tháng trước ' + soVN_(roi.reduce(function (a, x) { return a + x[3]; }, 0)) + ' đ).');
  dong(sale).forEach(function (x) { if (x[3] != null && x[3] < -15 && x[2] > 5e6) canh.push('⚠️ Sale ' + x[0] + ' giảm ' + Math.abs(x[3]) + '% cùng kỳ.'); });
  var sales = Object.keys(sale).filter(function (s) { return s !== '(chưa gán)' && sale[s].C > 0; });
  return {
    thang: thC, thang_truoc: thP, N: N, so_ngay: soNgayC,
    the: [
      { n: 'Doanh số ' + nhanThang_(thC) + ' (1→' + N + ')', v: T.C, k: 'tien', so: pt(T.C, T.P) },
      { n: 'Cùng kỳ ' + nhanThang_(thP) + ' (1→' + N + ')', v: T.P, k: 'tien' },
      { n: 'Ước cả tháng theo nhịp', v: nhip, k: 'tien', mt: ctDS, ghi: ctDS ? 'KPI công ty ' + soVN_(ctDS) + ' đ' : 'KPI công ty tháng này chưa đặt' },
      { n: 'Cửa hàng có giao', v: chC, so: pt(chC, Object.keys(T.chP).length), ghi: 'trên ' + dangBan + ' CH đang bán (' + Math.round(chC * 100 / Math.max(1, dangBan)) + '% phủ)' },
      { n: 'SL giao / SL đổi', v: soVN_(T.gC) + ' / ' + soVN_(T.dC), ghi: 'đổi ' + tl(T.dC, T.gC) + '% (cùng kỳ ' + tl(T.dP, T.gP) + '%)' },
      { n: 'Mở mới ' + nhanThang_(thC) + ' (M0 thuần)', v: m0Tong, k: 'tien', mt: MOC_MO_MOI * Math.max(1, Object.keys(m0s).length), ghi: 'mốc ' + soVN_(MOC_MO_MOI) + ' đ / sale' }
    ],
    canh: canh,
    ngay: { nhan: Array.apply(null, Array(soNgayC)).map(function (_, i) { return i + 1; }), C: Array.apply(null, Array(soNgayC)).map(function (_, i) { return Math.round(ngayC[i + 1] || 0); }), P: Array.apply(null, Array(soNgayC)).map(function (_, i) { return Math.round(ngayP[i + 1] || 0); }) },
    bang: [
      { t: 'Theo Sale quản lý', cot: ['Sale'].concat(COT.slice(1), ['Mở mới M0', '% mốc 25tr']), dong: dong(sale, function (k) { var m = m0s[k]; return m == null ? ['—', '—'] : [m, Math.round(m * 100 / MOC_MO_MOI) + '%']; }), thanh: 1 },
      { t: 'Theo NV giao', cot: ['NV giao'].concat(COT.slice(1), ['Ngày đi giao', 'CH / ngày (≥' + VH.CT_GIAO + ')', 'Lỗi HĐ chưa sửa']), thanh: 1,
        dong: dong(giao, function (k, o) { var n = Object.keys(o.ngC).length, t = Object.keys(o.ngC).reduce(function (a, d) { return a + Object.keys(o.ngC[d]).length; }, 0); return [n, n ? Math.round(t * 10 / n) / 10 : 0, loi[k] || 0]; }) },
      { t: 'Theo chuỗi', cot: ['Chuỗi'].concat(COT.slice(1)), dong: dong(chuoi), thanh: 1 },
      { t: 'Theo quận', cot: ['Quận'].concat(COT.slice(1)), dong: dong(quan), thanh: 1 },
      { t: 'Theo sản phẩm', cot: ['Sản phẩm'].concat(COT.slice(1)), dong: dong(sp), thanh: 1 },
      { t: 'Cửa hàng giảm mạnh cùng kỳ (DT tháng trước ≥ 1 tr, giảm ≥ 30%)', cot: ['Cửa hàng', 'Sale', 'Tháng này', 'Cùng kỳ', '±%'], dong: giam, rong: true },
      { t: 'Cửa hàng rơi: tháng trước có giao, tháng này chưa có hóa đơn giao (' + roi.length + ')', cot: ['Cửa hàng', 'Sale', 'Quận', 'DT cả tháng trước'], dong: roi.slice(0, 60), rong: true }
    ],
    gc: 'Nguồn: hóa đơn 62 ngày gần nhất trên sổ One (chép từ Sheet vận đơn cũ). So cùng kỳ = cùng số ngày (1→' + N + '). Tiền sau CK/VAT, thu hồi trừ vào doanh số, như app cũ. Sale = cột NV quản lý trên hóa đơn (trống thì lấy danh mục cửa hàng). Mở mới theo Dot_mo_ma. KPI công ty lấy tab KPI_Thang.'
  };
}
/** Vận hành hôm nay: chấm công + việc trễ hạn. Đệm 10 phút. */
function ksHomNay_(nv) {
  var k = 'kshn|' + homNay_() + '|' + new Date().getHours() + '|' + Math.floor(new Date().getMinutes() / 10), dem = demLay_(k); if (dem) return dem;
  var nay = homNay_(), gio = Utilities.formatDate(new Date(), ONE_TZ_(), 'HH:mm'), src = ccNguon_(), cc = [];
  docBang_('NT1', 'nhan_vien').filter(phaiCham_).forEach(function (x) {
    try { var c = ccCongNguoi_(x, nay.slice(0, 7), src), h = c.ngays.filter(function (d) { return d.ngay === nay; })[0] || {};
      cc.push({ ten: x.ten || x.ten_goi, cv: x.chuc_vu, vao: h.vao || '', ra: h.ra || '', muon: !!h.muon, ld: h.ly_do ? h.ly_do.loai + ' (' + h.ly_do.tt + ')' : '', muon_thang: c.tong.muon, vang_thang: c.tong.vang }); } catch (e) {}
  });
  var tre = [];
  try { (bcTong_({ vai: 'chu' }, {}).dong || []).forEach(function (x) { if (x.tre) tre.push({ ten: x.ten, tre: x.tre, viec: x.viec, nop: x.nop + '/' + x.ngay_lam }); }); } catch (e) {}
  var kq = { gio: gio, cc: cc, tre: tre, chua_vao: cc.filter(function (x) { return !x.vao && !x.ld; }).length, muon: cc.filter(function (x) { return x.muon; }).length };
  demGhi_(k, kq, 600);
  return kq;
}
