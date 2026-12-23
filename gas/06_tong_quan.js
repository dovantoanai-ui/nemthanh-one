/**
 * TỔNG QUAN từng phòng — tính sẵn sau mỗi lượt đồng bộ, đệm theo "phiên bản dữ liệu" các bảng nguồn.
 * Trả dạng chung để app vẽ: { the:[{n,v,k}], bieu:{t,nhan,cot:[{n,v}]}, bang:[{t,cot,dong,gc}] }
 * Số liệu chỉ ĐỌC từ sổ mới (đã chép từ hệ cũ). Không bịa: cột trống = bỏ qua.
 */
var TQ_NGUON = {
  'kho':        ['NT4.kho_ha_noi_gan_day', 'NT4.kho_thanh_hoa_gan_day', 'NT4.san_luong', 'NT4.phieu_kho_one'],
  'ke-toan':    ['NT5.quy_tien_mat', 'NT5.so_quy_hn', 'NT5.de_xuat_chi', 'NT3.hoa_don_gan_day'],
  'kinh-doanh': ['NT3.hoa_don_gan_day', 'NT2.ghe_tham', 'NT2.don_dat_hang'],
  'giao-van':   ['NT3.hoa_don_gan_day', 'NT3.loi_hoa_don', 'NT6.cham_cong_gan_day'],
  'cskh':       ['NT2.phan_hoi_one', 'NT2.ch_nhat_ky'],
  'crm':        ['NT2.crm_khach', 'NT2.crm_don', 'NT2.crm_don_cu', 'NT2.crm_cham_soc', 'NT2.crm_viec', 'NT2.crm_hang_cho_mess', 'NT2.khach_one', 'NT2.don_le_one', 'NT2.cham_soc_one']
};

function tongQuan_(nv, pb, kho) {
  if (!TQ_NGUON[pb]) return { ok: false, loi: 'Phòng chưa có tổng quan.' };
  if (!coQuyenPB_(nv, pb) && !(pb === 'kho' && nv.vai === 'ql')) return { ok: false, loi: 'Không có quyền.' };
  if (pb === 'kho') { var k = khoCua_(nv) || (kho === 'HN' || kho === 'TH' ? kho : ''); return tongQuanDem_(pb, k ? { id: k } : null); } // V-261223-05
  // Nhân viên Kinh doanh / Giao vận: số tính RIÊNG khu vực của mình (cửa hàng mình quản lý / hóa đơn mình giao) — anh chốt 15/12
  if (nv.vai === 'nv' && (pb === 'kinh-doanh' || pb === 'giao-van')) { var r = tongQuanDem_(pb, nv); r.chi_cua_toi = true; return r; }
  return tongQuanDem_(pb);
}
function tongQuanDem_(pb, chiNV) {
  var khoa = 'tq|' + pb + '|' + (chiNV ? chiNV.id : '') + '|' + homNay_() + '|' + TQ_NGUON[pb].map(demBan_).join('|');
  var k = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoa));
  var dem = demLay_(k); if (dem) return dem;
  var f = { 'kho': tqKho_, 'ke-toan': tqKeToan_, 'kinh-doanh': tqKinhDoanh_, 'giao-van': tqGiaoVan_, 'cskh': tqCskh_, 'crm': tqCrm_ }[pb];
  var kq = f(chiNV); kq.ok = true; kq.tinh_luc = bayGio_();
  demGhi_(k, kq, 21600);
  return kq;
}
/** Tính sẵn mọi phòng + tổng quan RIÊNG từng NV kinh doanh / giao vận + KPI + báo cáo tuần (đệm theo phiên bản dữ liệu). */
function tinhSanTongQuan_(batDau) {
  Object.keys(TQ_NGUON).forEach(function (pb) { try { if (pb === 'kho') { tongQuanDem_(pb, { id: 'HN' }); tongQuanDem_(pb, { id: 'TH' }); } else tongQuanDem_(pb); } catch (e) {} }); try { kiemSoat_({ vai: 'chu' }); } catch (e) {}
  batDau = batDau || Date.now();
  var ds = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc' && /kinh-doanh|giao-van/.test(String(x.phong_ban)); });
  for (var i = 0; i < ds.length && Date.now() - batDau < 270000; i++) {
    var x = ds[i];
    if ((x.vai || 'nv') === 'nv') ['kinh-doanh', 'giao-van'].forEach(function (pb) { // màn Tổng quan NV mở đầu tiên (V-261221-08)
      if (String(x.phong_ban).indexOf(pb) >= 0 && Date.now() - batDau < 270000) try { tongQuanDem_(pb, x); } catch (e) {}
    });
    if (Date.now() - batDau < 270000) try { kpiToi_({ vai: 'chu' }, { nv_id: x.id }); } catch (e) {}
    if (Date.now() - batDau < 270000) try { bcKy_({ vai: 'chu' }, { kieu: 'tuan', nv_id: x.id }); } catch (e) {}
  }
}
/** LỊCH RIÊNG tính sẵn (V-261221-08, anh "OK code" 21/12): 10 phút / lần, chỉ 6h–22h; trước đây chạy cuối lượt đồng bộ nên hay bị cắt.
 *  Mỗi lượt ghi 1 dòng log_dong_bo (viec = tinh_san) để theo dõi thời gian chạy lịch. */
