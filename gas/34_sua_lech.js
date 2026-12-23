/**
 * SỬA CHỖ LỆCH NGAY TRÊN APP (anh OK code 23/12/2026, V-261223-10) — đợt 1: kiểu thu tiền, đơn giá phiếu, bảng giá.
 * "Ai sửa phải lưu đúng tên người đó. Sửa app đồng nghĩa sửa trên Sheet": ghi thẳng đúng ô ở Sheet gốc (HoaDon / DanhMucSieuThi),
 * đọc lại thấy đúng mới báo xong; mỗi lần sửa 1 dòng nhật ký NT3.sua_lech_one (tên từ tài khoản đăng nhập) + ghi chú trên ô.
 * Chỉ Chủ / quản lý có phòng Điều hành VÀ đã tự đặt PIN riêng. Không tạo dòng quỹ, không đụng MISA / hóa đơn đỏ (kế toán nhận tin).
 */
var SL = { TAB: 'sua_lech_one', COT: ['ma', 'luc', 'nv_id', 'nguoi', 'viec', 'ngay', 'inv_id', 'khoa', 'cua_hang', 'san_pham', 'ly_do', 'o', 'trang_thai', 'hoan_ma', 'bao'],
  TEN: { thanh_toan: 'Thanh toán', don_gia: 'Đơn giá', thanh_tien: 'Thành tiền', ck_tien: 'Chiết khấu', vat_tien: 'VAT', thanh_tien_2: 'Tổng phiếu', gia: 'Giá trong bảng giá' }, THU: { da: 'Da thanh toan', chua: 'Chua thanh toan' } };
