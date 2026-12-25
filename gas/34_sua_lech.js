/**
 * SỬA CHỖ LỆCH NGAY TRÊN APP (anh OK code 23/12/2026, V-261223-10) — đợt 1: kiểu thu tiền, đơn giá phiếu, bảng giá.
 * "Ai sửa phải lưu đúng tên người đó. Sửa app đồng nghĩa sửa trên Sheet": ghi thẳng đúng ô ở Sheet gốc (HoaDon / DanhMucSieuThi),
 * đọc lại thấy đúng mới báo xong; mỗi lần sửa 1 dòng nhật ký NT3.sua_lech_one (tên từ tài khoản đăng nhập) + ghi chú trên ô.
 * Đợt 2 (anh "làm luôn đợt 2" 23/12): số gói trên phiếu + sổ kho Hà Nội (tab KhoHaNoi, cột Số lượng và Mới/Cũ của dòng có sẵn; không thêm, không xóa dòng).
 * Chỉ Chủ / quản lý có phòng Điều hành VÀ đã tự đặt PIN riêng. Không tạo dòng quỹ, không đụng MISA / hóa đơn đỏ (người liên quan nhận tin: slNguoi_).
 */
var SL = { TAB: 'sua_lech_one', COT: ['ma', 'luc', 'nv_id', 'nguoi', 'viec', 'ngay', 'inv_id', 'khoa', 'cua_hang', 'san_pham', 'ly_do', 'o', 'trang_thai', 'hoan_ma', 'bao'],
  TEN: { thanh_toan: 'Thanh toán', don_gia: 'Đơn giá', thanh_tien: 'Thành tiền', ck_tien: 'Chiết khấu', vat_tien: 'VAT', thanh_tien_2: 'Tổng phiếu', so_luong: 'Số lượng', moi_cu: 'Loại hàng', gia: 'Giá trong bảng giá' }, THU: { da: 'Da thanh toan', chua: 'Chua thanh toan' } };
