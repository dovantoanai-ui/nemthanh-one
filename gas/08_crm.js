/**
 * CRM khách lẻ trên One — đọc bảng chép từ sổ CRM cũ (NT2.crm_*) + phiếu nhập trên One (khach_one, don_le_one, cham_soc_one).
 * Sổ CRM cũ chỉ ĐỌC. Số lần mua / tổng chi / hạng lấy nguyên từ CRM (đã gồm số khách cũ nạp 1 lần), không tự tính lại.
 */
var CRM_PB = ['crm', 'cskh', 'dieu-hanh'];
var CRM_VIEC_DONG = ['xong', 'bo_qua', 'huy'];

function crmQuyen_(nv) { return nv.vai === 'chu' || dsPB_(nv).some(function (p) { return CRM_PB.indexOf(p) >= 0; }); }
function conHieuLuc_(r) { return r.trang_thai !== 'Đã hủy' && r.trang_thai !== 'Hủy'; }

/** Danh bạ khách: CRM + khách thêm trên One (One không đè CRM khi trùng SĐT). */
function crmDanhBa_() {
  var k = 'crm_db|' + demBan_('NT2.crm_khach') + '|' + demBan_('NT2.khach_one'), dem = demLay_(k); if (dem) return dem;
  var ds = [], gap = {};
  docBang_('NT2', 'crm_khach').forEach(function (r) {
    var sdt = chuanSdt_(r.sdt); if (!sdt || gap[sdt]) return; gap[sdt] = 1;
    ds.push({ sdt: sdt, ten: r.ten_goi || r.ten_zalo || '', ten_khac: [r.ten_khac, r.ten_zalo].filter(String).join(' '), hang: r.hang || '', so_lan_mua: Number(r.so_lan_mua) || 0,
      lan_mua_cuoi: ngayISO_(r.lan_mua_cuoi) || '', tong_chi: Number(r.tong_chi) || 0, khu_vuc: r.khu_vuc || '', nguon: 'CRM' });
  });
  docBang_('NT2', 'khach_one').filter(conHieuLuc_).forEach(function (r) {
    var sdt = chuanSdt_(r.sdt); if (!sdt || gap[sdt]) return; gap[sdt] = 1;
    ds.push({ sdt: sdt, ten: r.ten_goi, ten_khac: '', hang: '', so_lan_mua: 0, lan_mua_cuoi: '', tong_chi: 0, khu_vuc: r.khu_vuc || '', nguon: 'One' });
  });
  demGhi_(k, ds, 1800);
  return ds;
}

