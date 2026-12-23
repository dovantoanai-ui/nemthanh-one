/**
 * ĐƠN LẺ HÀ NỘI (anh OK code 23/12/2026, V-261223-13): nhập đơn bán lẻ kho Hà Nội trên One → THÊM dòng loại DonLe vào tab KhoHaNoi như app kho cũ.
 * Bản đầy đủ (người nhập, người chịu nợ, người thu, giảm giá, lý do thiếu SĐT) ở NT4.don_le_hn_one; sổ cũ không có cột cho các ý này nên ghi vào Ghi chú.
 * Người nhập = tài khoản đăng nhập. Công nợ ghi cho nhân viên được chọn, không tự lấy người nhập. Số lượng và giá ghi như sổ cũ: loại 10 cái / gói tính theo cái, loại khác theo gói.
 * Không xóa dòng: hủy đơn = số lượng, tiền về 0 + ghi chú. Chỉ đụng dòng do One thêm (mã bắt đầu ONE-).
 */
var DL = { TAB: 'don_le_hn_one', COT: ['ma', 'msk', 'tao_luc', 'nv_id', 'nguoi_tao', 'ngay', 'loai_mua', 'nhan_vien', 'ten_khach', 'sdt', 'ly_do_sdt', 'dia_chi', 'chi_tiet', 'tien_hang', 'giam', 'ly_do_giam', 'ship', 'ship_ai', 'tong', 'thanh_toan', 'no_ai', 'thu_ai', 'thu_luc', 'thu_boi', 'trang_thai', 'huy_boi', 'huy_luc'],
  LUI: 31, KIEU: { tm: 'Tiền mặt', ck: 'Chuyển khoản' },
  CU: ['inv_id', 'row_id', 'ngay', 'loai', 'nhan_vien_nguoi_giao', 'san_pham', 'tinh_trang', 'so_luong', 'ghi_chu', 'don_gia', 'thanh_tien', 'tong_don', 'ship', 'ship_owner', 'thanh_toan', 'ten_khach', 'sdt', 'dia_chi', 'sync_time'] };
/** 'het' = thấy mọi đơn (anh, quản lý, kế toán) · 'minh' = đơn mình nhập / mình nợ / mình thu / khách của mình · '' = không dùng. */
function dlQuyen_(nv) {
  if (nv.vai === 'chu') return 'het';
  if (khoCua_(nv) === 'TH' || bo_dau_(nv.khoi) === 'san xuat') return '';
  if (nv.vai === 'ql' || coQuyenPB_(nv, 'ke-toan')) return 'het';
  return ['kho', 'kinh-doanh', 'giao-van'].some(function (b) { return coQuyenPB_(nv, b); }) ? 'minh' : '';
}
function dlCuaToi_(nv, r) { return r.nv_id === nv.id || [r.no_ai, r.thu_ai, r.nhan_vien].some(function (t) { return t && bo_dau_(t) === bo_dau_(vcTen_(nv)); }); }
function dlQuyenTren_(nv, r) { // được bấm gì trên đơn này
  var q = dlQuyen_(nv); if (!q || r.trang_thai !== 'ok') return { thu: false, huy: false };
  return { thu: !r.thu_ai && (q === 'het' || dlCuaToi_(nv, r)), huy: q === 'het' || (r.nv_id === nv.id && String(r.tao_luc).slice(0, 10) === homNay_()) };
}
function dlGon_(nv, r) {
  var q = dlQuyenTren_(nv, r);
  return { ma: r.ma, ngay: ngayISO_(r.ngay), nhap: r.nguoi_tao, loai: r.loai_mua, nv: r.nhan_vien, khach: r.ten_khach, sdt: r.sdt, ly_sdt: r.ly_do_sdt, dc: r.dia_chi, ct: JSON.parse(r.chi_tiet || '[]'), hang: soTien_(r.tien_hang), giam: soTien_(r.giam), ly_giam: r.ly_do_giam, ship: soTien_(r.ship), ship_ai: r.ship_ai, tong: soTien_(r.tong), tt: r.thanh_toan, no: r.no_ai, thu: r.thu_ai, thu_boi: r.thu_boi, huy: r.trang_thai === 'huy' ? r.huy_boi : '', loi: r.trang_thai === 'dang_ghi', duoc_thu: q.thu, duoc_huy: q.huy };
}
/** p.thang (yyyy-MM): đơn trong tháng + mọi đơn còn nợ của tháng trước đó. */
function dlDs_(nv, p) {
  var q = dlQuyen_(nv); if (!q) return { ok: false, loi: 'Không có quyền.' };
  var th = /^\d{4}-\d{2}$/.test(p.thang || '') ? p.thang : homNay_().slice(0, 7);
  var ds = docBangSheet_('NT4', DL.TAB).filter(function (r) { var t = String(ngayISO_(r.ngay)).slice(0, 7); return (t === th || (t < th && r.trang_thai === 'ok' && !r.thu_ai)) && (q === 'het' || dlCuaToi_(nv, r)); });
  ds.sort(function (a, b) { var x = ngayISO_(a.ngay) + a.tao_luc, y = ngayISO_(b.ngay) + b.tao_luc; return x < y ? 1 : x > y ? -1 : 0; });
  return { ok: true, thang: th, het: q === 'het', cpt: JSON.parse(PropertiesService.getScriptProperties().getProperty('ONE_DL_CPT') || '{}'), ds: ds.map(function (r) { return dlGon_(nv, r); }) };
}
/** Số cái / gói của từng sản phẩm: lấy từ kết quả đối soát của hệ cũ, không ghi cứng ở đây. Chỉ để hiện "= 10 gói".
 *  Bỏ loại 2 cái / gói (nem nướng): đơn lẻ cũ ghi giá 25.000–35.000, tức bán theo gói. */