function slLoi_(s) { var e = new Error(s); e.sl = 1; return e; }
/** 'ok' = được sửa; 'pin' = đúng quyền nhưng chưa đặt PIN riêng; '' = không có quyền. */
function slDuoc_(nv) {
  if (nv._xem_thay || (nv.vai !== 'chu' && nv.vai !== 'ql') || !coQuyenPB_(nv, 'dieu-hanh')) return '';
  return docND_().some(function (r) { return r.nv_id === nv.id && String(r.tu_doi) === 'true'; }) ? 'ok' : 'pin';
}
function slBang_(giu) { return docBangSheet_('NT3', SL.TAB).filter(function (r) { return giu || r.trang_thai === 'ok' || r.trang_thai === 'da_hoan'; }); }
function slSo_(n) { var a = String(Math.round(n * 100) / 100).split('.'); return a[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (a[1] ? ',' + a[1] : ''); }
/** Tab HoaDon + DanhMucSieuThi nằm ở sheet van-don-sale, KhoHaNoi ở sheet kho. */
function slTab_(t) { return soCu_(t === 'KhoHaNoi' ? 'KHO_HN' : 'VDS').getSheetByName(t); }
function slHien_(x) { return x === '' || x == null ? '(trống)' : x === SL.THU.da ? 'Đã thu' : x === SL.THU.chua ? 'Chưa thu' : x === 'Moi' ? 'Hàng mới' : x === 'Cu' ? 'Hàng cũ' : typeof x === 'number' ? slSo_(x) : String(x); }
function slBang2_(a, b) { return String(a == null ? '' : a).trim() === String(b == null ? '' : b).trim() || (a !== '' && b !== '' && typeof b === 'number' && Math.abs(soTien_(a) - b) < 0.01); }

/* ---------- Đọc Sheet gốc ---------- */
/** Mọi dòng của 1 phiếu trên tab HoaDon: { sh, cot: {tên cột: số cột}, ds: [{ hang, v: {tên cột: giá trị} }] } */
function slPhieu_(inv) {
  var sh = soCu_('VDS').getSheetByName('HoaDon'); if (!sh) throw slLoi_('Không thấy tab HoaDon.');
  var ten = chuanTieuDe_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]), cot = {}; ten.forEach(function (t, i) { if (t) cot[t] = i + 1; });
  ['inv_id', 'row_id', 'tinh_trang', 'so_luong', 'don_gia', 'thanh_tien', 'ck_phan_tram', 'ck_tien', 'vat_phan_tram', 'vat_tien', 'thanh_tien_2', 'thanh_toan'].forEach(function (c) { if (!cot[c]) throw slLoi_('Tab HoaDon đổi cột, không thấy "' + c + '". Chưa sửa gì.'); });
  var hang = sh.getRange(2, cot.inv_id, Math.max(1, sh.getLastRow() - 1), 1).createTextFinder(inv).matchEntireCell(true).findAll().map(function (r) { return r.getRow(); }).sort(function (a, b) { return a - b; });
  if (!inv || !hang.length) throw slLoi_('Không thấy phiếu này trên Sheet HoaDon.');
  var ds = hang.map(function (h) { var d = sh.getRange(h, 1, 1, ten.length).getValues()[0], v = {}; ten.forEach(function (t, i) { if (t) v[t] = d[i]; }); return { hang: h, v: v }; });
  if (ds.some(function (d) { return String(d.v.inv_id) !== inv; })) throw slLoi_('Sheet vừa đổi dòng, bấm lại.');
  return { sh: sh, cot: cot, ds: ds };
}
/** Ô giá của cửa hàng × sản phẩm trên DanhMucSieuThi. */
function slOGia_(ch, sp) {
  var sh = soCu_('VDS').getSheetByName('DanhMucSieuThi'), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], ten = chuanTieuDe_(h);
  var dau = ten.indexOf('nem_chua'), cuoi = ten.indexOf('toa_do'), cCH = ten.indexOf('sieu_thi') + 1, cot = [], hang = [];
  if (dau < 0 || cuoi < 0 || !cCH) throw slLoi_('Bảng giá đổi cột. Chưa sửa gì.');
  for (var c = dau; c < cuoi; c++) if (bo_dau_(h[c]) === bo_dau_(sp)) cot.push(c + 1);
  sh.getRange(1, cCH, sh.getLastRow(), 1).getValues().forEach(function (r, i) { if (i && bo_dau_(r[0]) === bo_dau_(ch)) hang.push(i + 1); });
  if (!hang.length) throw slLoi_('Danh mục siêu thị không có cửa hàng "' + ch + '".');
  if (!cot.length) throw slLoi_('Bảng giá chưa có cột "' + sp + '". Thêm cột trên Sheet trước.');
  if (hang.length > 1 || cot.length > 1) throw slLoi_('Bảng giá có 2 chỗ trùng tên cửa hàng hoặc sản phẩm. Sửa trên Sheet.');
  return { sh: sh, hang: hang[0], cot: cot[0], cCH: cCH, ten: sh.getRange(hang[0], cCH).getValue(), v: sh.getRange(hang[0], cot[0]).getValue() };
}
/** Dòng sổ kho theo row_id. Kho có lúc ghi trùng 1 dòng 2 lần (cùng row_id) → trả hết để sửa cả hai. */
function slKho_(id) {
  var sh = slTab_('KhoHaNoi'); if (!sh) throw slLoi_('Không thấy tab KhoHaNoi.');
  var ten = chuanTieuDe_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]), cot = {}; ten.forEach(function (t, i) { if (t) cot[t] = i + 1; });
  ['row_id', 'ngay', 'loai', 'nhan_vien_nguoi_giao', 'san_pham', 'tinh_trang', 'moi_cu', 'so_luong'].forEach(function (c) { if (!cot[c]) throw slLoi_('Sổ kho đổi cột, không thấy "' + c + '". Chưa sửa gì.'); });
  if (!id) return { sh: sh, cot: cot, ten: ten };
  var ds = sh.getRange(2, cot.row_id, Math.max(1, sh.getLastRow() - 1), 1).createTextFinder(id).matchEntireCell(true).findAll().map(function (r) { var h = r.getRow(), d = sh.getRange(h, 1, 1, ten.length).getValues()[0], v = {}; ten.forEach(function (t, i) { if (t) v[t] = d[i]; }); return { hang: h, v: v }; });
  if (!ds.length || ds.some(function (d) { return String(d.v.row_id) !== id; })) throw slLoi_('Không thấy dòng này trong sổ kho.');
  return { sh: sh, cot: cot, ds: ds };
}
function slSL_(x, tran) { var n = Math.round(Number(x) * 100) / 100; if (x === '' || x == null || !(n >= 0 && n <= tran)) throw slLoi_('Số lượng phải từ 0 tới ' + slSo_(tran) + '.'); return n; }
function slTT_(v) { return bo_dau_(v.tinh_trang).replace(/\s+/g, ''); }