/** Tìm khách theo SĐT (≥ 3 số) hoặc tên. Trống = 30 khách mua gần nhất. */
function crmTim_(nv, tim) {
  if (!crmQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var ds = crmDanhBa_(), t = bo_dau_(tim || ''), so = String(tim || '').replace(/\D/g, '');
  var kq = !t ? ds.slice() : ds.filter(function (x) {
    if (so.length >= 3 && x.sdt.indexOf(so.replace(/^84/, '0')) >= 0) return true;
    return bo_dau_(x.ten + ' ' + x.ten_khac).indexOf(t) >= 0;
  });
  kq.sort(function (a, b) { return a.lan_mua_cuoi < b.lan_mua_cuoi ? 1 : a.lan_mua_cuoi > b.lan_mua_cuoi ? -1 : 0; });
  return { ok: true, tong_khach: ds.length, tong: kq.length, ds: kq.slice(0, 30) };
}

/** Hồ sơ 1 khách: thông tin + đơn (CRM, One, lịch sử cũ) + chăm sóc + việc đang mở. */
function crmHoSo_(nv, sdtVao) {
  if (!crmQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var sdt = chuanSdt_(sdtVao); if (!sdt) return { ok: false, loi: 'Thiếu SĐT.' };
  var cung = function (v) { return chuanSdt_(v) === sdt; };
  var kh = docBang_('NT2', 'crm_khach').filter(function (r) { return cung(r.sdt); })[0];
  var khOne = docBang_('NT2', 'khach_one').filter(function (r) { return cung(r.sdt) && conHieuLuc_(r); })[0];
  if (!kh && !khOne) return { ok: false, loi: 'Không thấy khách ' + sdt };
  var thongTin = {};
  if (kh) ['ten_goi', 'xung_ho', 'dia_chi', 'khu_vuc', 'hang', 'so_lan_mua', 'tong_chi', 'lan_mua_dau', 'lan_mua_cuoi', 'sp_hay_mua', 'nguon_dau', 'zalo', 'ten_zalo', 'nv_phu_trach', 'hen_ngay', 'ghi_chu']
    .forEach(function (c) { if (kh[c] !== '' && kh[c] != null) thongTin[c] = c.indexOf('lan_mua') === 0 || c === 'hen_ngay' ? (ngayISO_(kh[c]) || kh[c]) : kh[c]; });
  else ['ten_goi', 'xung_ho', 'dia_chi', 'khu_vuc', 'nguon', 'ghi_chu'].forEach(function (c) { if (khOne[c]) thongTin[c] = khOne[c]; });

  var don = docBang_('NT2', 'crm_don').filter(function (r) { return cung(r.sdt_mua); }).map(function (r) {
    return { ngay: ngayISO_(r.ngay) || r.ngay, san_pham: r.san_pham, tong_tien: Number(r.tong_tien) || 0, trang_thai: r.trang_thai, kenh: r.kenh_chot, nguon: 'CRM' }; });
  var gom = {};
  docBang_('NT2', 'don_le_one').filter(function (r) { return cung(r.sdt) && conHieuLuc_(r); }).forEach(function (r) {
    var g = gom[r.ma] || (gom[r.ma] = { ngay: r.ngay, sp: [], tong_tien: Number(r.tong_tien) || 0, trang_thai: r.trang_thai, kenh: r.kenh, nguon: 'One' });
    g.sp.push(r.san_pham + ' x' + r.so_luong);
  });
  Object.keys(gom).forEach(function (m) { var g = gom[m]; g.san_pham = g.sp.join(', '); delete g.sp; don.push(g); });
  docBang_('NT2', 'crm_don_cu').filter(function (r) { return cung(r.sdt); }).forEach(function (r) {
    don.push({ ngay: ngayISO_(r.ngay) || r.ngay, san_pham: r.san_pham, tong_tien: Number(r.tong_tien) || 0, trang_thai: r.thanh_toan || '', kenh: r.nguon, nguon: 'Lịch sử cũ' }); });
  don.sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0; });

  var cs = docBang_('NT2', 'crm_cham_soc').filter(function (r) { return cung(r.sdt); }).map(function (r) {
    return { luc: String(r.luc).replace('T', ' ').slice(0, 16), viec: r.viec, ket_qua: r.ket_qua, y_kien: r.y_kien, nguoi: r.nguoi_ghi, nguon: 'CRM' }; });
  docBang_('NT2', 'cham_soc_one').filter(function (r) { return cung(r.sdt) && conHieuLuc_(r); }).forEach(function (r) {
    cs.push({ luc: r.ngay + ' ' + String(r.tao_luc).slice(11, 16), viec: r.kenh, ket_qua: r.ket_qua, y_kien: r.y_kien + (r.hen_ngay ? ' · hẹn ' + r.hen_ngay : ''), nguoi: r.nguoi_tao, nguon: 'One' }); });
  cs.sort(function (a, b) { return a.luc < b.luc ? 1 : a.luc > b.luc ? -1 : 0; });

  var daGhi = viecDaGhi_();
  var viec = docBang_('NT2', 'crm_viec').filter(function (r) { return cung(r.sdt) && CRM_VIEC_DONG.indexOf(r.trang_thai) < 0 && !daGhi[r.viec_id]; })
    .map(function (r) { return { viec_id: r.viec_id, ngay: ngayISO_(r.ngay) || r.ngay, loai: r.loai_viec, ly_do: r.ly_do, kenh: r.kenh }; });
  return { ok: true, sdt: sdt, nguon: kh ? 'CRM' : 'One', thong_tin: thongTin, don: don.slice(0, 50), so_don: don.length, cham_soc: cs.slice(0, 50), viec: viec };
}

