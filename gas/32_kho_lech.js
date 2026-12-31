/**
 * KHO LỆCH (anh OK code 23/12/2026, V-261223-01) — kho Hà Nội so với vận đơn, đơn vị GÓI.
 * Nguồn 1: tab LoiDoiChieu sheet van-don-sale (lịch 2h sáng ghi, mỗi ngày so ĐÚNG 1 LẦN vào 2 ngày sau).
 * Nguồn 2: One tự so bù 7 ngày gần đây cho phần kho nhập sổ trễ hơn 2 ngày → NT4.kho_lech_tinh_one (cùng khóa → tab thắng, không đếm 2 lần).
 * File này chỉ TÍNH và ĐỌC dòng lệch. Giải trình, đóng dòng (chỉ Giám đốc, anh chốt 25/12), thông báo: 43_giai_trinh.js.
 */
var KL = {
  TAB: 'LoiDoiChieu', LOAI: ['Kho lệch', 'Đổi khác kho', 'Thu hồi khác kho'], DONG: ['Đã sửa', 'Không phải lỗi'],
  COT_TAB: ['Ngày', 'Loại lỗi', 'NV giao', 'Cửa hàng', 'Sản phẩm', 'Vận đơn ghi', 'Phiếu / Kho ghi', 'Chênh (phiếu/kho − vận đơn)', 'Link ảnh', 'Ghi chú máy', 'Tình trạng', 'Anh ghi chú', 'Khóa'],
  COT_TINH: ['khoa', 'ngay', 'loai', 'nv', 'sp', 'vd', 'kho', 'chenh', 'ghi_chu', 'luc'],
  NGUONG_DOI: 3,        // hàng đổi lệch từ 3 gói mới báo (anh 23/12)
  TU: 2, DEN: 8,        // so bù từ hôm kia lùi về 8 ngày; hôm qua chỉ xem đã có sổ kho chưa
  GIO: [7, 13, 19]      // giờ chạy trong ngày
};
function klVanHanh_(nv) { return bo_dau_(nv.khoi) === 'van hanh'; }
/** Giám đốc, quản lý khối Vận hành, kho Hà Nội (anh OK 25/12/2026). */
function klXem_(nv) { return nv.vai === 'chu' || (klVanHanh_(nv) && (nv.vai === 'ql' || dsPB_(nv).indexOf('kho') >= 0)); }
/** Nhận thông báo: quản lý khối Vận hành + nhân viên kho khối Vận hành (kho Hà Nội). Kho Thanh Hóa thuộc khối Sản xuất. */
function klNguoiBao_() {
  return docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc' && klVanHanh_(x) && (x.vai === 'ql' || dsPB_(x).indexOf('kho') >= 0); });
}