function slLoi_(s) { var e = new Error(s); e.sl = 1; return e; }
/** 'ok' = được sửa; 'pin' = đúng quyền nhưng chưa đặt PIN riêng; '' = không có quyền. */
function slDuoc_(nv) {
  if (nv._xem_thay || (nv.vai !== 'chu' && nv.vai !== 'ql') || !coQuyenPB_(nv, 'dieu-hanh')) return '';
  return docND_().some(function (r) { return r.nv_id === nv.id && String(r.tu_doi) === 'true'; }) ? 'ok' : 'pin';
}
function slBang_(giu) { return docBangSheet_('NT3', SL.TAB).filter(function (r) { return giu || r.trang_thai === 'ok' || r.trang_thai === 'da_hoan'; }); }
function slSo_(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function slHien_(x) { return x === '' || x == null ? '(trống)' : x === SL.THU.da ? 'Đã thu' : x === SL.THU.chua ? 'Chưa thu' : typeof x === 'number' ? slSo_(x) : String(x); }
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
function slTT_(v) { return bo_dau_(v.tinh_trang).replace(/\s+/g, ''); }

/* ---------- Tính sẽ đổi những ô nào. Mỗi ô: { t: tab, h: hàng, c: số cột, k: khóa dòng, kc: cột khóa, ten, cu, moi } ---------- */
function slKeHoach_(p) {
  var kq = { viec: p.viec, ngay: '', inv_id: '', khoa: '', cua_hang: '', san_pham: '', o: [], canh: [] }, P, them;
  var o = function (d, ten, moi) { if (!slBang2_(d.v[ten], moi)) kq.o.push({ t: 'HoaDon', h: d.hang, c: P.cot[ten], k: String(d.v.row_id), kc: P.cot.row_id, ten: ten, cu: d.v[ten], moi: moi }); };
  if (p.viec === 'thu' || p.viec === 'gia') {
    P = slPhieu_(String(p.inv_id || '')); var d0 = P.ds[0];
    kq.inv_id = String(p.inv_id); kq.ngay = ngayISO_(d0.v.ngay); kq.cua_hang = String(d0.v.cua_hang); kq.khoa = kq.inv_id;
    if (kq.ngay.slice(0, 7) < homNay_().slice(0, 7)) kq.canh.push('Phiếu thuộc tháng trước: lương, công nợ tháng đó có thể đã chốt.');
  }
  if (p.viec === 'thu') {
    var moi = SL.THU[p.thu]; if (!moi) throw slLoi_('Chọn Đã thu hoặc Chưa thu.');
    var co = P.ds.filter(function (d) { return String(d.v.thanh_toan || '').trim(); }); (co.length ? co : [d0]).forEach(function (d) { o(d, 'thanh_toan', moi); });
    if (!kq.o.length) throw slLoi_('Trên Sheet phiếu này đã là "' + slHien_(moi) + '".');
    kq.canh.push(p.thu === 'da' ? 'Phiếu sẽ ra khỏi công nợ. App không tự ghi khoản thu vào sổ quỹ.' : 'Tiền phiếu này sẽ tính vào công nợ của cửa hàng.');
  } else if (p.viec === 'gia') {
    var gia = Math.round(Number(p.gia)); if (!(gia >= 1000 && gia <= 5000000)) throw slLoi_('Đơn giá phải từ 1.000 tới 5.000.000 đ.');
    var d = P.ds.filter(function (x) { return String(x.v.row_id) === String(p.row_id); })[0]; if (!d) throw slLoi_('Không thấy dòng hàng này trên Sheet.');
    var sl = soTien_(d.v.so_luong); if (slTT_(d.v) !== 'giao' || !(sl > 0)) throw slLoi_('Chỉ sửa giá dòng hàng giao có số lượng.');
    kq.khoa = String(d.v.row_id); kq.san_pham = String(d.v.san_pham);
    var laGiao = function (x) { return slTT_(x.v) === 'giao'; }, tien = Math.round(sl * gia), cu = 0, ms = 0;
    P.ds.filter(laGiao).forEach(function (x) { var t = soTien_(x.v.thanh_tien); cu += t; ms += x === d ? tien : t; });
    o(d, 'don_gia', gia); o(d, 'thanh_tien', tien); if (!kq.o.length) throw slLoi_('Giá trên Sheet đã là ' + slSo_(gia) + ' đ.');
    // tổng phiếu nằm ở dòng đầu; chỉ tính lại khi số cũ khớp công thức, không đoán trên tổng do người gõ tay
    var a = d0.v, coCuoi = a.thanh_tien_2 !== '' && a.thanh_tien_2 != null, ck = soTien_(a.ck_tien), cp = soTien_(a.ck_phan_tram), vat = soTien_(a.vat_tien), vp = soTien_(a.vat_phan_tram), tay = 'Tổng phiếu này được gõ tay, không khớp tiền hàng nên app không tính lại. Sửa trên Sheet.';
    if (slTT_(a) === 'thuhoi' || P.ds.some(function (x) { return x !== d0 && slTT_(x.v) !== 'thuhoi' && (soTien_(x.v.thanh_tien_2) || soTien_(x.v.vat_tien) || soTien_(x.v.ck_tien)); })) throw slLoi_(tay);
    if (!coCuoi && (vat || ck)) throw slLoi_(tay);
    if (coCuoi) {
      if (Math.abs(soTien_(a.thanh_tien_2) - (cu - ck + vat)) > 5) throw slLoi_(tay);
      var ck2 = ck; if (ck && cp) { if (Math.abs(ck - cu * cp / 100) > 5) throw slLoi_(tay); ck2 = Math.round(ms * cp / 100); }
      var vat2 = vat; if (vat) { if (!vp || Math.abs(vat - (cu - ck) * vp / 100) > 5) throw slLoi_(tay); vat2 = Math.round((ms - ck2) * vp / 100); }
      if (ck2 !== ck) o(d0, 'ck_tien', ck2); if (vat2 !== vat) o(d0, 'vat_tien', vat2); o(d0, 'thanh_tien_2', ms - ck2 + vat2);
    }
    if (P.ds.some(function (x) { return bo_dau_(x.v.thanh_toan).indexOf('da thanh') === 0; })) kq.canh.push('Phiếu ghi đã thu tiền: tiền thật đã thu không đổi theo, cần xử lý phần chênh.');
  } else if (p.viec === 'bang_gia') {
    var g = Math.round(Number(p.gia)); if (!(g >= 1000 && g <= 5000000)) throw slLoi_('Giá phải từ 1.000 tới 5.000.000 đ.');
    var G = slOGia_(String(p.cua_hang || ''), String(p.san_pham || '')); kq.cua_hang = String(G.ten); kq.san_pham = String(p.san_pham); kq.khoa = kq.cua_hang + '|' + kq.san_pham;
    if (slBang2_(G.v, g)) throw slLoi_('Bảng giá đã là ' + slSo_(g) + ' đ.');
    kq.o.push({ t: 'DanhMucSieuThi', h: G.hang, c: G.cot, k: String(G.ten), kc: G.cCH, ten: 'gia', cu: G.v, moi: g });
    kq.canh.push('Phiếu giao sau này của cửa hàng dùng giá mới. Phiếu đã nhập giữ giá cũ.');
  } else if (p.viec === 'bo_qua') {
    var m = String(p.khoa || '').split('|'), r = docBang_('NT3', 'hoa_don_gan_day').filter(function (x) { return m[0] === 'gia' ? x.row_id === m[1] : m[0] === 'thu' && x.inv_id === m[1]; })[0];
    if (!r) throw slLoi_('Không thấy phiếu này.');
    kq.khoa = m[0] + '|' + m[1]; kq.ngay = ngayISO_(r.ngay); kq.inv_id = r.inv_id; kq.cua_hang = r.cua_hang; kq.san_pham = m[0] === 'gia' ? r.san_pham : '';
    if (slBang_().some(function (x) { return x.viec === 'bo_qua' && x.trang_thai === 'ok' && x.khoa === kq.khoa; })) throw slLoi_('Dòng này đã được bỏ qua.');
  } else if (p.viec === 'hoan') {
    var L = slBang_().filter(function (x) { return x.ma === p.ma; })[0]; if (!L || L.viec === 'hoan') throw slLoi_('Không thấy lần sửa này.');
    if (L.trang_thai !== 'ok') throw slLoi_('Lần sửa này đã được hoàn lại.');
    ['ngay', 'inv_id', 'khoa', 'cua_hang', 'san_pham'].forEach(function (c) { kq[c] = String(L[c] || ''); }); kq.hoan_ma = L.ma;
    var cuO = JSON.parse(L.o || '[]'), sai = slLoi_('Ô này đã được sửa tiếp sau đó nên không hoàn lại được. Sửa số mới thay vì hoàn.');
    if (cuO.length && cuO[0].t === 'HoaDon') { P = slPhieu_(kq.inv_id); cuO.forEach(function (x) { var dd = P.ds.filter(function (y) { return String(y.v.row_id) === x.k; })[0]; if (!dd || !slBang2_(dd.v[x.ten], x.moi)) throw sai; o(dd, x.ten, x.cu); }); }
    else if (cuO.length) { them = slOGia_(kq.cua_hang, kq.san_pham); if (!slBang2_(them.v, cuO[0].moi)) throw sai; kq.o.push({ t: 'DanhMucSieuThi', h: them.hang, c: them.cot, k: String(them.ten), kc: them.cCH, ten: 'gia', cu: them.v, moi: cuO[0].cu }); }
  } else throw slLoi_('Lệnh sai.');
  kq.o.forEach(function (x) { if (x.cu instanceof Date) throw slLoi_('Ô này đang chứa ngày tháng. Sửa trên Sheet.'); if (soCu_('VDS').getSheetByName(x.t).getRange(x.h, x.c).getFormula()) throw slLoi_('Ô "' + SL.TEN[x.ten] + '" đang là công thức. Sửa trên Sheet.'); });
  if (p.viec !== 'bo_qua' && kq.o.length) kq.canh.push('MISA và hóa đơn đỏ không tự đổi, app sẽ báo kế toán.');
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
    var k = slKeHoach_(p); if (p.viec !== 'bo_qua' && k.dau !== p.dau) return { ok: false, doi: true, loi: 'Số trên Sheet vừa thay đổi. Xem lại rồi bấm sửa.' };
    return slGhi_(nv, k, ly);
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
  finally { if (lock) lock.releaseLock(); }
}
function slGhi_(nv, k, ly) {
  var luc = bayGio_(), ten = vcTen_(nv), ma = 'SL' + luc.replace(/\D/g, '').slice(2) + Math.floor(Math.random() * 90 + 10), sh = tabMoi_('NT3', SL.TAB), ss = soCu_('VDS');
  if (sh.getLastRow() === 0) { sh.appendRow(SL.COT); sh.getRange(1, 1, sh.getMaxRows(), SL.COT.length).setNumberFormat('@'); }
  var dong = { ma: ma, luc: luc, nv_id: nv.id, nguoi: ten, viec: k.viec, ngay: k.ngay, inv_id: k.inv_id, khoa: k.khoa, cua_hang: k.cua_hang, san_pham: k.san_pham, ly_do: ly, o: JSON.stringify(k.o), trang_thai: 'dang_ghi', hoan_ma: k.hoan_ma || '', bao: '' };
  sh.appendRow(SL.COT.map(function (c) { return dong[c]; })); SpreadsheetApp.flush(); // ghi nhật ký TRƯỚC: ghi Sheet gốc giữa chừng mà đứt thì vẫn biết ai, sửa gì
  var tt = function (m, s) { var v = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(); for (var i = v.length - 1; i > 0; i--) if (String(v[i][0]) === m) { sh.getRange(i + 1, SL.COT.indexOf('trang_thai') + 1).setValue(s); return; } };
  var khoaDung = function (x) { return String(ss.getSheetByName(x.t).getRange(x.h, x.kc).getValue()) === x.k; };
  if (!k.o.every(khoaDung)) { tt(ma, 'loi'); throw slLoi_('Sheet vừa đổi dòng, chưa sửa gì. Bấm lại.'); }
  k.o.forEach(function (x) { ss.getSheetByName(x.t).getRange(x.h, x.c).setValue(x.moi); }); SpreadsheetApp.flush();
  var hong = k.o.filter(function (x) { return !khoaDung(x) || !slBang2_(ss.getSheetByName(x.t).getRange(x.h, x.c).getValue(), x.moi); });
  if (hong.length) { tt(ma, 'loi'); demMoi_('NT3.' + SL.TAB); throw slLoi_('Ghi chưa chắc đúng ở ô ' + hong.map(function (x) { return x.t + ' dòng ' + x.h + ' (' + SL.TEN[x.ten] + ', số cũ ' + slHien_(x.cu) + ')'; }).join(', ') + '. Mở Sheet kiểm tra lại.'); }
  tt(ma, 'ok'); if (k.hoan_ma) tt(k.hoan_ma, 'da_hoan');
  SpreadsheetApp.flush(); demMoi_('NT3.' + SL.TAB);
  try { k.o.forEach(function (x) { var r = ss.getSheetByName(x.t).getRange(x.h, x.c), cu = r.getNote(); r.setNote((cu ? cu + '\n' : '') + ten + (k.hoan_ma ? ' hoàn lại ' : ' sửa ') + luc.slice(8, 10) + '/' + luc.slice(5, 7) + ' ' + luc.slice(11, 16) + ': ' + slHien_(x.cu) + ' → ' + slHien_(x.moi) + '. Lý do: ' + ly); }); } catch (e) {} // số đã vào, nhật ký đã có; hỏng ghi chú thì thôi
  return { ok: true, ma: ma };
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
function slNguon_() { var bo = {}; slBang_().forEach(function (r) { if (r.viec === 'bo_qua' && r.trang_thai === 'ok') bo[r.khoa] = 1; }); return { gia: slMoi_('DanhMucSieuThi', 'NT1.bang_gia'), bo: bo }; }

function slNhatKy_(nv) {
  var q = slDuoc_(nv); if (!q) return { ok: false, loi: 'Không có quyền.' };
  return { ok: true, sua: q, ds: slBang_(true).reverse().slice(0, 300).map(function (r) {
    return { ma: r.ma, luc: String(r.luc).replace('T', ' ').slice(0, 16), nguoi: r.nguoi, viec: r.viec, ngay: ngayISO_(r.ngay), ch: r.cua_hang, sp: r.san_pham, ly: r.ly_do, tt: r.trang_thai,
      o: JSON.parse(r.o || '[]').map(function (x) { return { ten: SL.TEN[x.ten], cu: slHien_(x.cu), moi: slHien_(x.moi) }; }) }; }) };
}
/** Lượt 10 phút: gom các lần sửa thành 1 tin cho kế toán (đợi người sửa ngừng tay 5 phút). */
function slBao_() {
  if (demBan_('NT3.' + SL.TAB) === demBan_('SL_DA_BAO')) return;
  var ban = demBan_('NT3.' + SL.TAB); if (Date.now() - Number(ban) < 5 * 60000) return;
  var lock = LockService.getUserLock(); if (!lock.tryLock(3000)) return;
  try {
    var sh = tabMoi_('NT3', SL.TAB), v = sh.getDataRange().getValues(), cB = SL.COT.indexOf('bao'), ds = [];
    v.forEach(function (r, i) { if (!i || String(r[cB])) return; var x = {}; SL.COT.forEach(function (c, j) { x[c] = r[j]; }); if (x.viec !== 'bo_qua' && (x.trang_thai === 'ok' || x.trang_thai === 'da_hoan') && String(x.o) !== '[]') ds.push([i + 1, x]); });
    var kt = docBang_('NT1', 'nhan_vien').filter(function (n) { return n.trang_thai !== 'nghi' && dsPB_(n).indexOf('ke-toan') >= 0 && n.vai !== 'chu'; });
    if (ds.length && kt.length) {
      ds.forEach(function (d) { sh.getRange(d[0], cB + 1).setValue('1'); }); SpreadsheetApp.flush();
      tbThem_('NemThanh One', '✏️ Quản lý vừa sửa ' + ds.length + ' chỗ trên phiếu / bảng giá', ds.slice(0, 15).map(function (d) { var x = d[1]; return '• ' + x.nguoi + (x.viec === 'hoan' ? ' hoàn lại' : '') + ' · ' + (ngayISO_(x.ngay) ? nhanNgay_(ngayISO_(x.ngay)) + ' · ' : '') + x.cua_hang + (x.san_pham ? ' · ' + x.san_pham : '') + ': ' + JSON.parse(x.o).map(function (y) { return SL.TEN[y.ten] + ' ' + slHien_(y.cu) + ' → ' + slHien_(y.moi); }).filter(function (s, i, a) { return a.indexOf(s) === i; }).join(', ') + '. ' + x.ly_do; }).join('\n') + (ds.length > 15 ? '\n… và ' + (ds.length - 15) + ' chỗ nữa' : '') + '\n→ Sheet đã đổi. Kiểm lại MISA và hóa đơn đỏ nếu đã xuất.', 'nv', kt.map(function (n) { return n.id; }), kt.map(vcTen_).join(', '));
    }
    PropertiesService.getScriptProperties().setProperty('ONE_PB_SL_DA_BAO', ban);
  } finally { lock.releaseLock(); }
}