/** Tiền dòng d đổi thành tien → tính lại chiết khấu, VAT, tổng phiếu. Chỉ tính khi số cũ khớp công thức, không đoán trên tổng do người gõ tay. */
function slTien_(P, d, tien, o) {
  var d0 = P.ds[0], a = d0.v, tay = 'Tổng phiếu này được gõ tay, không khớp tiền hàng nên app không tính lại. Sửa trên Sheet.', cuTien = soTien_(d.v.thanh_tien);
  if (slTT_(d.v) === 'thuhoi') { // dòng thu hồi tự mang tổng của nó: bằng tiền hàng, hoặc cộng VAT
    var c = soTien_(d.v.thanh_tien_2), tl = c ? Math.round(c / cuTien * 100) / 100 : 0; if (c && (tl < 1 || tl > 1.1 || Math.abs(c - cuTien * tl) > 5)) throw slLoi_(tay);
    o(d, 'thanh_tien', tien); if (c) o(d, 'thanh_tien_2', Math.round(tien * tl)); return;
  }
  if (slTT_(d.v) !== 'giao') throw slLoi_('Dòng "' + d.v.tinh_trang + '" này có tiền. Sửa trên Sheet.');
  var cu = 0, ms = 0; P.ds.forEach(function (x) { if (slTT_(x.v) !== 'giao') return; var t = soTien_(x.v.thanh_tien); cu += t; ms += x === d ? tien : t; });
  o(d, 'thanh_tien', tien);
  var coCuoi = a.thanh_tien_2 !== '' && a.thanh_tien_2 != null, ck = soTien_(a.ck_tien), cp = soTien_(a.ck_phan_tram), vat = soTien_(a.vat_tien), vp = soTien_(a.vat_phan_tram);
  if (slTT_(a) === 'thuhoi' || P.ds.some(function (x) { return x !== d0 && slTT_(x.v) !== 'thuhoi' && (soTien_(x.v.thanh_tien_2) || soTien_(x.v.vat_tien) || soTien_(x.v.ck_tien)); })) throw slLoi_(tay);
  if (!coCuoi) { if (vat || ck) throw slLoi_(tay); return; }
  if (Math.abs(soTien_(a.thanh_tien_2) - (cu - ck + vat)) > 5) throw slLoi_(tay);
  var ck2 = ck; if (ck && cp) { if (Math.abs(ck - cu * cp / 100) > 5) throw slLoi_(tay); ck2 = Math.round(ms * cp / 100); }
  var vat2 = vat; if (vat) { if (!vp || Math.abs(vat - (cu - ck) * vp / 100) > 5) throw slLoi_(tay); vat2 = Math.round((ms - ck2) * vp / 100); }
  if (ck2 > ms) throw slLoi_('Chiết khấu lớn hơn tiền hàng còn lại. Sửa trên Sheet.');
  if (ck2 !== ck) o(d0, 'ck_tien', ck2); if (vat2 !== vat) o(d0, 'vat_tien', vat2); o(d0, 'thanh_tien_2', ms - ck2 + vat2);
}