/* ---------- ĐỌC ---------- */
function klTab_() {
  var sh = SpreadsheetApp.openById(ONE.CU.VDS).getSheetByName(KL.TAB); if (!sh) throw new Error('Không thấy tab ' + KL.TAB);
  var v = sh.getDataRange().getValues();
  if (KL.COT_TAB.some(function (t, i) { return String(v[0][i]).trim() !== t; })) throw new Error('Tab ' + KL.TAB + ' đổi tiêu đề cột');
  return { sh: sh, v: v };
}
function klSo_(x) { return x === '' || x == null ? 0 : Number(String(x).replace(',', '.')) || 0; }
/** Dòng kho lệch + ảnh không phải phiếu trên tab LoiDoiChieu. */
function klDongTab_() {
  var k = 'kl_tab|' + demBan_('VDS.' + KL.TAB), dem = demLay_(k); if (dem) return dem;
  var ds = klTab_().v.slice(1).filter(function (r) { return (KL.LOAI.indexOf(r[1]) >= 0 || r[1] === GTR.ANH) && r[12]; }).map(function (r) {
    return { khoa: String(r[12]), ngay: String(r[12]).slice(0, 10), loai: r[1], nv: String(r[2]), sp: String(r[4]), vd: klSo_(r[5]), kho: klSo_(r[6]), chenh: klSo_(r[7]), ghi_chu: String(r[9] || ''), tt: String(r[10] || 'Mở'), tab: 1, ch: String(r[3] || ''), phieu: String(r[6]), anh: String(r[8] || '') };
  });
  demGhi_(k, ds, 300); return ds;
}
/** Mọi dòng lệch kèm giải trình. Tab nói "Mở" mà One đã đóng nhưng chưa ghi được sang tab → tính là đã đóng. */
function klTatCa_(so) { // so: gtrSo_() đã đọc sẵn
  var ds = klDongTab_().filter(function (x) { return x.loai !== GTR.ANH; }), co = {}, tt = so || gtrSo_();
  ds.forEach(function (x) { co[x.khoa] = 1; });
  docBangSheet_('NT4', 'kho_lech_tinh_one').forEach(function (r) {
    if (!co[r.khoa]) ds.push({ khoa: r.khoa, ngay: ngayISO_(r.ngay), loai: r.loai, nv: r.nv, sp: r.sp, vd: klSo_(r.vd), kho: klSo_(r.kho), chenh: klSo_(r.chenh), ghi_chu: r.ghi_chu, tt: 'Mở' });
  });
  return ds.map(function (x) {
    var y = Object.assign({}, x), s = tt[x.khoa] || {};
    if (y.tt === 'Mở' && s.ket_qua) y.tt = s.ket_qua;
    y.trach_nhiem = s.trach_nhiem || x.nv; y.giai_trinh = [s.ly_do, s.giai_trinh].filter(String).join(': '); y.gt_nguoi = s.gt_nguoi || ''; y.gt_luc = String(s.gt_luc || '').replace('T', ' ').slice(0, 16);
    y.dong_nguoi = y.tt !== 'Mở' ? s.dong_nguoi || '' : '';
    return y;
  }).sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : KL.LOAI.indexOf(a.loai) - KL.LOAI.indexOf(b.loai) || (a.nv < b.nv ? -1 : 1); });
}
/* ---------- SO BÙ + THÔNG BÁO ---------- */
/** Kho và vận đơn ghi 2 tên cho cùng 1 người trong một khoảng ngày (V-261223-09): khai ở tab NT4.ten_kho_khac, KHÔNG ghi tên vào code. */
var _klTen = null;
function klTenKhac_() {
  if (!_klTen) _klTen = docBangSheet_('NT4', 'ten_kho_khac').map(function (r) { return { cu: bo_dau_(r.ten_kho), moi: String(r.ten_van_don || '').trim(), tu: ngayISO_(r.tu_ngay), den: ngayISO_(r.den_ngay), luc: String(r.luc || '') }; }).filter(function (r) { return r.cu && r.moi && r.tu && r.den; });
  return _klTen;
}
/** So 1 ngày từ 2 kết quả của web app van-don-sale. Giống xuat_loi.py / chuan_bi.py: KHÔNG trừ thu hồi vào "Kho lệch". */
function klSoNgay_(ngay, ton, kho, nguongDoi) { // nguongDoi: màn Chốt ngày so từng gói; trống = KL.NGUONG_DOI
  var K = function (a, b) { return bo_dau_(a) + '|' + bo_dau_(b); }, tron = function (n) { return Math.round(n * 100) / 100; };
  var doi = klTenKhac_().filter(function (x) { return ngay >= x.tu && ngay <= x.den; }), ten = function (n) { var b = bo_dau_(n); for (var i = 0; i < doi.length; i++) if (doi[i].cu === b) return doi[i].moi; return n; };
  var theo = {}, cpt = {}, rows = [];
  ton.forEach(function (r) {
    var o = { nv: ten(r.nguoiGiao), sp: r.sanPham, cpt: Number(r.caiPerTui) || 1, coSo: !!(r.khoDiCai || r.khoVeCai), kho: r.khoDaGiao || 0, hd: (r.hdGiao || 0) + (r.hdTang || 0), doi: r.hdDoi || 0, thu: r.hdThu || 0, veCu: 0, khoThu: 0 };
    var c = theo[K(o.nv, o.sp)]; cpt[bo_dau_(o.sp)] = o.cpt;
    if (c) { ['kho', 'hd', 'doi', 'thu'].forEach(function (t) { c[t] += o[t]; }); c.coSo = c.coSo || o.coSo; } else { theo[K(o.nv, o.sp)] = o; rows.push(o); }
  });
  kho.forEach(function (x) { // [inv, ngay, loai, nv, sp, tình trạng, Moi/Cu, sl (cái), ...]
    var tt = bo_dau_(x[5]), thu = tt === 'thu hoi', cu = tt === 'mang ve' && bo_dau_(x[6]) === 'cu';
    if (x[2] !== 'HangGiao' || !(thu || cu)) return;
    var nv = ten(x[3]), k = K(nv, x[4]), o = theo[k];
    if (!o) { o = theo[k] = { nv: nv, sp: x[4], cpt: cpt[bo_dau_(x[4])] || (bo_dau_(x[4]) === 'nem chua' ? 10 : 1), coSo: false, kho: 0, hd: 0, doi: 0, thu: 0, veCu: 0, khoThu: 0 }; rows.push(o); }
    o[thu ? 'khoThu' : 'veCu'] += (Number(x[7]) || 0) / o.cpt;
  });
  var co = {}, coDon = {}, ds = [];
  rows.forEach(function (r) { var n = bo_dau_(r.nv); if (r.coSo) co[n] = 1; if (r.hd || r.doi || r.thu) coDon[n] = r.nv; });
  var them = function (loai, ma, r, vd, k, gc) { ds.push({ khoa: ngay + '|' + ma + '|' + r.nv + '|' + r.sp, ngay: ngay, loai: loai, nv: r.nv, sp: r.sp, vd: tron(vd), kho: tron(k), chenh: tron(k - vd), ghi_chu: gc, cpt: r.cpt }); };
  rows.forEach(function (r) {
    var n = bo_dau_(r.nv);
    if (co[n] && Math.abs(r.kho - r.hd) > 0.005) them('Kho lệch', 'KHO', r, r.hd, r.kho, coDon[n] ? '' : 'người này không có vận đơn trong ngày');
    if (co[n] && Math.abs(tron(r.veCu - r.doi)) >= (nguongDoi || KL.NGUONG_DOI)) them('Đổi khác kho', 'DOIKHO', r, r.doi, r.veCu, r.veCu > r.doi ? 'hàng cũ về kho nhiều hơn số Đổi: đơn Đổi chưa nhập, hoặc kho ghi hàng mới thành hàng cũ' : 'vận đơn ghi Đổi nhiều hơn hàng cũ về kho: hàng cũ chưa về, hoặc kho ghi hàng cũ thành hàng mới');
    if ((co[n] || r.khoThu) && Math.abs(tron(r.khoThu - r.thu)) > 0.005) them('Thu hồi khác kho', 'THUKHO', r, r.thu, r.khoThu, r.khoThu > r.thu ? 'kho nhận thu hồi nhiều hơn vận đơn: có thể chưa trừ tiền cho cửa hàng' : 'vận đơn có thu hồi, kho chưa ghi nhận hàng về');
  });
  return { ds: ds, thieu: Object.keys(coDon).filter(function (n) { return !co[n]; }).map(function (n) { return coDon[n]; }).sort(), co_so: Object.keys(co).length > 0 };
}
function klQuet_() {
  var ngays = [], xong = {}, moi = [], chua = [], luu = {}, luc = bayGio_();
  for (var i = 1; i <= KL.DEN; i++) ngays.push(ngayLui_(i));
  for (var j = 0; j < ngays.length; j += 2) { // 2 ngày một lượt, tránh dồn máy chủ app cũ đang phục vụ NV
    var nhom = ngays.slice(j, j + 2), req = [];
    nhom.forEach(function (d) { ['doi_soat_kho', 'kho_data'].forEach(function (l) { req.push({ url: ONE.VDS_WEB + '?loai=' + l + '&ngay=' + d, muteHttpExceptions: true }); }); });
    var kq; try { kq = UrlFetchApp.fetchAll(req).map(function (r) { try { return JSON.parse(r.getContentText()); } catch (e) { return {}; } }); } catch (e) { continue; }
    nhom.forEach(function (d, k) {
      var a = kq[k * 2], b = kq[k * 2 + 1]; if (!a.ok || !b.ok) return; // ngày đọc lỗi: giữ kết quả lượt trước
      var s = klSoNgay_(d, a.tonKho || [], b.rows || []); xong[d] = 1; luu[d] = cnKhoNho_(d, a.tonKho || [], b.rows || []);
      if (s.thieu.length) chua.push({ ngay: d, ca_ngay: !s.co_so, nv: s.thieu });
      if (d <= ngayLui_(KL.TU)) s.ds.forEach(function (x) { x.luc = luc; moi.push(x); }); // hôm qua kho còn đang nhập → chưa báo lệch
    });
  }
  if (!Object.keys(xong).length) return 'không đọc được ngày nào';
  try { cnLuu_(luu); } catch (e) {} // bảng Chốt ngày cả tháng (V-261223-08)
  var giu = docBangSheet_('NT4', 'kho_lech_tinh_one').filter(function (r) { return !xong[ngayISO_(r.ngay)]; });
  ghiObj_('NT4', 'kho_lech_tinh_one', KL.COT_TINH, giu.concat(moi));
  PropertiesService.getScriptProperties().setProperty('ONE_KL_SO', JSON.stringify({ luc: luc, ds: chua }));
  demMoi_('VDS.' + KL.TAB);
  return 'đọc ' + Object.keys(xong).length + '/' + ngays.length + ' ngày';
}
/** Gọi từ lượt đồng bộ 10 phút: tới giờ thì hẹn 1 lượt chạy riêng (không chiếm giờ của đồng bộ). */
function klHen_() {
  var gio = Number(Utilities.formatDate(new Date(), ONE_TZ_(), 'H')), moc = KL.GIO.filter(function (g) { return g <= gio; }).pop(); if (moc == null) return;
  var p = PropertiesService.getScriptProperties(), k = homNay_() + '|' + moc + (GTR.MO ? '|khop' : '|thu'); // đổi GTR.MO thì chạy lại 1 lượt ngay
  if (p.getProperty('ONE_KL_LUOT') === k) return;
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'klChayHen'; })) ScriptApp.newTrigger('klChayHen').timeBased().after(60 * 1000).create();
  p.setProperty('ONE_KL_LUOT', k);
}
function klChayHen() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'klChayHen') ScriptApp.deleteTrigger(t); });
  var bd = Date.now(), kq; try { kq = klQuet_(); } catch (e) { kq = 'lỗi: ' + String(e && e.message || e); }
  tabMoi_('NT8', 'log_dong_bo').appendRow([bayGio_(), 'kho_lech', 'van-don-sale', 'NT4.kho_lech_tinh_one', '', Math.round((Date.now() - bd) / 1000), /^lỗi|^không/.test(kq) ? kq : '', kq]);
  gtrQuet_();
}
