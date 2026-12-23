/**
 * Báo cáo doanh số cho Điều hành (chỉ đọc bảng đã chép).
 *  - Mở mới theo sale: NT2.dot_mo_ma (chép tab Dot_mo_ma của van-don-sale). Doanh số = "M0 Thuần" = giao − thu hồi, KHÔNG trừ đổi (anh chốt 07/12, V-261207-05).
 *    Sale = cột "Chủ đo". Bỏ dòng có "Loại bỏ (x)".
 *  - Thanh Hóa: NT4.ban_le_th (nối các tab BL-YYYY-MM sổ kho TH). Doanh số = cột tong_tien.
 */
function soTien_(v) {
  if (typeof v === 'number') return v;
  var s = String(v || '').trim(); if (!s) return 0;
  s = s.replace(/\s|đ/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
  return Number(s) || 0;
}
function cotKhop_(r, re) { var k = Object.keys(r).filter(function (x) { return re.test(x); })[0]; return k ? r[k] : ''; }
function thangDs_(n) { var a = []; for (var i = n - 1; i >= 0; i--) a.push(thangLui_(i)); return a; }
function nhanThang_(t) { return t.slice(5) + '/' + t.slice(2, 4); }
function trieu_(v) { return Math.round(v / 1e5) / 10; }
function sapXep_(o, k) { return Object.keys(o).sort(function (a, b) { return o[b][k] - o[a][k]; }); }

var MOC_MO_MOI = 25000000; // mốc KPI mở mới / sale / tháng — theo bảng lương T11 anh chốt 07/12 (doanh-so-mo-moi-t11-lam-luong_20261207.xlsx)
/** Mọi đợt mở mã còn tính (bỏ dòng 'Loại bỏ'); chiNV = chỉ của 1 sale. Dùng chung với 36_san_luong.js */
function dsDot_(chiNV) {
  return docBang_('NT2', 'dot_mo_ma').map(function (r) {
    return { thang: String(r.thang_dot || '').slice(0, 7) || String(ngayISO_(r.ngay_mo) || '').slice(0, 7), ngay: ngayISO_(r.ngay_mo) || '', ch: r.cua_hang, chuoi: r.chuoi, nhom: r.nhom_ma, sku: r.sku_dau_tien,
      loai: r.loai, sale: String(r.chu_do || r.sale_khu_vuc || '').trim() || '(chưa rõ)', bo: String(cotKhop_(r, /^loai_bo/)).trim(),
      giao: soTien_(r.m0_giao), thu: soTien_(r.m0_thu_hoi), doi: soTien_(r.m0_doi), m0: soTien_(r.m0_thuan), m1: soTien_(r.m1_thuan), m2: soTien_(r.m2_thuan), tt: r.trang_thai, co: cotKhop_(r, /^co$/) };
  }).filter(function (x) { return x.thang && !x.bo && (!chiNV || laCuaToi_(chiNV, x.sale)); });
}
function dsMoMoi_(thang, chiNV) {
  thang = /^\d{4}-\d{2}$/.test(thang || '') ? thang : homNay_().slice(0, 7);
  var ds = dsDot_(chiNV);
  var cua = ds.filter(function (x) { return x.thang === thang; });
  var sale = {};
  cua.forEach(function (x) { var o = sale[x.sale] || (sale[x.sale] = { dot: 0, ch: {}, giao: 0, thu: 0, doi: 0, m0: 0, m1: 0, m2: 0 });
    o.dot++; o.ch[x.ch] = 1; o.giao += x.giao; o.thu += x.thu; o.doi += x.doi; o.m0 += x.m0; o.m1 += x.m1; o.m2 += x.m2; });
  var th = thangDs_(6), m0Th = {}, dotTh = {}; th.forEach(function (t) { m0Th[t] = 0; dotTh[t] = 0; });
  ds.forEach(function (x) { if (m0Th[x.thang] != null) { m0Th[x.thang] += x.m0; dotTh[x.thang]++; } });
  var tong = cua.reduce(function (a, x) { return a + x.m0; }, 0), chMoi = {}; cua.forEach(function (x) { chMoi[x.ch] = 1; });
  var loai = {}; cua.forEach(function (x) { var k = x.loai || '(trống)'; var o = loai[k] || (loai[k] = { n: 0, m0: 0 }); o.n++; o.m0 += x.m0; });
  // sale × 6 tháng
  var bangTh = {}; ds.forEach(function (x) { if (m0Th[x.thang] == null) return; (bangTh[x.sale] = bangTh[x.sale] || {})[x.thang] = ((bangTh[x.sale] || {})[x.thang] || 0) + x.m0; });
  return { ok: true, thang: thang, tinh_luc: bayGio_(), cua: cua, m0_sale: Object.keys(sale).reduce(function (a, s) { a[s] = sale[s].m0; return a; }, {}),
    the: [{ n: 'Doanh số mở mới tháng ' + nhanThang_(thang) + ' (M0 thuần)', v: tong, k: 'tien' }, { n: 'Số đợt mở mã', v: cua.length }, { n: 'Số cửa hàng có mã mới', v: Object.keys(chMoi).length },
      { n: 'Số sale có mở mới', v: Object.keys(sale).length }, { n: 'Thu hồi trong tháng mở', v: cua.reduce(function (a, x) { return a + x.thu; }, 0), k: 'tien' }],
    bieu_ds: [{ t: 'Doanh số mở mới 6 tháng (triệu đ)', nhan: th.map(nhanThang_), cot: th.map(function (t) { return trieu_(m0Th[t]); }) }, { t: 'Số đợt mở mã 6 tháng', nhan: th.map(nhanThang_), cot: th.map(function (t) { return dotTh[t]; }) }],
    bang: [
      { t: 'Theo sale — tháng ' + nhanThang_(thang), cot: ['Sale', 'Đợt mở', 'Cửa hàng', 'Giao (đ)', 'Thu hồi (đ)', 'M0 thuần (đ)', '% mốc 25 tr', 'M1 thuần (đ)', 'M2 thuần (đ)'], thanh: 5, rong: true,
        dong: sapXep_(sale, 'm0').map(function (k) { var o = sale[k]; return [k, o.dot, Object.keys(o.ch).length, o.giao, o.thu, o.m0, Math.round(o.m0 * 100 / MOC_MO_MOI) + '%', o.m1, o.m2]; }) },
      { t: 'Sale × 6 tháng (M0 thuần, đ)', cot: ['Sale'].concat(th.map(nhanThang_)), rong: true, dong: Object.keys(bangTh).sort().map(function (k) { return [k].concat(th.map(function (t) { return bangTh[k][t] || 0; })); }) },
      { t: 'Theo loại mở', cot: ['Loại', 'Đợt', 'M0 thuần (đ)'], thanh: 2, dong: sapXep_(loai, 'm0').map(function (k) { return [k, loai[k].n, loai[k].m0]; }) },
      { t: 'Chi tiết đợt mở tháng ' + nhanThang_(thang) + ' (' + cua.length + ')', cot: ['Ngày mở', 'Cửa hàng', 'Nhóm mã', 'Sale', 'M0 thuần (đ)', 'M1 thuần (đ)', 'Trạng thái'], rong: true,
        dong: cua.sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; }).slice(0, 300).map(function (x) { return [x.ngay, x.ch, x.nhom, x.sale, x.m0, x.m1, x.tt]; }) }],
    gc: 'Nguồn: tab Dot_mo_ma (van-don-sale), chép mỗi 30 phút. M0 thuần = giao − thu hồi trong tháng mở, KHÔNG trừ đổi (anh chốt 07/12). Sale = cột "Chủ đo". Bỏ dòng đánh dấu Loại bỏ.' };
}