/* ---------- Tính sẽ đổi những ô nào. Mỗi ô: { t: tab, h: hàng, c: số cột, k: khóa dòng, kc: cột khóa, ten, cu, moi } ---------- */
function slKeHoach_(p) {
  var kq = { viec: p.viec, ngay: '', inv_id: '', khoa: '', cua_hang: '', san_pham: '', o: [], canh: [] }, P, them;
  var o = function (d, ten, moi, tab) { if (!slBang2_(d.v[ten], moi)) kq.o.push({ t: tab || 'HoaDon', h: d.hang, c: P.cot[ten], k: String(d.v.row_id), kc: P.cot.row_id, ten: ten, cu: d.v[ten], moi: moi }); };
  if (p.viec === 'thu' || p.viec === 'gia' || p.viec === 'sl') {
    P = slPhieu_(String(p.inv_id || '')); var d0 = P.ds[0];
    kq.inv_id = String(p.inv_id); kq.ngay = ngayISO_(d0.v.ngay); kq.cua_hang = String(d0.v.cua_hang); kq.khoa = kq.inv_id;
    if (kq.ngay.slice(0, 7) < homNay_().slice(0, 7)) kq.canh.push('Phiếu thuộc tháng trước: lương, công nợ tháng đó có thể đã chốt.');
  }
  if (p.viec === 'thu') {
    var moi = SL.THU[p.thu]; if (!moi) throw slLoi_('Chọn Đã thu hoặc Chưa thu.');
    var co = P.ds.filter(function (d) { return String(d.v.thanh_toan || '').trim(); }); (co.length ? co : [d0]).forEach(function (d) { o(d, 'thanh_toan', moi); });
    if (!kq.o.length) throw slLoi_('Trên Sheet phiếu này đã là "' + slHien_(moi) + '".');
    kq.canh.push(p.thu === 'da' ? 'Phiếu sẽ ra khỏi công nợ. App không tự ghi khoản thu vào sổ quỹ.' : 'Tiền phiếu này sẽ tính vào công nợ của cửa hàng.');
  } else if (p.viec === 'gia' || p.viec === 'sl') {
    var d = P.ds.filter(function (x) { return String(x.v.row_id) === String(p.row_id); })[0]; if (!d) throw slLoi_('Không thấy dòng hàng này trên Sheet.');
    var tt = slTT_(d.v), slCu = soTien_(d.v.so_luong), tienCu = soTien_(d.v.thanh_tien), gia, sl;
    kq.khoa = String(d.v.row_id); kq.san_pham = String(d.v.san_pham);
    if (p.viec === 'gia') {
      gia = Math.round(Number(p.gia)); sl = slCu; if (!(gia >= 1000 && gia <= 5000000)) throw slLoi_('Đơn giá phải từ 1.000 tới 5.000.000 đ.');
      if (tt !== 'giao' || !(sl > 0)) throw slLoi_('Chỉ sửa giá dòng hàng giao có số lượng.');
      o(d, 'don_gia', gia);
    } else {
      sl = slSL_(p.sl, 20000); if (['giao', 'doi', 'tang', 'thuhoi'].indexOf(tt) < 0) throw slLoi_('Dòng này là "' + d.v.tinh_trang + '", không sửa số gói.');
      gia = soTien_(d.v.don_gia) || (slCu ? Math.abs(tienCu) / slCu : 0); if (tienCu && Math.abs(Math.abs(tienCu) - slCu * gia) > 5) throw slLoi_('Thành tiền dòng này không bằng số gói × đơn giá nên app không tính lại. Sửa trên Sheet.');
      o(d, 'so_luong', sl); if (!kq.o.length) throw slLoi_('Số gói trên Sheet đã là ' + slSo_(sl) + '.');
    }
    if (tienCu || p.viec === 'gia') slTien_(P, d, Math.round(sl * gia) * (tienCu < 0 ? -1 : 1), o); // hàng đổi / tặng không có tiền
    if (!kq.o.length) throw slLoi_('Giá trên Sheet đã là ' + slSo_(gia) + ' đ.');
    if (kq.o.length > 1 && P.ds.some(function (x) { return bo_dau_(x.v.thanh_toan).indexOf('da thanh') === 0; })) kq.canh.push('Phiếu ghi đã thu tiền: tiền thật đã thu không đổi theo, cần xử lý phần chênh.');
  } else if (p.viec === 'kho') {
    if (!p.row_id) throw slLoi_('Không thấy dòng này trong sổ kho.');
    var K = slKho_(String(p.row_id || '')), kd = K.ds[0].v, moiCu = p.mc === 'Cu' ? 'Cu' : p.mc === 'Moi' ? 'Moi' : '', khoSL = slSL_(p.sl, 200000); P = K;
    if (bo_dau_(kd.loai) !== 'hanggiao') throw slLoi_('Chỉ sửa dòng hàng giao của sổ kho.');
    kq.khoa = String(p.row_id); kq.ngay = ngayISO_(kd.ngay); kq.cua_hang = 'Sổ kho · ' + kd.nhan_vien_nguoi_giao + ' · ' + ({ 'mang di': 'mang đi', 'mang ve': 'mang về', 'thu hoi': 'thu hồi' }[bo_dau_(kd.tinh_trang)] || kd.tinh_trang); kq.san_pham = String(kd.san_pham);
    K.ds.forEach(function (x) { o(x, 'so_luong', khoSL, 'KhoHaNoi'); if (moiCu && bo_dau_(kd.tinh_trang) === 'mang ve') o(x, 'moi_cu', moiCu, 'KhoHaNoi'); });
    if (!kq.o.length) throw slLoi_('Sổ kho đã đúng như vậy rồi.');
    kq.canh.push('Tồn kho Hà Nội tính theo sổ này nên sẽ đổi theo.'); if (K.ds.length > 1) kq.canh.push('Dòng này bị ghi ' + K.ds.length + ' lần trong sổ, app sửa cả ' + K.ds.length + ' chỗ.');
  } else if (p.viec === 'bang_gia') {
    var g = Math.round(Number(p.gia)); if (!(g >= 1000 && g <= 5000000)) throw slLoi_('Giá phải từ 1.000 tới 5.000.000 đ.');
    var G = slOGia_(String(p.cua_hang || ''), String(p.san_pham || '')); kq.cua_hang = String(G.ten); kq.san_pham = String(p.san_pham); kq.khoa = kq.cua_hang + '|' + kq.san_pham;
    if (slBang2_(G.v, g)) throw slLoi_('Bảng giá đã là ' + slSo_(g) + ' đ.');
    kq.o.push({ t: 'DanhMucSieuThi', h: G.hang, c: G.cot, k: String(G.ten), kc: G.cCH, ten: 'gia', cu: G.v, moi: g });
    kq.canh.push('Phiếu giao sau này của cửa hàng dùng giá mới. Phiếu đã nhập giữ giá cũ.');
  } else if (p.viec === 'bo_qua') {
    var m = String(p.khoa || '').split('|'); // hang|ngày|mã|người|SP: lệch với sổ kho
    if (m[0] === 'hang') {
      if (!/^\d{4}-\d\d-\d\d$/.test(m[1]) || ['KHO', 'DOIKHO', 'THUKHO'].indexOf(m[2]) < 0 || !m[3] || !m[4]) throw slLoi_('Không rõ dòng nào.');
      kq.khoa = String(p.khoa).slice(0, 200); kq.ngay = m[1]; kq.cua_hang = 'Lệch với sổ kho · ' + m[3]; kq.san_pham = m.slice(4).join('|');
      if (slBang_().some(function (x) { return x.viec === 'bo_qua' && x.trang_thai === 'ok' && x.khoa === kq.khoa; })) throw slLoi_('Dòng này đã được bỏ qua.');
      kq.dau = ''; return kq;
    }
    var r = docBang_('NT3', 'hoa_don_gan_day').filter(function (x) { return m[0] === 'gia' ? x.row_id === m[1] : m[0] === 'thu' && x.inv_id === m[1]; })[0];
    if (!r) throw slLoi_('Không thấy phiếu này.');
    kq.khoa = m[0] + '|' + m[1]; kq.ngay = ngayISO_(r.ngay); kq.inv_id = r.inv_id; kq.cua_hang = r.cua_hang; kq.san_pham = m[0] === 'gia' ? r.san_pham : '';
    if (slBang_().some(function (x) { return x.viec === 'bo_qua' && x.trang_thai === 'ok' && x.khoa === kq.khoa; })) throw slLoi_('Dòng này đã được bỏ qua.');
  } else if (p.viec === 'hoan') {
    var L = slBang_().filter(function (x) { return x.ma === p.ma; })[0]; if (!L || L.viec === 'hoan') throw slLoi_('Không thấy lần sửa này.');
    if (L.trang_thai !== 'ok') throw slLoi_('Lần sửa này đã được hoàn lại.');
    ['ngay', 'inv_id', 'khoa', 'cua_hang', 'san_pham'].forEach(function (c) { kq[c] = String(L[c] || ''); }); kq.hoan_ma = L.ma;
    var cuO = JSON.parse(L.o || '[]'), sai = slLoi_('Ô này đã được sửa tiếp sau đó nên không hoàn lại được. Sửa số mới thay vì hoàn.');
    if (cuO.length && cuO[0].t !== 'DanhMucSieuThi') {
      P = cuO[0].t === 'HoaDon' ? slPhieu_(kq.inv_id) : slKho_(kq.khoa);
      cuO.forEach(function (x) { var dd = P.ds.filter(function (y) { return String(y.v.row_id) === x.k && !kq.o.some(function (z) { return z.h === y.hang && z.ten === x.ten; }); }).sort(function (a, b) { return (b.hang === x.h) - (a.hang === x.h); })[0]; if (!dd || !slBang2_(dd.v[x.ten], x.moi)) throw sai; o(dd, x.ten, x.cu, x.t); });
    }
    else if (cuO.length) { them = slOGia_(kq.cua_hang, kq.san_pham); if (!slBang2_(them.v, cuO[0].moi)) throw sai; kq.o.push({ t: 'DanhMucSieuThi', h: them.hang, c: them.cot, k: String(them.ten), kc: them.cCH, ten: 'gia', cu: them.v, moi: cuO[0].cu }); }
  } else throw slLoi_('Lệnh sai.');
  kq.o.forEach(function (x) { if (x.cu instanceof Date) throw slLoi_('Ô này đang chứa ngày tháng. Sửa trên Sheet.'); if (slTab_(x.t).getRange(x.h, x.c).getFormula()) throw slLoi_('Ô "' + SL.TEN[x.ten] + '" đang là công thức. Sửa trên Sheet.'); });
  if (kq.o.some(function (x) { return x.t !== 'KhoHaNoi' && ['so_luong'].indexOf(x.ten) < 0; })) kq.canh.push('MISA và hóa đơn đỏ không tự đổi.');
  if (kq.o.length) kq.canh.push('Báo tới: ' + (slNguoi_(kq.o).map(vcTen_).join(', ') || 'chưa có ai') + '.');
  kq.dau = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(kq.o.map(function (x) { return [x.t, x.k, x.ten, x.cu, x.moi]; }))));
  return kq;
}
/** p.xem = 1: chỉ tính cho người dùng xem trước. Không thì ghi; p.dau phải trùng bản đã xem. */
function slSua_(nv, p) {
  var q = slDuoc_(nv); if (q !== 'ok' && !(q === 'pin' && p.xem)) return { ok: false, can_pin: q === 'pin', loi: q === 'pin' ? 'Đặt PIN riêng rồi mới sửa được, để nhật ký ghi đúng tên người sửa.' : 'Chỉ quản lý được sửa.' };
  var lock = null;
  try {
    if (p.xem) { var x = slKeHoach_(p); return { ok: true, can_pin: q === 'pin', dau: x.dau, canh: x.canh, o: x.o.map(function (y) { return { ten: SL.TEN[y.ten], cu: slHien_(y.cu), moi: slHien_(y.moi) }; }) }; }
    var ly = String(p.ly_do || '').trim().slice(0, 300); if (ly.length < 5) return { ok: false, loi: 'Ghi rõ lý do (ít nhất 5 chữ).' };
    lock = LockService.getUserLock(); if (!lock.tryLock(25000)) { lock = null; return { ok: false, loi: 'Có người đang sửa, đợi vài giây rồi bấm lại.' }; } // khóa riêng của phần sửa, không chặn chấm công / nhập phiếu
    var k = slKeHoach_(p); if (p.viec === 'bo_qua' && nv.vai !== 'chu' && gtrCuaChu_(k)) throw slLoi_('Chỉ Giám đốc đóng được dòng này. Bộ phận trả lời ở mục Cần giải trình / Kho lệch.');
    if (p.viec !== 'bo_qua' && k.dau !== p.dau) return { ok: false, doi: true, loi: 'Số trên Sheet vừa thay đổi. Xem lại rồi bấm sửa.' };
    return slGhi_(nv, k, ly);
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
  finally { if (lock) lock.releaseLock(); }
}
function slGhi_(nv, k, ly) {
  var luc = bayGio_(), ten = vcTen_(nv), ma = 'SL' + luc.replace(/\D/g, '').slice(2) + Math.floor(Math.random() * 9000 + 1000), sh = tabMoi_('NT3', SL.TAB);
  if (sh.getLastRow() === 0) { sh.appendRow(SL.COT); sh.getRange(1, 1, sh.getMaxRows(), SL.COT.length).setNumberFormat('@'); }
  var dong = { ma: ma, luc: luc, nv_id: nv.id, nguoi: ten, viec: k.viec, ngay: k.ngay, inv_id: k.inv_id, khoa: k.khoa, cua_hang: k.cua_hang, san_pham: k.san_pham, ly_do: ly, o: JSON.stringify(k.o), trang_thai: 'dang_ghi', hoan_ma: k.hoan_ma || '', bao: '' };
  sh.appendRow(SL.COT.map(function (c) { return dong[c]; })); SpreadsheetApp.flush(); // ghi nhật ký TRƯỚC: ghi Sheet gốc giữa chừng mà đứt thì vẫn biết ai, sửa gì
  var tt = function (m, s) { var v = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(); for (var i = v.length - 1; i > 0; i--) if (String(v[i][0]) === m) { sh.getRange(i + 1, SL.COT.indexOf('trang_thai') + 1).setValue(s); return; } };
  var khoaDung = function (x) { return String(slTab_(x.t).getRange(x.h, x.kc).getValue()) === x.k; };
  if (!k.o.every(khoaDung)) { tt(ma, 'loi'); throw slLoi_('Sheet vừa đổi dòng, chưa sửa gì. Bấm lại.'); }
  k.o.forEach(function (x) { slTab_(x.t).getRange(x.h, x.c).setValue(x.moi); }); SpreadsheetApp.flush();
  var hong = k.o.filter(function (x) { return !khoaDung(x) || !slBang2_(slTab_(x.t).getRange(x.h, x.c).getValue(), x.moi); });
  if (hong.length) { tt(ma, 'loi'); demMoi_('NT3.' + SL.TAB); throw slLoi_('Ghi chưa chắc đúng ở ô ' + hong.map(function (x) { return x.t + ' dòng ' + x.h + ' (' + SL.TEN[x.ten] + ', số cũ ' + slHien_(x.cu) + ')'; }).join(', ') + '. Mở Sheet kiểm tra lại.'); }
  tt(ma, 'ok'); if (k.hoan_ma) tt(k.hoan_ma, 'da_hoan');
  SpreadsheetApp.flush(); demMoi_('NT3.' + SL.TAB);
  var docLai = k.o.some(function (x) { return x.ten === 'so_luong' || x.ten === 'moi_cu'; }); if (docLai) cnQuen_(k.ngay); // hàng đổi số → sổ kho đã so của ngày đó phải đọc lại
  try { k.o.forEach(function (x) { var r = slTab_(x.t).getRange(x.h, x.c), cu = r.getNote(); r.setNote((cu ? cu + '\n' : '') + ten + (k.hoan_ma ? ' hoàn lại ' : ' sửa ') + luc.slice(8, 10) + '/' + luc.slice(5, 7) + ' ' + luc.slice(11, 16) + ': ' + slHien_(x.cu) + ' → ' + slHien_(x.moi) + '. Lý do: ' + ly); }); } catch (e) {} // số đã vào, nhật ký đã có; hỏng ghi chú thì thôi
  return { ok: true, ma: ma, doc_lai: docLai, ngay: k.ngay };
}

/* ---------- Số vừa sửa mà bản chép 15 phút chưa kịp cập nhật → đắp lên khi tính Chốt ngày ---------- */
function slHoaDon_() {
  var ds = docBang_('NT3', 'hoa_don_gan_day'), m = slMoi_('HoaDon', 'NT3.hoa_don_gan_day'); if (!Object.keys(m).length) return ds;
  return ds.map(function (r) { return m[r.row_id] ? Object.assign({}, r, m[r.row_id]) : r; });
}
function slMoi_(tab, ban) {
  var ra = {}, tu = Utilities.formatDate(new Date((Number(demBan_(ban)) || 0) - 5 * 60000), ONE_TZ_(), "yyyy-MM-dd'T'HH:mm:ss"); // bản chép đọc Sheet trước lúc ghi xong vài phút
  slBang_().forEach(function (r) { if (String(r.luc) < tu) return; JSON.parse(r.o || '[]').forEach(function (x) { if (x.t !== tab) return; var k = tab === 'HoaDon' ? x.k : bo_dau_(x.k) + '|' + bo_dau_(r.san_pham); (ra[k] = ra[k] || {})[x.ten] = x.moi; }); });
  return ra;
}
/** Cho cnNguon_: giá vừa sửa + các dòng quản lý đã ghi "Không phải lỗi". */
function slNguon_(so) { var bo = {}, g = so || gtrSo_(); Object.keys(g).forEach(function (k) { if (g[k].loai === GTR.LUON && g[k].ket_qua === 'Không phải lỗi') bo['thu|' + g[k].ma_phieu] = 1; if (g[k].loai === GTR.GIA && g[k].ket_qua === 'Không phải lỗi') bo['gia|' + k.split('|').slice(2).join('|')] = 1; }); slBang_().forEach(function (r) { if (r.viec === 'bo_qua' && r.trang_thai === 'ok') bo[r.khoa] = 1; }); return { gia: slMoi_('DanhMucSieuThi', 'NT1.bang_gia'), bo: bo }; }

/** Các ngày vừa sửa số gói / sổ kho: { ngày: giờ sửa cuối } → cnCanDoc_ đọc lại nếu số đã lưu cũ hơn. */
function slNgayHang_() { var m = {}; slBang_().forEach(function (r) { if (/"ten":"(so_luong|moi_cu)"/.test(r.o)) m[ngayISO_(r.ngay)] = String(r.luc); }); return m; }
/** 1 dòng lệch hàng gồm những phiếu nào và những dòng sổ kho nào (chỉ đọc) → để chọn chỗ sửa. p: ngay, nv, sp, muc (loại lệch; 'loai' là tên lệnh) */
function slDong_(nv, p) {
  var q = slDuoc_(nv); if (!q) return { ok: false, loi: 'Không có quyền.' };
  var ngay = ngayISO_(p.ngay), n = bo_dau_(p.nv), sp = bo_dau_(p.sp), tt = { 'Kho lệch': ['giao', 'tang'], 'Đổi khác kho': ['doi'], 'Thu hồi khác kho': ['thuhoi'] }[p.muc]; if (!ngay || !tt) return { ok: false, loi: 'Không rõ dòng nào.' };
  var H = slHoaDon_().filter(function (r) { return String(r.ngay).slice(0, 10) === ngay || ngayISO_(r.ngay) === ngay; }), anh = {}; H.forEach(function (r) { if (r.link_anh && !anh[r.inv_id]) anh[r.inv_id] = String(r.link_anh).slice(0, 700); });
  var ph = H.filter(function (r) { return bo_dau_(r.nguoi_giao) === n && bo_dau_(r.san_pham) === sp && tt.indexOf(slTT_(r)) >= 0; }).map(function (r) { return { id: r.row_id, hd: r.inv_id, ch: r.cua_hang, q: soTien_(r.so_luong), tt: r.tinh_trang, anh: anh[r.inv_id] || '' }; });
  var K = slKho_(''), cuoi = K.sh.getLastRow(), co = {}, kho = [], ten = klTenKhac_().filter(function (x) { return ngay >= x.tu && ngay <= x.den; });
  var nb = {}, bd = function (x) { return nb[x] === undefined ? (nb[x] = bo_dau_(x)) : nb[x]; }, nn = {}, nd = function (x) { var k = x instanceof Date ? x.getTime() : x; return nn[k] === undefined ? (nn[k] = ngayISO_(x)) : nn[k]; }; // sổ kho hơn 9.000 dòng: mỗi chữ / ngày chỉ đổi 1 lần
  var rong = Math.max.apply(null, ['row_id', 'ngay', 'loai', 'nhan_vien_nguoi_giao', 'san_pham', 'tinh_trang', 'moi_cu', 'so_luong'].map(function (c) { return K.cot[c]; }));
  if (cuoi > 1) K.sh.getRange(2, 1, cuoi - 1, rong).getValues().forEach(function (d) {
    var g = function (c) { return d[K.cot[c] - 1]; }; if (bd(g('san_pham')) !== sp || bd(g('loai')) !== 'hanggiao' || nd(g('ngay')) !== ngay) return;
    var b = bo_dau_(g('nhan_vien_nguoi_giao')); ten.forEach(function (x) { if (x.cu === b) b = bo_dau_(x.moi); }); if (b !== n) return;
    var t = bo_dau_(g('tinh_trang')), id = String(g('row_id')); if (!id || co[id] || { 'Kho lệch': ['mang di', 'mang ve'], 'Đổi khác kho': ['mang ve'], 'Thu hồi khác kho': ['thu hoi'] }[p.muc].indexOf(t) < 0) return; co[id] = 1;
    kho.push({ id: id, tt: t, mc: bo_dau_(g('moi_cu')) === 'cu' ? 'Cu' : 'Moi', sl: soTien_(g('so_luong')) });
  });
  return { ok: true, phieu: ph, kho: kho };
}

function slNhatKy_(nv) {
  var q = slDuoc_(nv); if (!q) return { ok: false, loi: 'Không có quyền.' };
  return { ok: true, sua: q, ds: slBang_(true).reverse().slice(0, 300).map(function (r) {
    return { ma: r.ma, luc: String(r.luc).replace('T', ' ').slice(0, 16), nguoi: r.nguoi, viec: r.viec, ngay: ngayISO_(r.ngay), ch: r.cua_hang, sp: r.san_pham, ly: r.ly_do, tt: r.trang_thai,
      o: JSON.parse(r.o || '[]').map(function (x) { return { ten: SL.TEN[x.ten], cu: slHien_(x.cu), moi: slHien_(x.moi) }; }) }; }) };
}
/** Lượt 10 phút: gom các lần sửa, mỗi người liên quan 1 tin (đợi người sửa ngừng tay 5 phút). */
function slBao_() {
  if (demBan_('NT3.' + SL.TAB) === demBan_('SL_DA_BAO')) return;
  var ban = demBan_('NT3.' + SL.TAB); if (Date.now() - Number(ban) < 5 * 60000) return;
  var lock = LockService.getUserLock(); if (!lock.tryLock(3000)) return;
  try {
    var sh = tabMoi_('NT3', SL.TAB), v = sh.getDataRange().getValues(), cB = SL.COT.indexOf('bao'), ds = [];
    v.forEach(function (r, i) { if (!i || String(r[cB])) return; var x = {}; SL.COT.forEach(function (c, j) { x[c] = r[j]; }); if (x.viec !== 'bo_qua' && (x.trang_thai === 'ok' || x.trang_thai === 'da_hoan') && String(x.o) !== '[]') ds.push([i + 1, x]); });
    if (ds.length) { ds.forEach(function (d) { sh.getRange(d[0], cB + 1).setValue('1'); }); SpreadsheetApp.flush(); }
    var nguoi = {}, nhom = {}; // mỗi người 1 tin, gom đúng các chỗ sửa người đó cần biết
    ds.forEach(function (d) { slNguoi_(JSON.parse(d[1].o)).forEach(function (n) { (nguoi[n.id] = nguoi[n.id] || { n: n, ds: [] }).ds.push(d); }); });
    Object.keys(nguoi).forEach(function (id) { var x = nguoi[id], k = x.ds.map(function (d) { return d[0]; }).join(','); (nhom[k] = nhom[k] || { ds: x.ds, nguoi: [] }).nguoi.push(x.n); });
    Object.keys(nhom).forEach(function (k) { slGuiBao_(nhom[k].ds, nhom[k].nguoi); });
    PropertiesService.getScriptProperties().setProperty('ONE_PB_SL_DA_BAO', ban);
  } finally { lock.releaseLock(); }
}
/** Ai cần biết (anh 23/12): số gói, sổ kho → quản lý vận hành + kho Hà Nội; giá, thanh toán → kinh doanh + kế toán; số gói làm đổi tiền phiếu → thêm kế toán. */
function slNguoi_(o) {
  var hang = o.some(function (x) { return x.ten === 'so_luong' || x.ten === 'moi_cu'; }), tien = o.some(function (x) { return x.ten !== 'so_luong' && x.ten !== 'moi_cu'; }), kho = hang ? klNguoiBao_().map(function (n) { return n.id; }) : [];
  return docBang_('NT1', 'nhan_vien').filter(function (n) {
    if (n.trang_thai === 'nghi' || n.chuc_vu === 'Nghỉ việc' || n.vai === 'chu') return false; var pb = dsPB_(n);
    return kho.indexOf(n.id) >= 0 || (tien && (pb.indexOf('ke-toan') >= 0 || (!hang && (pb.indexOf('kinh-doanh') >= 0 || (n.vai === 'ql' && bo_dau_(n.khoi) === 'kinh doanh')))));
  });
}
function slGuiBao_(ds, nguoi) {
  var o = [].concat.apply([], ds.map(function (d) { return JSON.parse(d[1].o); })), kho = o.some(function (x) { return x.t === 'KhoHaNoi'; }), phieu = o.some(function (x) { return x.t === 'HoaDon'; }), gia = o.some(function (x) { return x.t === 'DanhMucSieuThi'; });
  var noi = [phieu && 'phiếu', gia && 'bảng giá', kho && 'sổ kho Hà Nội'].filter(Boolean).join(', '), cuoi = 'Sheet đã đổi. ' + (phieu ? 'Kế toán kiểm lại MISA và hóa đơn đỏ nếu đã xuất. ' : '') + 'Thấy chưa đúng thì báo người sửa.';
  tbThem_('NemThanh One', '✏️ Quản lý vừa sửa ' + ds.length + ' chỗ trên ' + noi, ds.slice(0, 15).map(function (d) { var x = d[1]; return '• ' + x.nguoi + (x.viec === 'hoan' ? ' hoàn lại' : '') + ' · ' + (ngayISO_(x.ngay) ? nhanNgay_(ngayISO_(x.ngay)) + ' · ' : '') + x.cua_hang + (x.san_pham ? ' · ' + x.san_pham : '') + ': ' + JSON.parse(x.o).map(function (y) { return SL.TEN[y.ten] + ' ' + slHien_(y.cu) + ' → ' + slHien_(y.moi); }).filter(function (s, i, a) { return a.indexOf(s) === i; }).join(', ') + '. ' + x.ly_do; }).join('\n') + (ds.length > 15 ? '\n… và ' + (ds.length - 15) + ' chỗ nữa' : '') + '\n→ ' + cuoi, 'nv', nguoi.map(function (n) { return n.id; }), nguoi.map(vcTen_).join(', '));
}