function tinhSanLich() {
  var gio = Number(Utilities.formatDate(new Date(), ONE_TZ_(), 'H')); if (gio < 6 || gio >= 22) return;
  var p = PropertiesService.getScriptProperties(), dang = p.getProperty('ONE_TS_DANG');
  if (dang && Date.now() - Number(dang) < 6 * 60000) return;
  p.setProperty('ONE_TS_DANG', String(Date.now()));
  var bd = Date.now(), loi = '';
  try { _NHO_HET = true; try { chotNgay_({}); chotThang_({}); } catch (e1) {} tinhSanTongQuan_(bd); try { sllTinhSan_(bd); } catch (e2) {} try { if (Date.now() - bd < 240000) ttMay_(homNay_().slice(0, 7)); } catch (e3) {} } catch (e) { loi = String(e && e.message || e); }
  finally { _NHO_HET = false; p.deleteProperty('ONE_TS_DANG');
    try { tabMoi_('NT8', 'log_dong_bo').appendRow([bayGio_(), 'tinh_san', '', '', '', Math.round((Date.now() - bd) / 1000), loi, '']); } catch (e) {} }
}
function damBaoLichTinhSan_() {
  var p = PropertiesService.getScriptProperties(); if (p.getProperty('ONE_TS_LICH') === '1') return;
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'tinhSanLich'; }))
    ScriptApp.newTrigger('tinhSanLich').timeBased().everyMinutes(10).create();
  p.setProperty('ONE_TS_LICH', '1');
}

/** Nhân viên chỉ thấy dòng mang tên mình trong các bảng "theo người". */
function locCuaToi_(kq, nv) {
  var o = JSON.parse(JSON.stringify(kq));
  (o.bang || []).forEach(function (b) { if (b.theo_nguoi) b.dong = b.dong.filter(function (d) { return khopNguoi_(d[0], nv); }); });
  o.chi_cua_toi = true;
  return o;
}

/* ---------- tiện ích tính ---------- */
function so_(v) { var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; }
function ngayLui_(n) { return Utilities.formatDate(new Date(Date.now() - n * 86400000), ONE_TZ_(), 'yyyy-MM-dd'); }
function dauThang_() { return homNay_().slice(0, 8) + '01'; }
function bayNgay_() { var a = []; for (var i = 6; i >= 0; i--) a.push(ngayLui_(i)); return a; }
function nhanNgay_(d) { return d.slice(8) + '/' + d.slice(5, 7); }
function cong_(o, k, v) { o[k] = (o[k] || 0) + v; }
function sapGiam_(o, gioiHan) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, gioiHan || 999); }
var _memoBang = {};
function bang_(so, tab) { var k = so + '.' + tab; if (!_memoBang[k]) _memoBang[k] = docBang_(so, tab); return _memoBang[k]; }

