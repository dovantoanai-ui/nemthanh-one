/** Đọc dữ liệu cho màn hình — kiểm quyền theo phòng ban + lọc theo người với vai Nhân viên. */
var TAT_CA_PB = ['dieu-hanh','kinh-doanh','giao-van','kho','ke-toan','cskh'];
var BANG = {
  // Điều hành
  viec:          { so:'NT7', tab:'viec',          pb:['dieu-hanh'], ngay:'tao_luc', gop:['NT7', 'viec_one'] }, // việc hệ cũ + việc giao trên One
  quyet_de_xuat: { so:'NT7', tab:'quyet_de_xuat_one', pb:['dieu-hanh'], ngay:'tao_luc' },
  so_quy_one:      { so:'NT5', tab:'so_quy_one',      pb:['ke-toan'], ngay:'ngay' },
  thu_tien_ch_one: { so:'NT5', tab:'thu_tien_ch_one', pb:['ke-toan','giao-van','kinh-doanh'], ngay:'ngay', nguoi:'nguoi_tao', xemHet:['ke-toan'] },
  de_xuat_chi_one: { so:'NT5', tab:'de_xuat_chi_one', pb:TAT_CA_PB, ngay:'ngay_can', nguoi:'nguoi_tao', xemHet:['ke-toan','dieu-hanh'] },
  don_dat_one:     { so:'NT2', tab:'don_dat_one',     pb:['kinh-doanh','giao-van','dieu-hanh'], ngay:'ngay_giao', nguoi:'nguoi_tao', xemHet:['giao-van','dieu-hanh'] },
  ghe_tham_one:    { so:'NT2', tab:'ghe_tham_one',    pb:['kinh-doanh','dieu-hanh'], ngay:'ngay', nguoi:'nguoi_tao', loc:['kinh-doanh'] },
  hoa_don_one:     { so:'NT3', tab:'hoa_don_one',     pb:['giao-van','ke-toan','kinh-doanh','dieu-hanh'], ngay:'ngay', nguoi:'nguoi_tao', loc:['giao-van'] },
  phan_hoi_one:    { so:'NT2', tab:'phan_hoi_one',    pb:['cskh','kinh-doanh','dieu-hanh'], ngay:'ngay' },
  phieu_kho_one: { so:'NT4', tab:'phieu_kho_one', pb:['kho','dieu-hanh','ke-toan'], ngay:'ngay', nguoi:'nguoi_tao', loc:['kho'] },
  de_xuat:       { so:'NT7', tab:'de_xuat',       pb:['dieu-hanh'], ngay:'luc' },
  nhan_xet:      { so:'NT7', tab:'nhan_xet',      pb:['dieu-hanh'] },
  so_ngay:       { so:'NT7', tab:'so_ngay',       pb:['dieu-hanh'] },
  ke_hoach:      { so:'NT7', tab:'ke_hoach',      pb:['dieu-hanh'] },
  canh_bao:      { so:'NT7', tab:'canh_bao',      pb:['dieu-hanh'] },
  giao_viec_bot: { so:'NT7', tab:'giao_viec_bot', pb:['dieu-hanh'] },
  log_dong_bo:   { so:'NT8', tab:'log_dong_bo',   pb:['dieu-hanh'], ngay:'luc', khongDem:true }, // ghi nối dòng, không qua ghiBang_
  // Kinh doanh
  don_dat_hang:  { so:'NT2', tab:'don_dat_hang',  pb:['kinh-doanh','giao-van','dieu-hanh'] },
  don_phat_sinh: { so:'NT2', tab:'don_phat_sinh', pb:['kinh-doanh','giao-van','dieu-hanh'], ngay:'ngay_giao' },
  ghe_tham:      { so:'NT2', tab:'ghe_tham',      pb:['kinh-doanh','dieu-hanh'], ngay:'ngay', nguoi:'sale', loc:['kinh-doanh'] },
  kpi_thang:     { so:'NT2', tab:'kpi_thang',     pb:['kinh-doanh','dieu-hanh'] },
  ch_nhat_ky:    { so:'NT2', tab:'ch_nhat_ky',    pb:['kinh-doanh','dieu-hanh','cskh'] },
  cua_hang:      { so:'NT1', tab:'cua_hang',      pb:['kinh-doanh','giao-van','ke-toan','cskh','dieu-hanh'] },
  // Giao vận
  hoa_don:       { so:'NT3', tab:'hoa_don_gan_day', pb:['giao-van','ke-toan','kinh-doanh','dieu-hanh'], ngay:'ngay', nguoi:'nguoi_giao', loc:['giao-van'] },
  loi_hoa_don:   { so:'NT3', tab:'loi_hoa_don',   pb:['giao-van','ke-toan','dieu-hanh'], ngay:'ngay', nguoi:'nv', loc:['giao-van'] },
  trang_thai_giao:{ so:'NT3', tab:'trang_thai_giao', pb:['giao-van','dieu-hanh'] },
  // Kho
  kho_ha_noi:    { so:'NT4', tab:'kho_ha_noi_gan_day', pb:['kho','ke-toan','dieu-hanh'], ngay:'ngay' },
  kho_thanh_hoa: { so:'NT4', tab:'kho_thanh_hoa_gan_day', pb:['kho','dieu-hanh'], ngay:'ngay' },
  san_luong:     { so:'NT4', tab:'san_luong',     pb:['kho','dieu-hanh'], ngay:'ngay' },
  gui_ha_noi:    { so:'NT4', tab:'gui_ha_noi',    pb:['kho','dieu-hanh'], ngay:'ngay' },
  ban_le_th:     { so:'NT4', tab:'ban_le_th',     pb:['kho','ke-toan','dieu-hanh'], ngay:'ngay' },
  // Kế toán 🔒
  cong_no_giao_dich:{ so:'NT5', tab:'cong_no_giao_dich', pb:['ke-toan'], ngay:'ngay_gd' },
  so_quy_hn:     { so:'NT5', tab:'so_quy_hn',     pb:['ke-toan'] },
  quy_tien_mat:  { so:'NT5', tab:'quy_tien_mat',  pb:['ke-toan'] },
  de_xuat_chi:   { so:'NT5', tab:'de_xuat_chi',   pb:['ke-toan'] },
  // Nhân sự 🔒 — ai cũng xem được CỦA MÌNH; Điều hành xem hết
  cham_cong:     { so:'NT6', tab:'cham_cong_gan_day', pb:TAT_CA_PB, ngay:'ngay', nguoi:'nv', loc:['kinh-doanh','giao-van','kho','ke-toan','cskh'] },
  cham_cong_ly_do:{ so:'NT6', tab:'cham_cong_ly_do', pb:['dieu-hanh'] }
};