function viecDaGhi_() { var m = {}; docBang_('NT2', 'cham_soc_one').forEach(function (r) { if (r.viec_id && conHieuLuc_(r)) m[r.viec_id] = r.ket_qua; }); return m; }

/** Việc chăm sóc đang mở (CRM sinh, 14 ngày gần đây) + hàng chờ Messenger chưa xong. */
function crmViec_(nv) {
  if (!crmQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var tenKh = {}; crmDanhBa_().forEach(function (x) { tenKh[x.sdt] = x; });
  var daGhi = viecDaGhi_(), moc = ngayLui_(14);
  var viec = docBang_('NT2', 'crm_viec').filter(function (r) { var d = ngayISO_(r.ngay); return d && d >= moc && CRM_VIEC_DONG.indexOf(r.trang_thai) < 0 && !daGhi[r.viec_id]; })
    .map(function (r) { var s = chuanSdt_(r.sdt), k = tenKh[s] || {};
      return { viec_id: r.viec_id, ngay: ngayISO_(r.ngay), sdt: s, ten: k.ten || '', hang: k.hang || '', loai: r.loai_viec, ly_do: r.ly_do, kenh: r.kenh, tin: r.tin_soan_san, trang_thai: r.trang_thai }; })
    .sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; });
  var mess = docBang_('NT2', 'crm_hang_cho_mess').filter(function (r) { return r.trang_thai !== 'xong' && String(r.thu) !== '1'; })
    .map(function (r) { return { luc: String(r.thoi_gian).replace('T', ' ').slice(0, 16), loai: r.loai, tom_tat: r.tom_tat, sdt: chuanSdt_(r.sdt) || r.sdt, mon: r.mon_so_luong, trang_thai: r.trang_thai, nv: r.nv_xu_ly }; })
    .reverse().slice(0, 50);
  return { ok: true, viec: viec.slice(0, 100), so_viec: viec.length, mess: mess };
}

