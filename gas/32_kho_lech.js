/**
 * KHO LỆCH (anh OK code 23/12/2026, V-261223-01) — kho Hà Nội so với vận đơn, đơn vị GÓI.
 * Nguồn 1: tab LoiDoiChieu sheet van-don-sale (lịch 2h sáng ghi, mỗi ngày so ĐÚNG 1 LẦN vào 2 ngày sau).
 * Nguồn 2: One tự so bù 7 ngày gần đây cho phần kho nhập sổ trễ hơn 2 ngày → NT4.kho_lech_tinh_one (cùng khóa → tab thắng, không đếm 2 lần).
 * One chỉ ghi vào tab cũ đúng cột "Tình trạng" khi quản lý / anh đóng dòng (anh duyệt 23/12). KHÔNG đụng "Anh ghi chú".
 * Giải trình + người chịu trách nhiệm: NT7.kho_lech_one.
 */
var KL = {
  TAB: 'LoiDoiChieu', LOAI: ['Kho lệch', 'Đổi khác kho', 'Thu hồi khác kho'], DONG: ['Đã sửa', 'Không phải lỗi'],
  COT_TAB: ['Ngày', 'Loại lỗi', 'NV giao', 'Cửa hàng', 'Sản phẩm', 'Vận đơn ghi', 'Phiếu / Kho ghi', 'Chênh (phiếu/kho − vận đơn)', 'Link ảnh', 'Ghi chú máy', 'Tình trạng', 'Anh ghi chú', 'Khóa'],
  COT: ['khoa', 'trach_nhiem', 'giai_trinh', 'gt_nguoi', 'gt_luc', 'trang_thai', 'dong_nguoi', 'dong_luc', 'ghi_tab'],
  COT_TINH: ['khoa', 'ngay', 'loai', 'nv', 'sp', 'vd', 'kho', 'chenh', 'ghi_chu', 'luc'],
  NGUONG_DOI: 3,        // hàng đổi lệch từ 3 gói mới báo (anh 23/12)
  TU: 2, DEN: 8,        // so bù từ hôm kia lùi về 8 ngày; hôm qua chỉ xem đã có sổ kho chưa
  GIO: [7, 13, 19]      // giờ chạy trong ngày
};
function klVanHanh_(nv) { return bo_dau_(nv.khoi) === 'van hanh'; }
function klXem_(nv) { return nv.vai === 'chu' || nv.vai === 'ql' || (klVanHanh_(nv) && dsPB_(nv).indexOf('kho') >= 0); }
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
function klDongTab_() {
  var k = 'kl_tab|' + demBan_('VDS.' + KL.TAB), dem = demLay_(k); if (dem) return dem;
  var ds = klTab_().v.slice(1).filter(function (r) { return KL.LOAI.indexOf(r[1]) >= 0 && r[12]; }).map(function (r) {
    return { khoa: String(r[12]), ngay: String(r[12]).slice(0, 10), loai: r[1], nv: String(r[2]), sp: String(r[4]), vd: klSo_(r[5]), kho: klSo_(r[6]), chenh: klSo_(r[7]), ghi_chu: String(r[9] || ''), tt: String(r[10] || 'Mở'), tab: 1 };
  });
  demGhi_(k, ds, 300); return ds;
}
/** Mọi dòng lệch kèm giải trình. Tab nói "Mở" mà One đã đóng nhưng chưa ghi được sang tab → tính là đã đóng. */
function klTatCa_() {
  var ds = klDongTab_().slice(), co = {}, tt = {};
  ds.forEach(function (x) { co[x.khoa] = 1; });
  docBangSheet_('NT4', 'kho_lech_tinh_one').forEach(function (r) {
    if (!co[r.khoa]) ds.push({ khoa: r.khoa, ngay: ngayISO_(r.ngay), loai: r.loai, nv: r.nv, sp: r.sp, vd: klSo_(r.vd), kho: klSo_(r.kho), chenh: klSo_(r.chenh), ghi_chu: r.ghi_chu, tt: 'Mở' });
  });
  docBangSheet_('NT7', 'kho_lech_one').forEach(function (r) { tt[r.khoa] = r; });
  return ds.map(function (x) {
    var y = Object.assign({}, x), s = tt[x.khoa] || {};
    if (y.tt === 'Mở' && s.trang_thai && !s.ghi_tab) y.tt = s.trang_thai;
    y.trach_nhiem = s.trach_nhiem || x.nv; y.giai_trinh = s.giai_trinh || ''; y.gt_nguoi = s.gt_nguoi || ''; y.gt_luc = String(s.gt_luc || '').replace('T', ' ').slice(0, 16);
    y.dong_nguoi = y.tt !== 'Mở' ? s.dong_nguoi || '' : '';
    return y;
  }).sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : KL.LOAI.indexOf(a.loai) - KL.LOAI.indexOf(b.loai) || (a.nv < b.nv ? -1 : 1); });
}
function klDs_(nv, p) {
  if (!klXem_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var ds = klTatCa_(), so = {}; try { so = JSON.parse(PropertiesService.getScriptProperties().getProperty('ONE_KL_SO') || '{}'); } catch (e) {}
  var tu = ngayLui_(30);
  return { ok: true, mo: ds.filter(function (x) { return x.tt === 'Mở'; }), dong: ds.filter(function (x) { return x.tt !== 'Mở' && x.ngay >= tu; }).slice(0, 100),
    chua_so: so.ds || [], luc: String(so.luc || '').replace('T', ' ').slice(0, 16), dong_duoc: nv.vai === 'chu' || nv.vai === 'ql' };
}

/* ---------- GHI: giải trình (ai xem được cũng ghi được) · đổi người chịu trách nhiệm + đóng dòng (quản lý / chủ) ---------- */
function klGhi_(nv, p) {
  if (!klXem_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var khoa = String(p.khoa || ''), viec = p.viec, gt = String(p.gia_tri || '').trim().slice(0, 500), ten = vcTen_(nv), moi = {};
  if (['giai_trinh', 'trach_nhiem', 'dong'].indexOf(viec) < 0) return { ok: false, loi: 'Lệnh sai.' };
  if (viec !== 'giai_trinh' && nv.vai !== 'chu' && nv.vai !== 'ql') return { ok: false, loi: 'Chỉ quản lý làm được việc này.' };
  if (viec === 'giai_trinh') { if (gt.length < 5) return { ok: false, loi: 'Ghi rõ lý do lệch (ít nhất 5 chữ).' }; moi = { giai_trinh: gt, gt_nguoi: ten, gt_luc: bayGio_() }; }
  if (viec === 'trach_nhiem') { if (dsChon_().nguoi.indexOf(gt) < 0) return { ok: false, loi: 'Chọn người trong danh sách nhân viên.' }; moi = { trach_nhiem: gt }; }
  if (viec === 'dong') { if (KL.DONG.indexOf(gt) < 0) return { ok: false, loi: 'Trạng thái sai.' }; moi = { trang_thai: gt, dong_nguoi: ten, dong_luc: bayGio_(), ghi_tab: '' }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cu = klTatCa_().filter(function (x) { return x.khoa === khoa; })[0]; if (!cu) return { ok: false, loi: 'Không thấy dòng này.' };
    if (cu.tt !== 'Mở') return { ok: false, loi: 'Dòng này đã đóng: ' + cu.tt + '.' };
    if (viec === 'dong' && cu.tab) { // ghi tab trước, lỗi thì dừng: hai nơi không lệch nhau
      var t = klTab_(), i = -1; t.v.forEach(function (r, k) { if (k && String(r[12]) === khoa) i = k; });
      if (i < 0) return { ok: false, loi: 'Không thấy dòng này trên Sheet.' };
      if (String(t.v[i][10] || 'Mở') !== 'Mở') { demMoi_('VDS.' + KL.TAB); return { ok: false, loi: 'Trên Sheet dòng này đã là "' + t.v[i][10] + '".' }; }
      if (String(t.sh.getRange(i + 1, 13).getValue()) !== khoa) return { ok: false, loi: 'Sheet vừa đổi dòng, bấm lại.' };
      t.sh.getRange(i + 1, 11).setValue(gt); SpreadsheetApp.flush(); moi.ghi_tab = '1'; demMoi_('VDS.' + KL.TAB);
    }
    var sh = tabMoi_('NT7', 'kho_lech_one');
    if (sh.getLastRow() === 0) { sh.appendRow(KL.COT); }
    var v = sh.getDataRange().getValues(), h = -1; v.forEach(function (r, k) { if (k && String(r[0]) === khoa) h = k; });
    var o = { khoa: khoa }; if (h > 0) KL.COT.forEach(function (c, k) { var x = v[h][k]; o[c] = x instanceof Date ? giaTri_(x) : x; });
    Object.keys(moi).forEach(function (c) { o[c] = moi[c]; });
    sh.getRange(h > 0 ? h + 1 : sh.getLastRow() + 1, 1, 1, KL.COT.length).setNumberFormat('@').setValues([KL.COT.map(function (c) { return o[c] == null ? '' : String(o[c]); })]);
    nhatKy_(nv.id, 'kho_lech_' + viec, 'NT7.kho_lech_one', khoa, null, moi);
  } finally { lock.releaseLock(); }
  return { ok: true };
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
  return 'đọc ' + Object.keys(xong).length + '/' + ngays.length + ' ngày · báo ' + klBao_() + ' tin';
}
/** Mỗi ngày có dòng lệch mới → 1 tin cho quản lý vận hành + kho Hà Nội. Lượt đầu tiên gộp hết dòng tồn vào 1 tin. */
function klBao_() {
  var nguoi = klNguoiBao_(); if (!nguoi.length) return 0;
  var da = {}, cu = docBangSheet_('NT7', 'kho_lech_bao_one'); cu.forEach(function (r) { da[r.khoa] = 1; });
  var theo = {}; klTatCa_().forEach(function (x) { if (x.tt === 'Mở' && !da[x.khoa]) (theo[x.ngay] = theo[x.ngay] || []).push(x); });
  var ngays = Object.keys(theo).sort(), ids = nguoi.map(function (x) { return x.id; }), ten = nguoi.map(vcTen_).join(', '), n = 0; if (!ngays.length) return 0;
  var daGop = !cu.length && docBangSheet_('NT7', 'thong_bao_one').filter(function (r) { return r.lien === 'kho_lech'; })[0]; // tin gộp đã gửi mà sổ trống → chỉ ghi sổ, không gửi lại
  var gui = function (td, nd, lien, ds) {
    // ghi sổ "đã báo" TRƯỚC, gửi sau: Sheet nghẽn thì lượt này không gửi, không bao giờ gửi lặp (lỗi gặp 06:52 ngày 23/12)
    var sh = tabMoi_('NT7', 'kho_lech_bao_one'), l = bayGio_();
    if (sh.getLastRow() === 0) sh.appendRow(['khoa', 'luc', 'ma_tb']);
    var h = sh.getRange(sh.getLastRow() + 1, 1, ds.length, 3); h.setNumberFormat('@').setValues(ds.map(function (x) { return [x.khoa, l, '']; })); SpreadsheetApp.flush();
    var ma; try { ma = daGop ? daGop.ma : tbThem_('NemThanh One', td, nd, 'nv', ids, ten, lien); } catch (e) { h.clearContent(); throw e; }
    try { h.setValues(ds.map(function (x) { return [x.khoa, l, ma]; })); } catch (e) {} if (!daGop) n++;
  };
  if (!cu.length) {
    var het = ngays.reduce(function (a, d) { return a.concat(theo[d]); }, []);
    gui('📦 Kho Hà Nội còn ' + het.length + ' dòng lệch của ' + ngays.length + ' ngày', ngays.map(function (d) { return nhanNgay_(d) + ': ' + theo[d].length + ' dòng'; }).join('\n') + '\n→ Mở mục Kho lệch để giải trình.', 'kho_lech', het);
  } else ngays.forEach(function (d) {
    var ds = theo[d];
    gui('📦 Kho Hà Nội lệch ngày ' + nhanNgay_(d) + ': ' + ds.length + ' dòng', ds.slice(0, 12).map(function (x) { return '• ' + x.nv + ' · ' + x.sp + ' · ' + x.loai + ': kho ' + x.kho + ', vận đơn ' + x.vd + ' (' + (x.chenh > 0 ? '+' : '') + x.chenh + ')'; }).join('\n') + (ds.length > 12 ? '\n… và ' + (ds.length - 12) + ' dòng nữa' : ''), 'kho_lech:' + d, ds);
  });
  return n;
}
/** Gọi từ lượt đồng bộ 10 phút: tới giờ thì hẹn 1 lượt chạy riêng (không chiếm giờ của đồng bộ). */
function klHen_() {
  var gio = Number(Utilities.formatDate(new Date(), ONE_TZ_(), 'H')), moc = KL.GIO.filter(function (g) { return g <= gio; }).pop(); if (moc == null) return;
  var p = PropertiesService.getScriptProperties(), k = homNay_() + '|' + moc; if (p.getProperty('ONE_KL_LUOT') === k) return;
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'klChayHen'; })) ScriptApp.newTrigger('klChayHen').timeBased().after(60 * 1000).create();
  p.setProperty('ONE_KL_LUOT', k);
}
function klChayHen() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'klChayHen') ScriptApp.deleteTrigger(t); });
  var bd = Date.now(), kq; try { kq = klQuet_(); } catch (e) { kq = 'lỗi: ' + String(e && e.message || e); }
  tabMoi_('NT8', 'log_dong_bo').appendRow([bayGio_(), 'kho_lech', 'van-don-sale', 'NT4.kho_lech_tinh_one', '', Math.round((Date.now() - bd) / 1000), /^lỗi|^không/.test(kq) ? kq : '', kq]);
}