function duocXem_(nv, cfg) {
  if (nv.vai === 'chu') return { ok: true, loc: false };
  var cua = dsPB_(nv).filter(function (p) { return cfg.pb.indexOf(p) >= 0; });
  if (!cua.length) return { ok: false };
  if (cfg.xemHet) return { ok: true, loc: !dsPB_(nv).some(function (p) { return cfg.xemHet.indexOf(p) >= 0; }) }; // 🔒 ngoài phòng phụ trách: chỉ thấy dòng mình tạo
  var loc = nv.vai === 'nv' && !!cfg.nguoi && cua.every(function (p) { return (cfg.loc || []).indexOf(p) >= 0; });
  return { ok: true, loc: loc };
}

function khopNguoi_(gt, nv) {
  var a = bo_dau_(gt); if (!a) return false;
  var ds = [nv.ten_goi, nv.ten].map(bo_dau_).filter(String);
  return ds.some(function (t) { return a === t || (' ' + a + ' ').indexOf(' ' + t + ' ') >= 0; });
}

/** {bang, tu, den, tim, gioi_han} → {cot, dong, tong} */
function docMan_(nv, p) {
  var cfg = BANG[p.bang]; if (!cfg) return { ok: false, loi: 'Bảng không có: ' + p.bang };
  var q = duocXem_(nv, cfg); if (!q.ok) return { ok: false, loi: 'Không có quyền xem.' };
  var gh = Math.min(Number(p.gioi_han) || 200, 1000);
  if (cfg.khongDem) return docManTinh_(nv, p, cfg, q, gh);
  var khoa = ['b', p.bang, demBan_(cfg.so + '.' + cfg.tab), cfg.gop ? demBan_(cfg.gop.join('.')) : '', q.loc ? nv.id : 'all', p.tu || '', p.den || '', bo_dau_(p.tim || ''), gh].join('|');
  var dem = demLay_(Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa)));
  if (dem) return dem;
  var kq = docManTinh_(nv, p, cfg, q, gh);
  demGhi_(Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa)), kq, 1800);
  return kq;
}
function docManTinh_(nv, p, cfg, q, gh) {
  var ds = docBang_(cfg.so, cfg.tab);
  if (cfg.gop) { ds.forEach(function (r) { r._nguon = 'hệ cũ'; }); ds = docBang_(cfg.gop[0], cfg.gop[1]).map(function (r) { r._nguon = 'One'; return r; }).concat(ds); }
  if (q.loc) ds = ds.filter(function (r) { return khopNguoi_(r[cfg.nguoi], nv); });
  if (cfg.ngay && (p.tu || p.den)) ds = ds.filter(function (r) { var d = ngayISO_(r[cfg.ngay]); return d && (!p.tu || d >= p.tu) && (!p.den || d <= p.den); });
  if (p.tim) { var t = bo_dau_(p.tim); ds = ds.filter(function (r) { return Object.keys(r).some(function (k) { return bo_dau_(r[k]).indexOf(t) >= 0; }); }); }
  if (cfg.ngay) ds.sort(function (a, b) { var x = ngayISO_(a[cfg.ngay]), y = ngayISO_(b[cfg.ngay]); return x < y ? 1 : x > y ? -1 : 0; });
  var tong = ds.length;
  return { ok: true, bang: p.bang, tong: tong, loc_theo_nguoi: q.loc, dong: ds.slice(0, gh) };
}