/* ---------- Dashboard CRM khách lẻ ---------- */
function thangLui_(n) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return Utilities.formatDate(d, ONE_TZ_(), 'yyyy-MM'); }
/** Mọi đơn khách lẻ về 1 dạng {ngay, sdt, tien, kenh, nguon}: CRM (bỏ đơn hủy) + One (gộp theo mã) + lịch sử cũ. */
function crmMoiDon_() {
  var ds = [];
  docBang_('NT2', 'crm_don').forEach(function (r) { if (/huy/.test(bo_dau_(r.trang_thai))) return; ds.push({ ngay: ngayISO_(r.ngay) || '', sdt: chuanSdt_(r.sdt_mua), tien: Number(r.tong_tien) || 0, kenh: r.kenh_chot || 'khác', nguon: 'CRM' }); });
  var g = {}; docBang_('NT2', 'don_le_one').filter(conHieuLuc_).forEach(function (r) { if (!g[r.ma]) { g[r.ma] = 1; ds.push({ ngay: r.ngay, sdt: chuanSdt_(r.sdt), tien: Number(r.tong_tien) || 0, kenh: r.kenh || 'Khác', nguon: 'One' }); } });
  docBang_('NT2', 'crm_don_cu').forEach(function (r) { ds.push({ ngay: ngayISO_(r.ngay) || '', sdt: chuanSdt_(r.sdt), tien: Number(r.tong_tien) || 0, kenh: r.nguon || 'cũ', nguon: 'Cũ' }); });
  return ds.filter(function (x) { return x.ngay; });
}
function tqCrm_() {
  var kh = crmDanhBa_(), nay = homNay_(), moc30 = ngayLui_(30), thang = homNay_().slice(0, 7), don = crmMoiDon_();
  var daMua = kh.filter(function (x) { return x.so_lan_mua > 0; }), quay = kh.filter(function (x) { return x.so_lan_mua >= 2; });
  var donThang = don.filter(function (x) { return x.ngay.slice(0, 7) === thang; }), tienThang = donThang.reduce(function (a, x) { return a + x.tien; }, 0);
  var v = crmViec_({ vai: 'chu' });
  // 6 tháng
  var th = []; for (var i = 5; i >= 0; i--) th.push(thangLui_(i));
  var dTh = {}, tTh = {}, kTh = {}; th.forEach(function (t) { dTh[t] = 0; tTh[t] = 0; kTh[t] = {}; });
  don.forEach(function (x) { var t = x.ngay.slice(0, 7); if (dTh[t] != null) { dTh[t]++; tTh[t] += x.tien; kTh[t][x.sdt] = 1; } });
  // hạng
  var HG = { kim_cuong: 'Kim cương', bach_kim: 'Bạch kim', vang: 'Vàng', '': 'Chưa xếp hạng' }, hang = {};
  kh.forEach(function (x) { var k = HG[x.hang] ? x.hang : ''; var o = hang[k] || (hang[k] = { n: 0, chi: 0 }); o.n++; o.chi += x.tong_chi; });
  // khu vực
  var kv = {}; kh.forEach(function (x) { var k = x.khu_vuc || 'Chưa rõ'; var o = kv[k] || (kv[k] = { n: 0, mua: 0, chi: 0 }); o.n++; if (x.so_lan_mua > 0) o.mua++; o.chi += x.tong_chi; });
  // kênh 90 ngày
  var moc90 = ngayLui_(90), kenh = {};
  don.filter(function (x) { return x.ngay >= moc90; }).forEach(function (x) { var k = String(x.kenh || 'khác').toLowerCase(); var o = kenh[k] || (kenh[k] = { n: 0, t: 0 }); o.n++; o.t += x.tien; });
  // đến chu kỳ mua lại: mua cuối cách 21–60 ngày (21 = chu kỳ mặc định trong cài đặt CRM)
  var den = kh.filter(function (x) { return x.lan_mua_cuoi && x.lan_mua_cuoi <= ngayLui_(21) && x.lan_mua_cuoi >= ngayLui_(60); })
    .sort(function (a, b) { return b.tong_chi - a.tong_chi; });
  // kết quả chăm sóc 30 ngày
  var kq = {};
  docBang_('NT2', 'crm_cham_soc').forEach(function (r) { var d = String(r.luc).slice(0, 10); if (d >= moc30) { var k = r.ket_qua || '(trống)'; kq[k] = (kq[k] || 0) + 1; } });
  docBang_('NT2', 'cham_soc_one').filter(conHieuLuc_).forEach(function (r) { if (r.ngay >= moc30) { var k = r.ket_qua + ' (One)'; kq[k] = (kq[k] || 0) + 1; } });
  var top = kh.slice().sort(function (a, b) { return b.tong_chi - a.tong_chi; }).slice(0, 15);
  var nhanTh = function (t) { return t.slice(5) + '/' + t.slice(2, 4); };
  return {
    the: [{ n: 'Khách trong danh bạ', v: kh.length }, { n: 'Khách đã mua', v: daMua.length }, { n: 'Khách mua lại (≥ 2 lần)', v: quay.length },
      { n: 'Tỉ lệ mua lại', v: daMua.length ? Math.round(quay.length * 100 / daMua.length) + '%' : '—' },
      { n: 'Khách mua trong 30 ngày', v: kh.filter(function (x) { return x.lan_mua_cuoi >= moc30; }).length },
      { n: 'Đơn tháng này', v: donThang.length }, { n: 'Tiền đơn tháng này', v: tienThang, k: 'tien' },
      { n: 'Trung bình / đơn (tháng)', v: donThang.length ? Math.round(tienThang / donThang.length) : 0, k: 'tien' },
      { n: 'Việc chăm sóc đang mở', v: v.so_viec, k: v.so_viec ? 'warn' : 'ok' }, { n: 'Hàng chờ Messenger', v: v.mess.length, k: v.mess.length ? 'warn' : 'ok' }],
    bieu_ds: [{ t: 'Số đơn khách lẻ 6 tháng', nhan: th.map(nhanTh), cot: th.map(function (t) { return dTh[t]; }) },
      { t: 'Tiền đơn khách lẻ 6 tháng (triệu đ)', nhan: th.map(nhanTh), cot: th.map(function (t) { return Math.round(tTh[t] / 1e5) / 10; }) },
      { t: 'Số khách mua mỗi tháng', nhan: th.map(nhanTh), cot: th.map(function (t) { return Object.keys(kTh[t]).length; }) }],
    bang: [
      { t: 'Khách theo hạng', cot: ['Hạng', 'Số khách', 'Tổng chi (đ)'], thanh: 1, dong: ['kim_cuong', 'bach_kim', 'vang', ''].filter(function (k) { return hang[k]; }).map(function (k) { return [HG[k], hang[k].n, hang[k].chi]; }) },
      { t: 'Khách theo khu vực', cot: ['Khu vực', 'Số khách', 'Đã mua', 'Tổng chi (đ)'], thanh: 1, dong: Object.keys(kv).sort(function (a, b) { return kv[b].n - kv[a].n; }).map(function (k) { return [k, kv[k].n, kv[k].mua, kv[k].chi]; }) },
      { t: 'Đơn theo kênh chốt (90 ngày)', cot: ['Kênh', 'Số đơn', 'Tiền (đ)'], thanh: 1, dong: Object.keys(kenh).sort(function (a, b) { return kenh[b].n - kenh[a].n; }).map(function (k) { return [k, kenh[k].n, kenh[k].t]; }) },
      { t: 'Kết quả chăm sóc 30 ngày', cot: ['Kết quả', 'Số lần'], thanh: 1, dong: Object.keys(kq).sort(function (a, b) { return kq[b] - kq[a]; }).map(function (k) { return [k, kq[k]]; }) },
      { t: 'Đến chu kỳ mua lại (' + den.length + ' khách)', cot: ['Khách', 'SĐT', 'Lần mua', 'Mua cuối', 'Tổng chi (đ)'], dong: den.slice(0, 20).map(function (x) { return [x.ten, x.sdt, x.so_lan_mua, x.lan_mua_cuoi, x.tong_chi]; }),
        gc: 'Mua lần cuối cách nay 21–60 ngày (21 ngày = chu kỳ mua lại mặc định trong cài đặt CRM). Xếp theo tổng chi.' },
      { t: 'Top 15 khách theo tổng chi', cot: ['Khách', 'SĐT', 'Hạng', 'Lần mua', 'Mua cuối', 'Tổng chi (đ)'], dong: top.map(function (x) { return [x.ten, x.sdt, HG[x.hang] || '', x.so_lan_mua, x.lan_mua_cuoi, x.tong_chi]; }) }],
    gc: 'Số khách, lần mua, tổng chi, hạng lấy nguyên từ CRM khách lẻ (chép mỗi 15 phút). Đơn = đơn CRM (bỏ đơn hủy) + đơn nhập trên One + lịch sử đơn khách cũ.'
  };
}