function dlCpt_(ton) {
  var P = PropertiesService.getScriptProperties(), cu = P.getProperty('ONE_DL_CPT') || '{}', m = JSON.parse(cu); Object.keys(m).forEach(function (k) { if (m[k] <= 2) delete m[k]; });
  (ton || []).forEach(function (r) { if (r.sanPham && Number(r.caiPerTui) > 2) m[bo_dau_(r.sanPham)] = Number(r.caiPerTui); });
  var s = JSON.stringify(m); if (s !== cu && s.length < 8000) P.setProperty('ONE_DL_CPT', s);
}

/* ---------- Kiểm dữ liệu + tính tiền (máy chủ tự tính, không tin số gửi lên) ---------- */
function dlSo_(x, ten, tran, le) { var n = typeof x === 'number' ? x : Number(String(x == null ? '' : x).trim() || NaN); if (!(n >= 0 && n <= tran)) throw slLoi_(ten + ' chưa đúng.'); return le ? Math.round(n * 100) / 100 : Math.round(n); }
function dlChu_(x, dai) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, dai); }
function dlNguoi_(x, loi) { var t = dlChu_(x, 60); if (!t || !dsChon_().nguoi_ct.some(function (n) { return n.g === t; })) throw slLoi_(loi); return t; }
function dlKiem_(d) {
  var o = {}, ngay = String(d.ngay || ''); if (ngayISO_(ngay) !== ngay || isNaN(new Date(ngay + 'T00:00:00Z')) || new Date(ngay + 'T00:00:00Z').toISOString().slice(0, 10) !== ngay) throw slLoi_('Chọn ngày.');
  if (ngay > homNay_()) throw slLoi_('Ngày chưa tới.'); if (ngay < ngayLui_(DL.LUI)) throw slLoi_('Chỉ nhập được đơn trong ' + DL.LUI + ' ngày gần đây.');
  o.ngay = ngay; o.loai_mua = d.loai_mua === 'nv' ? 'nv' : 'khach';
  o.nhan_vien = dlNguoi_(d.nhan_vien, o.loai_mua === 'nv' ? 'Chọn nhân viên mua.' : 'Chọn khách của nhân viên nào.');
  o.ten_khach = o.loai_mua === 'nv' ? o.nhan_vien : dlChu_(d.ten_khach, 80); if (!o.ten_khach) throw slLoi_('Nhập tên khách.');
  o.sdt = ''; o.ly_do_sdt = '';
  if (o.loai_mua === 'khach') {
    var s = String(d.sdt || '').replace(/[\s.\-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');
    if (s) { if (!/^0\d{9}$/.test(s)) throw slLoi_('SĐT phải đủ 10 số.'); o.sdt = s; }
    else { o.ly_do_sdt = dlChu_(d.ly_do_sdt, 200); if (o.ly_do_sdt.length < 5) throw slLoi_('Nhập SĐT, hoặc ghi lý do không có SĐT (ít nhất 5 chữ).'); }
  }
  o.dia_chi = dlChu_(d.dia_chi, 200);
  var sp = dsChon_().san_pham, ct = Array.isArray(d.chi_tiet) ? d.chi_tiet : []; if (!ct.length || ct.length > 20) throw slLoi_('Đơn cần từ 1 tới 20 sản phẩm.');
  var hang = 0; ct = ct.map(function (x) {
    var ten = String(x && x.sp || ''); if (sp.indexOf(ten) < 0) throw slLoi_('Chọn sản phẩm trong danh sách.');
    var sl = dlSo_(x.sl, 'Số lượng ' + ten, 100000, true), gia = dlSo_(x.gia, 'Giá ' + ten, 50000000); if (!sl) throw slLoi_('Nhập số lượng ' + ten + '.');
    var t = Math.round(sl * gia); hang += t; return { sp: ten, sl: sl, gia: gia, tien: t };
  });
  o.chi_tiet = ct; o.tien_hang = hang;
  var g = dlSo_(d.giam || 0, 'Giảm giá', d.giam_kieu === 'pt' ? 100 : hang, d.giam_kieu === 'pt'); o.giam = d.giam_kieu === 'pt' ? Math.round(hang * g / 100) : g;
  o.ly_do_giam = o.giam ? dlChu_(d.ly_do_giam, 120) : ''; if (o.giam && !o.ly_do_giam) throw slLoi_('Ghi tên ưu đãi hoặc lý do giảm.');
  o.ship = dlSo_(d.ship || 0, 'Phí ship', 10000000); o.ship_ai = d.ship_ai === 'minh' ? 'minh' : 'khach';
  o.tong = hang - o.giam + (o.ship_ai === 'minh' ? -o.ship : o.ship); // như sổ cũ: khách trả ship thì cộng, mình trả thì trừ
  if (o.tong < 0) throw slLoi_('Tổng đơn đang âm, xem lại giảm giá và ship.');
  if (DL.KIEU[d.thanh_toan]) { o.thanh_toan = DL.KIEU[d.thanh_toan]; o.thu_ai = dlNguoi_(d.thu_ai, 'Chọn người thu tiền.'); o.no_ai = ''; }
  else if (d.thanh_toan === 'no') { o.thanh_toan = 'Công nợ'; o.no_ai = dlNguoi_(d.no_ai, 'Chọn công nợ ghi cho ai.'); o.thu_ai = ''; }
  else throw slLoi_('Chọn thanh toán.');
  return o;
}

/* ---------- Sổ kho cũ (tab KhoHaNoi) ---------- */
function dlGhiChu_(r) {
  return ['One: ' + r.nguoi_tao + ' nhập', r.loai_mua === 'nv' ? 'nhân viên mua' : 'khách của ' + r.nhan_vien, soTien_(r.giam) ? 'giảm ' + slSo_(soTien_(r.giam)) + ' (' + r.ly_do_giam + ')' : '', r.ly_do_sdt ? 'không có SĐT: ' + r.ly_do_sdt : '',
    r.no_ai ? 'công nợ ghi ' + r.no_ai : '', r.thu_ai ? r.thu_ai + ' thu ' + String(r.thanh_toan).toLowerCase() : '', r.trang_thai === 'huy' ? 'ĐÃ HỦY bởi ' + r.huy_boi : ''].filter(String).join('; ');
}
function dlAnToan_(x) { return /^[=+\-@']/.test(x) ? "'" + x : x; } // chữ người gõ không thành công thức trên Sheet
function dlSoKho_() { var K = slKho_(''); DL.CU.forEach(function (c) { if (!K.cot[c]) throw slLoi_('Sổ kho đổi cột, không thấy "' + c + '". Chưa ghi gì.'); }); return K; }
function dlDongCu_(K, ma) {
  var cuoi = K.sh.getLastRow(); if (cuoi < 2) return [];
  return K.sh.getRange(2, K.cot.inv_id, cuoi - 1, 1).createTextFinder(ma).matchEntireCell(true).findAll().map(function (r) { return { h: r.getRow(), id: String(K.sh.getRange(r.getRow(), K.cot.row_id).getValue()) }; });
}
/** Thêm những dòng còn thiếu của đơn (gọi lại không ghi đôi), đọc lại thấy đủ mới coi là xong. appendRow để không đè dòng app kho cũ đang ghi. */
function dlThemKho_(r) {
  var K = dlSoKho_(), co = {}, ct = JSON.parse(r.chi_tiet), luc = Utilities.formatDate(new Date(), ONE_TZ_(), 'HH:mm:ss dd/MM/yyyy');
  dlDongCu_(K, r.ma).forEach(function (x) { co[x.id] = 1; });
  ct.forEach(function (x, i) {
    if (co[r.ma + '_' + i]) return;
    var v = { inv_id: r.ma, row_id: r.ma + '_' + i, ngay: ngayISO_(r.ngay), loai: 'DonLe', nhan_vien_nguoi_giao: r.nhan_vien, san_pham: x.sp, tinh_trang: 'Ban', so_luong: x.sl, don_gia: x.gia, thanh_tien: x.tien, sync_time: "'" + luc };
    if (!i) { v.ghi_chu = dlAnToan_(dlGhiChu_(r)); v.tong_don = soTien_(r.tong); v.ship = soTien_(r.ship); v.ship_owner = r.ship_ai; v.thanh_toan = r.thu_ai ? SL.THU.da : SL.THU.chua; v.ten_khach = dlAnToan_(r.ten_khach); v.sdt = r.sdt ? "'" + r.sdt : ''; v.dia_chi = dlAnToan_(r.dia_chi); }
    K.sh.appendRow(K.ten.map(function (c) { return v[c] == null ? '' : v[c]; }));
  });
  SpreadsheetApp.flush(); if (dlDongCu_(K, r.ma).length !== ct.length) throw slLoi_('Sổ kho chưa nhận đủ dòng.');
}
/** Sửa ô trên chính các dòng One đã thêm. sua(chỉ số dòng trong đơn) → { cột: giá trị } */
function dlSuaKho_(r, sua) {
  var K = dlSoKho_(), n = JSON.parse(r.chi_tiet).length, ds = dlDongCu_(K, r.ma); if (String(r.ma).indexOf('ONE-') || ds.length !== n) throw slLoi_('Sổ kho không còn đủ dòng của đơn này. Báo quản lý kiểm tra Sheet.');
  ds.forEach(function (d) { var v = sua(Number(d.id.split('_').pop())); if (String(K.sh.getRange(d.h, K.cot.inv_id).getValue()) !== r.ma) throw slLoi_('Sheet vừa đổi dòng, bấm lại.'); Object.keys(v).forEach(function (c) { K.sh.getRange(d.h, K.cot[c]).setValue(v[c]); }); });
  SpreadsheetApp.flush();
}

/* ---------- Bảng One ---------- */
function dlTab_() { var sh = tabMoi_('NT4', DL.TAB); if (sh.getLastRow() === 0) { sh.getRange(1, 1, sh.getMaxRows(), DL.COT.length).setNumberFormat('@'); sh.appendRow(DL.COT); } return sh; }
function dlLuu_(sh, h, r) { if (h > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200); sh.getRange(h, 1, 1, DL.COT.length).setNumberFormat('@').setValues([DL.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); })]); SpreadsheetApp.flush(); demMoi_('NT4.' + DL.TAB); }
function dlTim_(sh, cot, gt) { var v = sh.getDataRange().getValues(), i = DL.COT.indexOf(cot); for (var h = v.length - 1; h > 0; h--) if (gt && String(v[h][i]) === gt) { var r = {}; DL.COT.forEach(function (c, k) { r[c] = v[h][k]; }); return { h: h + 1, r: r }; } return null; }
function dlKhoa_(fn) {
  var lock = LockService.getUserLock(); if (!lock.tryLock(25000)) return { ok: false, loi: 'Có người đang ghi, đợi vài giây rồi bấm lại.' };
  try { return fn(); } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; } finally { lock.releaseLock(); }
}
/** Lưu đơn. Bấm lại cùng mã phiếu (ma_su_kien) thì ghi tiếp phần thiếu, không thành đơn thứ hai. */
function dlGhi_(nv, p) {
  if (!dlQuyen_(nv)) return { ok: false, loi: 'Không có quyền nhập đơn lẻ Hà Nội.' };
  return dlKhoa_(function () {
    var msk = String(p.ma_su_kien || '').slice(0, 40); if (msk.length < 6) throw slLoi_('Mở lại phiếu rồi lưu.'); msk = nv.id + '|' + msk;
    var o = dlKiem_(p.dong || {}), sh = dlTab_(), cu = dlTim_(sh, 'msk', msk), r, h;
    if (cu && cu.r.trang_thai !== 'dang_ghi') return { ok: true, lap_lai: true, don: dlGon_(nv, cu.r) };
    if (cu) { r = cu.r; h = cu.h; }
    else {
      dlSoKho_(); // sổ kho đổi cột thì dừng trước khi tạo đơn
      r = Object.assign(o, { ma: 'ONE-' + Date.now() + '-' + Utilities.getUuid().slice(0, 4), msk: msk, tao_luc: bayGio_(), nv_id: nv.id, nguoi_tao: vcTen_(nv), chi_tiet: JSON.stringify(o.chi_tiet), trang_thai: 'dang_ghi' });
      if (r.thu_ai) { r.thu_luc = r.tao_luc; r.thu_boi = r.nguoi_tao; }
      h = sh.getLastRow() + 1; dlLuu_(sh, h, r);
    }
    try { dlThemKho_(r); } catch (e) { return { ok: false, dang_do: true, loi: 'Chưa ghi xong vào sổ kho. Bấm Lưu lại, không bị ghi đôi. (' + e.message + ')' }; }
    r.trang_thai = 'ok'; dlLuu_(sh, h, r); nhatKy_(nv.id, 'don_le_ghi', 'NT4.' + DL.TAB, r.ma, null, { tong: r.tong, no_ai: r.no_ai, thu_ai: r.thu_ai });
    return { ok: true, don: dlGon_(nv, r) };
  });
}
/** p.viec: 'thu' (thu_ai, kieu tm/ck) · 'huy' · 'tiep' */
function dlSua_(nv, p) {
  if (!dlQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var sh = dlTab_(), t = dlTim_(sh, 'ma', String(p.ma || '')); if (!t) throw slLoi_('Không thấy đơn này.');
    var r = t.r, q = dlQuyenTren_(nv, r), luc = bayGio_(), cu = { thanh_toan: r.thanh_toan, no_ai: r.no_ai, thu_ai: r.thu_ai };
    if (r.trang_thai === 'huy') throw slLoi_('Đơn này đã hủy.');
    if (p.viec === 'tiep') { // lần lưu trước đứt giữa chừng: ghi nốt dòng còn thiếu
      if (r.trang_thai !== 'dang_ghi') return { ok: true, don: dlGon_(nv, r) }; if (dlQuyen_(nv) !== 'het' && r.nv_id !== nv.id) throw slLoi_('Nhờ người nhập hoặc quản lý ghi nốt.');
      dlThemKho_(r); r.trang_thai = 'ok';
    } else if (p.viec === 'thu') {
      if (r.thu_ai) throw slLoi_('Đơn này ' + r.thu_ai + ' đã thu tiền.'); if (!q.thu) throw slLoi_('Không có quyền ghi thu đơn này.');
      if (!DL.KIEU[p.kieu]) throw slLoi_('Chọn tiền mặt hay chuyển khoản.');
      r.thu_ai = dlNguoi_(p.thu_ai, 'Chọn người thu tiền.'); r.thanh_toan = DL.KIEU[p.kieu]; r.thu_luc = luc; r.thu_boi = vcTen_(nv); // giữ no_ai: biết trước đó nợ ghi cho ai
      dlSuaKho_(r, function (i) { return i ? {} : { thanh_toan: SL.THU.da, ghi_chu: dlAnToan_(dlGhiChu_(r)) }; });
    } else if (p.viec === 'huy') {
      if (!q.huy) throw slLoi_('Người nhập chỉ hủy được trong ngày nhập. Nhờ quản lý hủy giúp.');
      r.trang_thai = 'huy'; r.huy_boi = vcTen_(nv); r.huy_luc = luc;
      dlSuaKho_(r, function (i) { return i ? { so_luong: 0, thanh_tien: 0 } : { so_luong: 0, thanh_tien: 0, tong_don: 0, ship: 0, ghi_chu: dlAnToan_(dlGhiChu_(r)) }; });
    } else throw slLoi_('Lệnh sai.');
    dlLuu_(sh, t.h, r); nhatKy_(nv.id, 'don_le_' + p.viec, 'NT4.' + DL.TAB, r.ma, cu, { thanh_toan: r.thanh_toan, thu_ai: r.thu_ai, trang_thai: r.trang_thai });
    return { ok: true, don: dlGon_(nv, r) };
  });
}