/** Màn "Hôm nay" (Điều hành) — số đếm từ sổ mới; nguồn ghi rõ để so với app cũ. */
function homNayDH_(nv) {
  var khoa = 'hn|' + homNay_() + '|' + ['NT3.hoa_don_gan_day', 'NT6.cham_cong_gan_day', 'NT7.viec', 'NT7.de_xuat', 'NT3.loi_hoa_don', 'NT7.viec_one', 'NT7.quyet_de_xuat_one'].map(demBan_).join('|');
  var dem = demLay_(Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa)));
  if (dem) return dem;
  var kq = homNayTinh_();
  demGhi_(Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa)), kq, 1800);
  return kq;
}
function homNayTinh_() {
  var nay = homNay_();
  var hd = docBang_('NT3', 'hoa_don_gan_day');
  var ngay7 = []; for (var i = 6; i >= 0; i--) ngay7.push(Utilities.formatDate(new Date(Date.now() - i * 86400000), ONE_TZ_(), 'yyyy-MM-dd'));
  var theoNgay = {}; ngay7.forEach(function (d) { theoNgay[d] = { hd: {}, ch: {}, tien: 0 }; });
  hd.forEach(function (r) {
    var d = ngayISO_(r.ngay); var o = theoNgay[d]; if (!o) return;
    if (r.inv_id) o.hd[r.inv_id] = 1;
    if (r.cua_hang) o.ch[r.cua_hang] = 1;
    if (/giao/i.test(bo_dau_(r.tinh_trang))) o.tien += Number(r.thanh_tien) || 0;
  });
  var bay = ngay7.map(function (d) { var o = theoNgay[d]; return { ngay: d, so_hd: Object.keys(o.hd).length, so_ch: Object.keys(o.ch).length, tien_giao: o.tien }; });
  var cc = docBang_('NT6', 'cham_cong_gan_day').filter(function (r) { return ngayISO_(r.ngay) === nay; });
  var nguoiCC = {}; cc.forEach(function (r) { if (r.nv) nguoiCC[r.nv] = r.canh_bao || r.ket_qua || ''; });
  var viec = docBang_('NT7', 'viec').concat(docBang_('NT7', 'viec_one')).filter(function (r) { return !/xong|huy|hoan thanh/.test(bo_dau_(r.trang_thai)); });
  var daQuyet = {}; docBang_('NT7', 'quyet_de_xuat_one').forEach(function (r) { daQuyet[r.de_xuat_ma] = r.quyet; });
  var dx = docBang_('NT7', 'de_xuat').filter(function (r) { return !r.quyet && !daQuyet[r.ma]; });
  var loi = docBang_('NT3', 'loi_hoa_don').filter(function (r) { return !/da sua|xong/.test(bo_dau_(r.trang_thai)); });
  var log = docBang_('NT8', 'log_dong_bo'); var cuoi = log.length ? log[log.length - 1].luc : '';
  return { ok: true, ngay: nay, bay_ngay: bay, cham_cong: { so_nguoi: Object.keys(nguoiCC).length, ds: nguoiCC },
    viec_mo: viec.length, viec_qua_han: viec.filter(function (r) { var h = ngayISO_(r.han); return h && h < nay; }).length,
    de_xuat_cho: dx.slice(0, 20), loi_hd_mo: loi.length, dong_bo_cuoi: cuoi };
}