/* ---------- Dashboard CSKH: phản hồi khách + nhật ký cửa hàng ---------- */
function tqCskh_() {
  var ph = docBang_('NT2', 'phan_hoi_one').filter(function (r) { return r.trang_thai !== 'Đã hủy'; }), nk = docBang_('NT2', 'ch_nhat_ky');
  var dem = function (ds, k) { var o = {}; ds.forEach(function (r) { var x = r[k] || '(trống)'; o[x] = (o[x] || 0) + 1; }); return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (x) { return [x, o[x]]; }); };
  var mo = ph.filter(function (r) { return r.trang_thai !== 'Đã xong'; }), bay = bayNgay_(), d7 = {};
  bay.forEach(function (d) { d7[d] = 0; }); ph.forEach(function (r) { if (d7[r.ngay] != null) d7[r.ngay]++; });
  var cot = Object.keys(nk[0] || {}).filter(function (c) { return c.charAt(0) !== '_'; }).slice(0, 7);
  return {
    the: [{ n: 'Phản hồi khách (tất cả)', v: ph.length }, { n: 'Chưa xử lý xong', v: mo.length, k: mo.length ? 'warn' : 'ok' },
      { n: 'Phản hồi gấp chưa xong', v: mo.filter(function (r) { return r.muc_do === 'Gấp'; }).length, k: 'warn' }, { n: 'Dòng nhật ký cửa hàng', v: nk.length }],
    bieu: { t: 'Phản hồi khách 7 ngày', nhan: bay.map(nhanNgay_), cot: bay.map(function (d) { return d7[d]; }) },
    bang: [{ t: 'Phản hồi theo trạng thái', cot: ['Trạng thái', 'Số'], thanh: 1, dong: dem(ph, 'trang_thai') },
      { t: 'Phản hồi theo kênh', cot: ['Kênh', 'Số'], thanh: 1, dong: dem(ph, 'kenh') },
      { t: 'Phản hồi chưa xong', cot: ['Ngày', 'Khách', 'Kênh', 'Nội dung', 'Mức độ'], dong: mo.slice(-20).reverse().map(function (r) { return [r.ngay, r.khach, r.kenh, r.noi_dung, r.muc_do]; }) },
      { t: 'Nhật ký cửa hàng mới nhất', cot: cot, dong: nk.slice(-20).reverse().map(function (r) { return cot.map(function (c) { return r[c]; }); }) }],
    gc: 'Khách lẻ, đơn lẻ, chăm sóc: xem mục CRM khách lẻ.'
  };
}