/* ---------- KHO ---------- */
/** chon = {id:'HN'|'TH'}: chỉ kho đó; trống: cả hai (app bản cũ). */
function tqKho_(chon) {
  var d7 = bayNgay_(), tu7 = d7[0], dt = dauThang_();
  var hn = bang_('NT4', 'kho_ha_noi_gan_day'), th = bang_('NT4', 'kho_thanh_hoa_gan_day'), sl = bang_('NT4', 'san_luong');
  function loaiHN(r) {
    var l = r.loai, t = r.tinh_trang;
    if (l === 'HangGiao' && t === 'Mang di') return 'mang_di';
    if (l === 'HangGiao' && t === 'Mang ve') return 'mang_ve';
    if (l === 'HangGiao' && t === 'Thu hoi') return 'thu_hoi';
    if (l === 'NhapXuat' && t === 'Nhap') return 'nhap';
    if (t === 'Huy') return 'huy';
    if (t === 'Tang') return 'tang';
    if (t === 'Ban') return 'ban';
    return '';
  }
  var hnNgay = {}, hnSP = {};
  hn.forEach(function (r) {
    var d = ngayISO_(r.ngay), l = loaiHN(r), q = so_(r.so_luong); if (!l || !d) return;
    if (d >= tu7) { hnNgay[d] = hnNgay[d] || {}; cong_(hnNgay[d], l, q); }
    if (d >= dt) { var s = r.san_pham || '?'; hnSP[s] = hnSP[s] || {}; cong_(hnSP[s], l, q); }
  });
  var thNgay = {}, thSP = {};
  th.forEach(function (r) {
    var d = ngayISO_(r.ngay), l = { NhapKho: 'nhap', GuiHN: 'gui_hn', BanLe: 'ban_le' }[r.noi_dung], q = so_(r.so_luong); if (!l || !d) return;
    if (d >= tu7) { thNgay[d] = thNgay[d] || {}; cong_(thNgay[d], l, q); }
    if (d >= dt) { var s = r.san_pham || '?'; thSP[s] = thSP[s] || {}; cong_(thSP[s], l, q); }
  });
  var slSP = {}, slNV = {}, slTong = 0;
  sl.forEach(function (r) { var d = ngayISO_(r.ngay); if (d < dt) return; var q = so_(r.so_luong); slTong += q; cong_(slSP, r.san_pham, q); cong_(slNV, r.nhan_vien, q); });
  var homNay = homNay_(), hnN = hnNgay[homNay] || {}, thN = thNgay[homNay] || {};
  var c = function (o, k) { return o && o[k] || 0; };
  var ma = chon ? chon.id : '', cua = function (k) { return !ma || ma === k; }, loc = function (ds) { return ds.filter(Boolean); };
  return {
    the: loc([
      cua('HN') && { n: 'HN mang đi hôm nay', v: c(hnN, 'mang_di') }, cua('HN') && { n: 'HN mang về hôm nay', v: c(hnN, 'mang_ve') },
      cua('TH') && { n: 'TH nhập kho hôm nay', v: c(thN, 'nhap') }, { n: 'TH gửi HN hôm nay', v: c(thN, 'gui_hn') },
      ma === 'TH' && { n: 'TH bán lẻ hôm nay', v: c(thN, 'ban_le') }, cua('TH') && { n: 'Sản lượng tháng này (SL)', v: slTong }
    ]),
    bieu: ma === 'TH' ? { t: 'Kho Thanh Hóa — nhập kho 7 ngày (SL)', nhan: d7.map(nhanNgay_), cot: d7.map(function (d) { return c(thNgay[d], 'nhap'); }) } : { t: 'Kho Hà Nội — mang đi 7 ngày (SL)', nhan: d7.map(nhanNgay_), cot: d7.map(function (d) { return c(hnNgay[d], 'mang_di'); }) },
    bang: loc([
      cua('HN') && { t: 'Kho Hà Nội 7 ngày (SL)', cot: ['Ngày', 'Nhập', 'Mang đi', 'Mang về', 'Thu hồi', 'Bán lẻ', 'Tặng', 'Hủy'],
        dong: d7.slice().reverse().map(function (d) { var o = hnNgay[d] || {}; return [nhanNgay_(d), c(o, 'nhap'), c(o, 'mang_di'), c(o, 'mang_ve'), c(o, 'thu_hoi'), c(o, 'ban'), c(o, 'tang'), c(o, 'huy')]; }) },
      cua('HN') && { t: 'Kho Hà Nội theo sản phẩm — tháng này (SL)', cot: ['Sản phẩm', 'Nhập', 'Mang đi', 'Mang về', 'Bán lẻ', 'Tặng', 'Hủy'],
        dong: sapGiam_(Object.keys(hnSP).reduce(function (a, s) { a[s] = c(hnSP[s], 'mang_di'); return a; }, {})).map(function (x) { var o = hnSP[x[0]]; return [x[0], c(o, 'nhap'), c(o, 'mang_di'), c(o, 'mang_ve'), c(o, 'ban'), c(o, 'tang'), c(o, 'huy')]; }),
        gc: 'Đây là số nhập – xuất trong tháng, KHÔNG phải tồn kho.' },
      cua('TH') && { t: 'Kho Thanh Hóa 7 ngày (SL)', cot: ['Ngày', 'Nhập kho', 'Gửi HN', 'Bán lẻ'],
        dong: d7.slice().reverse().map(function (d) { var o = thNgay[d] || {}; return [nhanNgay_(d), c(o, 'nhap'), c(o, 'gui_hn'), c(o, 'ban_le')]; }) },
      cua('TH') && { t: 'Kho Thanh Hóa theo sản phẩm — tháng này (SL)', cot: ['Sản phẩm', 'Nhập kho', 'Gửi HN', 'Bán lẻ'],
        dong: sapGiam_(Object.keys(thSP).reduce(function (a, s) { a[s] = c(thSP[s], 'nhap'); return a; }, {})).map(function (x) { var o = thSP[x[0]]; return [x[0], c(o, 'nhap'), c(o, 'gui_hn'), c(o, 'ban_le')]; }) },
      ma === 'HN' && { t: 'Thanh Hóa gửi Hà Nội 7 ngày (SL)', cot: ['Ngày', 'Gửi HN'], dong: d7.slice().reverse().map(function (d) { return [nhanNgay_(d), c(thNgay[d], 'gui_hn')]; }) },
      cua('TH') && { t: 'Sản lượng tháng này theo sản phẩm', cot: ['Sản phẩm', 'SL'], dong: sapGiam_(slSP) },
      cua('TH') && { t: 'Sản lượng tháng này theo người', cot: ['Người làm', 'SL'], dong: sapGiam_(slNV) },
      { t: 'Phiếu kho nhập trên NemThanh One (20 phiếu mới nhất)', cot: ['Ngày', 'Kho', 'Loại', 'Sản phẩm', 'SL', 'Người tạo', 'Trạng thái'],
        dong: bang_('NT4', 'phieu_kho_one').filter(function (r) { return !ma || r.kho === (ma === 'HN' ? 'Hà Nội' : 'Thanh Hóa'); }).slice(-20).reverse().map(function (r) { return [r.ngay, r.kho, r.loai, r.san_pham, so_(r.so_luong), r.nguoi_tao, r.trang_thai]; }),
        gc: 'Chạy song song: phiếu nhập trên One CHƯA cộng vào các bảng trên (các bảng trên lấy từ app kho cũ). Khi kho chuyển hẳn sang One, em đổi nguồn.' }
    ])
  };
}

