/**
 * CRM khách lẻ trên One — đọc bảng chép từ sổ CRM cũ (NT2.crm_*) + phiếu nhập trên One (khach_one, don_le_one, cham_soc_one).
 * Sổ CRM cũ chỉ ĐỌC. Số lần mua / tổng chi / hạng lấy nguyên từ CRM (đã gồm số khách cũ nạp 1 lần), không tự tính lại.
 */
var CRM_PB = ['cskh', 'dieu-hanh'];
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

/* ---------- Tổng quan CSKH ---------- */
function tqCskh_() {
  var ds = crmDanhBa_(), nay = homNay_(), moc30 = ngayLui_(30), thang = dauThang_();
  var hang = { kim_cuong: 0, bach_kim: 0, vang: 0 };
  ds.forEach(function (x) { if (hang[x.hang] != null) hang[x.hang]++; });
  var donThang = docBang_('NT2', 'crm_don').filter(function (r) { var d = ngayISO_(r.ngay); return d && d >= thang && !/huy/.test(bo_dau_(r.trang_thai)); });
  var donOne = {}; docBang_('NT2', 'don_le_one').filter(function (r) { return r.ngay >= thang && conHieuLuc_(r); }).forEach(function (r) { donOne[r.ma] = Number(r.tong_tien) || 0; });
  var tienThang = donThang.reduce(function (a, r) { return a + (Number(r.tong_tien) || 0); }, 0) + Object.keys(donOne).reduce(function (a, m) { return a + donOne[m]; }, 0);
  var v = crmViec_({ vai: 'chu' });
  var bay = bayNgay_(), dem = {}; bay.forEach(function (d) { dem[d] = 0; });
  docBang_('NT2', 'crm_don').forEach(function (r) { var d = ngayISO_(r.ngay); if (dem[d] != null) dem[d]++; });
  var gom7 = {}; docBang_('NT2', 'don_le_one').filter(conHieuLuc_).forEach(function (r) { if (dem[r.ngay] != null && !gom7[r.ma]) { gom7[r.ma] = 1; dem[r.ngay]++; } });
  return {
    the: [{ n: 'Khách trong danh bạ', v: ds.length }, { n: 'Khách mua trong 30 ngày', v: ds.filter(function (x) { return x.lan_mua_cuoi >= moc30; }).length },
      { n: 'Kim cương / Bạch kim / Vàng', v: hang.kim_cuong + ' / ' + hang.bach_kim + ' / ' + hang.vang },
      { n: 'Đơn khách lẻ tháng này', v: donThang.length + Object.keys(donOne).length }, { n: 'Tiền đơn tháng này', v: tienThang, k: 'tien' },
      { n: 'Việc chăm sóc đang mở', v: v.so_viec, k: v.so_viec ? 'warn' : 'ok' }, { n: 'Hàng chờ Messenger', v: v.mess.length, k: v.mess.length ? 'warn' : 'ok' }],
    bieu: { t: 'Số đơn khách lẻ 7 ngày', nhan: bay.map(nhanNgay_), cot: bay.map(function (d) { return dem[d]; }) },
    bang: [{ t: 'Việc chăm sóc đang mở (mới nhất)', cot: ['Ngày', 'Khách', 'SĐT', 'Việc', 'Lý do'], dong: v.viec.slice(0, 15).map(function (x) { return [x.ngay, x.ten, x.sdt, x.loai, x.ly_do]; }) }],
    gc: 'Khách, đơn, hạng, việc chăm sóc chép từ CRM khách lẻ mỗi 15 phút; đơn / khách / chăm sóc nhập trên One cộng thêm. Ghi chăm sóc trên One không đổi trạng thái việc trong CRM cũ.'
  };
}