/* ---------- Hạ tầng (chỉ Chủ): đường dẫn các sổ dữ liệu ---------- */
var TEN_SO = { NT1: 'NT1 · Danh mục', NT2: 'NT2 · Bán hàng + CRM', NT3: 'NT3 · Giao vận', NT4: 'NT4 · Kho', NT5: 'NT5 · Kế toán 🔒', NT6: 'NT6 · Nhân sự 🔒', NT7: 'NT7 · Điều hành', NT8: 'NT8 · Hệ thống' };
var TEN_CU = { MASTER: 'MasterData', VDS: 'Vận đơn – sale (van-don-sale)', DH: 'App Điều hành cũ', KHO_HN: 'Kho Hà Nội', KHO_TH: 'Kho Thanh Hóa', PB: 'Bot phòng ban (đơn đặt hàng)',
  HGV: 'Bot giao việc', KT_TELE: 'Kế toán Telegram (quỹ, đề xuất chi)', MISA: 'MISA (sổ quỹ HN)', CRM: 'CRM khách lẻ (so-khach-le)' };
function haTang_(nv) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Chủ xem được.' };
  var url = function (id) { return 'https://docs.google.com/spreadsheets/d/' + id + '/edit'; };
  var p = PropertiesService.getScriptProperties();
  var moi = Object.keys(ONE.SO).map(function (k) {
    var bang = DONG_BO.filter(function (j) { return j.so === k; }).map(function (j) { var t = Number(p.getProperty('ONE_DB_' + j.ma) || 0);
      return { ten: j.dich, tu: TEN_CU[j.nguon] + ' › ' + j.tab, phut: j.phut, cuoi: t ? Utilities.formatDate(new Date(t), ONE_TZ_(), 'dd/MM HH:mm') : 'chưa chép' }; });
    var one = Object.keys(GHI).filter(function (b) { return GHI[b].so === k; }).map(function (b) { return GHI[b].tab; });
    return { ma: k, ten: TEN_SO[k], url: url(ONE.SO[k]), bang: bang, one: one };
  });
  var cu = Object.keys(ONE.CU).map(function (k) { return { ma: k, ten: TEN_CU[k] || k, url: url(ONE.CU[k]), so_viec: DONG_BO.filter(function (j) { return j.nguon === k; }).length }; });
  return { ok: true, moi: moi, cu: cu, api: ScriptApp.getService().getUrl(), app: 'https://dovantoanai-ui.github.io/nemthanh-one/', ma_nguon: 'https://github.com/dovantoanai-ui/nemthanh-one', phien_ban: ONE.PHIEN_BAN };
}