/* ---------- KẾ TOÁN 🔒 ---------- */
function tqKeToan_() {
  var dt = dauThang_(), d7 = bayNgay_(), tu7 = d7[0];
  var quy = bang_('NT5', 'quy_tien_mat'), sq = bang_('NT5', 'so_quy_hn'), dx = bang_('NT5', 'de_xuat_chi'), hd = bang_('NT3', 'hoa_don_gan_day');
  var thu = 0, chi = 0, qNgay = {};
  quy.forEach(function (r) {
    var d = ngayISO_(r.ngay_chung_tu || r.thoi_gian_nhan), v = so_(r.thanh_tien), k = String(r.dvt).trim(); if (!d || (k !== 'thu' && k !== 'chi')) return;
    if (d >= dt) { if (k === 'thu') thu += v; else chi += v; }
    if (d >= tu7) { qNgay[d] = qNgay[d] || { thu: 0, chi: 0 }; qNgay[d][k] += v; }
  });
  var sqThu = 0, sqChi = 0, sqCho = 0;
  sq.forEach(function (r) { var d = ngayISO_(r.ngay); if (d >= dt) { sqThu += so_(r.thu); sqChi += so_(r.chi); } if (/CHO ANH|DUNG/i.test(String(r.da_day_misa))) sqCho++; });
  var giaoThang = 0, chuaTT = {}, chuaTong = 0;
  var daTinh = {};
  hd.forEach(function (r) {
    if (r.tinh_trang !== 'Giao') return;
    var d = ngayISO_(r.ngay), v = so_(r.thanh_tien);
    if (d >= dt) giaoThang += v;
    if (r.thanh_toan === 'Chua thanh toan') { cong_(chuaTT, r.cua_hang, v); chuaTong += v; }
  });
  return {
    the: [
      { n: 'Quỹ tiền mặt: thu tháng này', v: thu, k: 'tien' }, { n: 'Quỹ tiền mặt: chi tháng này', v: chi, k: 'tien' },
      { n: 'Sổ quỹ HN: thu / chi tháng', v: soVN_(sqThu) + ' / ' + soVN_(sqChi) },
      { n: 'Sổ quỹ HN dòng chờ anh', v: sqCho, k: sqCho ? 'warn' : 'ok' },
      { n: 'Tiền hàng giao tháng này', v: giaoThang, k: 'tien' },
      { n: 'HĐ giao "Chưa thanh toán" (2 tháng)', v: chuaTong, k: 'tien' }
    ],
    bieu: { t: 'Quỹ tiền mặt — chi 7 ngày (đ)', nhan: d7.map(nhanNgay_), cot: d7.map(function (d) { return (qNgay[d] || {}).chi || 0; }) },
    bang: [
      { t: 'Quỹ tiền mặt 7 ngày (đ)', cot: ['Ngày', 'Thu', 'Chi'], tien: true,
        dong: d7.slice().reverse().map(function (d) { var o = qNgay[d] || {}; return [nhanNgay_(d), o.thu || 0, o.chi || 0]; }) },
      { t: 'Cửa hàng có HĐ giao ghi "Chưa thanh toán" — 2 tháng gần đây (top 30)', cot: ['Cửa hàng', 'Tiền (đ)'], tien: true, dong: sapGiam_(chuaTT, 30),
        gc: 'Theo cột Thanh toán trên hóa đơn ship. Không thay sổ công nợ kế toán.' },
      { t: 'Đề xuất chi gần đây', cot: Object.keys(dx[0] || {}).filter(function (c) { return c.charAt(0) !== '_'; }).slice(0, 6),
        dong: dx.slice(-10).reverse().map(function (r) { return Object.keys(r).filter(function (c) { return c.charAt(0) !== '_'; }).slice(0, 6).map(function (c) { return r[c]; }); }) }
    ]
  };
}
function soVN_(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

/* ---------- KINH DOANH ---------- */
function tqKinhDoanh_(chiNV) {
  var dt = dauThang_(), homNay = homNay_(), moc14 = ngayLui_(14);
  var hd = bang_('NT3', 'hoa_don_gan_day'), gt = bang_('NT2', 'ghe_tham'), dd = bang_('NT2', 'don_dat_hang');
  if (chiNV) { // khu vực của sale = cửa hàng có NV quản lý là mình (hóa đơn + danh mục cửa hàng)
    var chToi = {}; bang_('NT1', 'cua_hang').forEach(function (c) { if (khopNguoi_(c.nv_quan_ly, chiNV)) chToi[bo_dau_(c.sieu_thi)] = 1; });
    hd = hd.filter(function (r) { return khopNguoi_(r.nv_quan_ly, chiNV) || chToi[bo_dau_(r.cua_hang)]; });
    gt = gt.filter(function (r) { return khopNguoi_(r.sale, chiNV); });
    dd = dd.filter(function (r) { return chToi[bo_dau_(r.doi_tac)] || khopNguoi_(r.ten_nv, chiNV); });
  }
  var sale = {}, chCuoi = {}, chSale = {}, tongTien = 0, slGiao = 0, slDoi = 0, chThang = {};
  hd.forEach(function (r) {
    var d = ngayISO_(r.ngay), s = r.nv_quan_ly || '(chưa gán)', q = so_(r.so_luong), ch = r.cua_hang;
    if (r.tinh_trang === 'Giao' && ch) { if (!chCuoi[ch] || d > chCuoi[ch]) { chCuoi[ch] = d; chSale[ch] = s; } }
    if (d < dt) return;
    var o = sale[s] = sale[s] || { tien: 0, giao: 0, doi: 0, ch: {} };
    var v = tienHD_(r); o.tien += v; tongTien += v;
    if (r.tinh_trang === 'Giao') { o.giao += q; o.ch[ch] = 1; slGiao += q; chThang[ch] = 1; }
    if (r.tinh_trang === 'Doi') { o.doi += q; slDoi += q; }
  });
  var ghe = {}, gheNay = 0;
  gt.forEach(function (r) { var d = ngayISO_(r.ngay); if (d < dt) return; cong_(ghe, r.sale || '?', 1); if (d === homNay) gheNay++; });
  var datNay = {}; dd.forEach(function (r) { if (ngayISO_(r.ngay_chung_tu) === homNay) datNay[r.ma_phieu] = 1; });
  var lau = Object.keys(chCuoi).filter(function (ch) { return chCuoi[ch] < moc14; })
    .sort(function (a, b) { return chCuoi[a] < chCuoi[b] ? -1 : 1; }).slice(0, 40)
    .map(function (ch) { return [chSale[ch], ch, nhanNgay_(chCuoi[ch]), Math.round((Date.parse(homNay) - Date.parse(chCuoi[ch])) / 86400000)]; });
  return {
    the: [
      { n: 'Tiền hàng giao tháng này', v: tongTien, k: 'tien' }, { n: 'Cửa hàng có giao tháng này', v: Object.keys(chThang).length },
      { n: 'SL giao / SL đổi tháng này', v: soVN_(slGiao) + ' / ' + soVN_(slDoi) },
      { n: 'Tỉ lệ đổi / giao', v: slGiao ? Math.round(slDoi / slGiao * 1000) / 10 + '%' : '—', k: slGiao && slDoi / slGiao > 0.3 ? 'warn' : '' },
      { n: 'Ghé thăm hôm nay', v: gheNay }, { n: 'Đơn đặt hôm nay (bot)', v: Object.keys(datNay).length }
    ],
    bieu: { t: 'Tiền hàng giao tháng này theo Sale (triệu đ)', nhan: sapGiam_(Object.keys(sale).reduce(function (a, s) { a[s] = sale[s].tien; return a; }, {})).map(function (x) { return x[0]; }),
      cot: sapGiam_(Object.keys(sale).reduce(function (a, s) { a[s] = sale[s].tien; return a; }, {})).map(function (x) { return Math.round(x[1] / 1e5) / 10; }) },
    bang: [
      { t: 'Theo Sale — tháng này', theo_nguoi: true, cot: ['Sale', 'Tiền giao (đ)', 'Số CH', 'SL giao', 'SL đổi', 'Đổi/giao', 'Ghé thăm'],
        dong: sapGiam_(Object.keys(sale).reduce(function (a, s) { a[s] = sale[s].tien; return a; }, {})).map(function (x) { var o = sale[x[0]]; return [x[0], o.tien, Object.keys(o.ch).length, o.giao, o.doi, o.giao ? Math.round(o.doi / o.giao * 1000) / 10 + '%' : '—', ghe[x[0]] || 0]; }),
        gc: 'Sale = cột "NV quản lý" trên hóa đơn; ghé thăm khớp theo tên ngắn.' },
      { t: 'Cửa hàng quá 14 ngày chưa có hàng giao (trong 2 tháng gần đây)', theo_nguoi: true, cot: ['Sale', 'Cửa hàng', 'Giao cuối', 'Số ngày'], dong: lau }
    ]
  };
}

/* ---------- GIAO VẬN ---------- */
function tqGiaoVan_(chiNV) {
  var homNay = homNay_(), homQua = ngayLui_(1), d7 = bayNgay_(), tu7 = d7[0];
  var hd = bang_('NT3', 'hoa_don_gan_day'), loi = bang_('NT3', 'loi_hoa_don'), cc = bang_('NT6', 'cham_cong_gan_day');
  if (chiNV) { // khu vực của người giao = hóa đơn mình giao
    hd = hd.filter(function (r) { return khopNguoi_(r.nguoi_giao, chiNV); });
    loi = loi.filter(function (r) { return khopNguoi_(r.nv, chiNV); });
    cc = cc.filter(function (r) { return khopNguoi_(r.nv, chiNV); });
  }
  var nguoi = {}, ngay = {};
  hd.forEach(function (r) {
    var d = ngayISO_(r.ngay); if (d < tu7) return;
    var g = r.nguoi_giao || '?';
    ngay[d] = ngay[d] || { hd: {}, tien: 0 }; if (r.inv_id) ngay[d].hd[r.inv_id] = 1;
    ngay[d].tien += tienHD_(r);
    if (d !== homNay && d !== homQua) return;
    var o = nguoi[g] = nguoi[g] || { nay: {}, qua: {}, tienNay: 0, tienQua: 0, doiNay: 0 };
    if (d === homNay) { o.nay[r.inv_id] = 1; o.tienNay += tienHD_(r); if (r.tinh_trang === 'Doi') o.doiNay += so_(r.so_luong); }
    else { o.qua[r.inv_id] = 1; o.tienQua += tienHD_(r); }
  });
  var loiMo = {}; loi.forEach(function (r) { if (!/da sua|xong/.test(bo_dau_(r.trang_thai))) cong_(loiMo, r.nv || '?', 1); });
  var ccNay = {}; cc.forEach(function (r) { if (ngayISO_(r.ngay) !== homNay) return; var o = ccNay[r.nv] = ccNay[r.nv] || { vao: '', ra: '', cb: '' }; var gio = String(r.gio_cham_chuan).slice(11, 16); if (/vao/i.test(bo_dau_(r.kieu))) o.vao = o.vao || gio; else o.ra = gio; if (r.canh_bao) o.cb = r.canh_bao; });
  var tongNay = Object.keys((ngay[homNay] || { hd: {} }).hd).length;
  var tongLoi = Object.keys(loiMo).reduce(function (a, k) { return a + loiMo[k]; }, 0);
  return {
    the: [
      { n: 'Hóa đơn hôm nay', v: tongNay }, { n: 'Hóa đơn hôm qua', v: Object.keys((ngay[homQua] || { hd: {} }).hd).length },
      { n: 'Tiền giao hôm nay', v: (ngay[homNay] || {}).tien || 0, k: 'tien' },
      { n: 'Đã chấm công hôm nay', v: Object.keys(ccNay).length }, { n: 'Lỗi hóa đơn chưa sửa', v: tongLoi, k: tongLoi ? 'warn' : 'ok' }
    ],
    bieu: { t: 'Số hóa đơn 7 ngày', nhan: d7.map(nhanNgay_), cot: d7.map(function (d) { return Object.keys((ngay[d] || { hd: {} }).hd).length; }) },
    bang: [
      { t: 'Theo người giao — hôm nay / hôm qua', theo_nguoi: true, cot: ['Người giao', 'HĐ hôm nay', 'Tiền hôm nay (đ)', 'SL đổi hôm nay', 'HĐ hôm qua', 'Tiền hôm qua (đ)', 'Lỗi HĐ mở'],
        dong: Object.keys(nguoi).sort().map(function (g) { var o = nguoi[g]; return [g, Object.keys(o.nay).length, o.tienNay, o.doiNay, Object.keys(o.qua).length, o.tienQua, loiMo[g] || 0]; }) },
      { t: 'Chấm công hôm nay', theo_nguoi: true, cot: ['Người', 'Vào', 'Ra', 'Cảnh báo'], dong: Object.keys(ccNay).sort().map(function (k) { var o = ccNay[k]; return [k, o.vao, o.ra, o.cb]; }) },
      { t: 'Lỗi hóa đơn chưa sửa theo người', theo_nguoi: true, cot: ['Người', 'Số lỗi'], dong: sapGiam_(loiMo) }
    ]
  };
}
/* CSKH: tqCskh_ ở 08_crm.js */