/** Tách "Nem nuong x18 @30000; Nem Thinh x1 (Tang)" → [{sp, sl, tien, tang}] */
function tachChiTietTH_(s) {
  return String(s || '').split(';').map(function (p) {
    var m = p.trim().match(/^(.*?)\s*x\s*([\d.,]+)\s*(?:@\s*([\d.,]+))?\s*(\(.*\))?$/i); if (!m) return null;
    var sl = Number(String(m[2]).replace(',', '.')) || 0, gia = m[3] ? soTien_(m[3]) : 0, tang = /tang/i.test(m[4] || '');
    return { sp: m[1].trim(), sl: sl, tien: tang ? 0 : sl * gia, tang: tang };
  }).filter(Boolean);
}
function dsThanhHoa_(thang) {
  var nay = homNay_(); thang = /^\d{4}-\d{2}$/.test(thang || '') ? thang : nay.slice(0, 7);
  var ds = docBang_('NT4', 'ban_le_th').map(function (r) { return { ngay: ngayISO_(r.ngay) || '', nv: r.nhan_vien || '(trống)', kh: r.khach_hang || '(khách lẻ)', ct: r.chi_tiet_san_pham, tt: r.tinh_trang, tien: soTien_(r.tong_tien), sl: soTien_(r.tong_sl), ttoan: r.thanh_toan }; })
    .filter(function (x) { return x.ngay; });
  var cua = ds.filter(function (x) { return x.ngay.slice(0, 7) === thang; }), tong = cua.reduce(function (a, x) { return a + x.tien; }, 0);
  // cùng kỳ tháng trước (tới cùng ngày)
  var tTruoc = (function () { var d = new Date(thang + '-01T00:00:00'); d.setMonth(d.getMonth() - 1); return Utilities.formatDate(d, ONE_TZ_(), 'yyyy-MM'); })();
  var ngayCK = thang === nay.slice(0, 7) ? nay.slice(8) : '31';
  var ck = ds.filter(function (x) { return x.ngay.slice(0, 7) === tTruoc && x.ngay.slice(8) <= ngayCK; }).reduce(function (a, x) { return a + x.tien; }, 0);
  var th = thangDs_(6), tTh = {}; th.forEach(function (t) { tTh[t] = 0; }); ds.forEach(function (x) { var t = x.ngay.slice(0, 7); if (tTh[t] != null) tTh[t] += x.tien; });
  var soNgay = new Date(+thang.slice(0, 4), +thang.slice(5), 0).getDate(), ngayN = [], tN = {};
  for (var i = 1; i <= soNgay; i++) { var d = thang + '-' + ('0' + i).slice(-2); ngayN.push(d); tN[d] = 0; }
  cua.forEach(function (x) { if (tN[x.ngay] != null) tN[x.ngay] += x.tien; });
  var nv = {}, kh = {}, sp = {}, ttoan = {};
  cua.forEach(function (x) {
    var o = nv[x.nv] || (nv[x.nv] = { don: 0, tien: 0 }); o.don++; o.tien += x.tien;
    var k = kh[x.kh] || (kh[x.kh] = { don: 0, tien: 0 }); k.don++; k.tien += x.tien;
    var t = ttoan[x.ttoan || '(trống)'] || (ttoan[x.ttoan || '(trống)'] = { don: 0, tien: 0 }); t.don++; t.tien += x.tien;
    tachChiTietTH_(x.ct).forEach(function (c) { var s = sp[c.sp] || (sp[c.sp] = { sl: 0, tang: 0, tien: 0 }); if (c.tang) s.tang += c.sl; else { s.sl += c.sl; s.tien += c.tien; } });
  });
  var homnay = ds.filter(function (x) { return x.ngay === nay; }).reduce(function (a, x) { return a + x.tien; }, 0);
  return { ok: true, thang: thang, tinh_luc: bayGio_(),
    the: [{ n: 'Doanh số Thanh Hóa tháng ' + nhanThang_(thang), v: tong, k: 'tien' }, { n: 'Cùng kỳ tháng trước (tới ngày ' + ngayCK + ')', v: ck, k: 'tien' },
      { n: 'So cùng kỳ', v: ck ? (tong >= ck ? '+' : '') + Math.round((tong - ck) * 100 / ck) + '%' : '—', k: tong >= ck ? 'ok' : 'warn' },
      { n: 'Số đơn', v: cua.length }, { n: 'Trung bình / đơn', v: cua.length ? Math.round(tong / cua.length) : 0, k: 'tien' }, { n: 'Hôm nay', v: homnay, k: 'tien' }],
    bieu_ds: [{ t: 'Doanh số TH 6 tháng (triệu đ)', nhan: th.map(nhanThang_), cot: th.map(function (t) { return trieu_(tTh[t]); }) },
      { t: 'Doanh số từng ngày tháng ' + nhanThang_(thang) + ' (nghìn đ)', nhan: ngayN.map(function (d) { return d.slice(8); }), cot: ngayN.map(function (d) { return Math.round(tN[d] / 1000); }) }],
    bang: [
      { t: 'Theo nhân viên bán', cot: ['Nhân viên', 'Đơn', 'Doanh số (đ)'], thanh: 2, dong: sapXep_(nv, 'tien').map(function (k) { return [k, nv[k].don, nv[k].tien]; }) },
      { t: 'Theo sản phẩm', cot: ['Sản phẩm', 'SL bán', 'SL tặng', 'Tiền (đ)'], thanh: 3, dong: sapXep_(sp, 'tien').map(function (k) { return [k, sp[k].sl, sp[k].tang, sp[k].tien]; }) },
      { t: 'Theo thanh toán', cot: ['Thanh toán', 'Đơn', 'Tiền (đ)'], thanh: 2, dong: sapXep_(ttoan, 'tien').map(function (k) { return [k, ttoan[k].don, ttoan[k].tien]; }) },
      { t: 'Top 20 khách', cot: ['Khách', 'Đơn', 'Tiền (đ)'], thanh: 2, dong: sapXep_(kh, 'tien').slice(0, 20).map(function (k) { return [k, kh[k].don, kh[k].tien]; }) }],
    gc: 'Nguồn: sổ bán lẻ Thanh Hóa (tab BL-YYYY-MM, Sheet kho TH), chép mỗi 30 phút. Doanh số = tổng tiền đơn; hàng tặng không tính tiền. Thanh Hóa không bán siêu thị nên đây là toàn bộ doanh số chi nhánh (anh xác nhận 09/12).' };
}
