/**
 * NỘP TIỀN CUỐI NGÀY (V-261223-19, anh 23/12/2026: "code và làm trên trang của tôi trước").
 * Người giao khai tiền của NGÀY GIAO → thủ quỹ đếm, bấm nhận → ô Tiền trong Chốt ngày: chưa nộp / chờ nhận / khớp / lệch.
 *  - Phải nộp = đơn trả ngay (tổng cả phiếu sau chiết khấu, VAT) + đơn lẻ mình thu trong ngày + nợ cũ mình khai thu. LUÔN tính lại từ vận đơn: đơn sửa sau khi nộp thì hiện phần chênh.
 *  - Chuyển khoản chỉ là "đã khai" (cột ck_tt), chưa khớp sao kê. Không ghi MISA, không ghi sổ quỹ, không đổi kiểu thu trên vận đơn, không trừ lương.
 *  - Ai dùng được: Giám đốc chọn ngay trên màn (kt_mo_quy, V-261226-24), lưu ở ONE_NOP_MO: '' chỉ Giám đốc (mặc định) | 'kt' thêm kế toán | 'het' thêm người giao, sale, kho tự khai.
 * Bảng NT5.nop_tien_one: mỗi người mỗi ngày giao 1 dòng; số cũ → mới giữ ở nhat_ky. Ảnh ở NT5.nop_tien_anh_one.
 */
var NOP = { TAB: 'nop_tien_one', ANH: 'nop_tien_anh_one', HAN: '10:00',
  COT: ['khoa', 'ngay', 'nv_id', 'ten', 'trang_thai', 'phai_nop', 'don_tra_ngay', 'don_le', 'no_cu', 'chi_tiet', 'nop_tien_mat', 'nop_chuyen_khoan', 'khach_chuyen_khoan', 'chua_thu', 'chenh_khai', 'ly_do', 'so_anh', 'nop_boi', 'nop_luc', 'nhan_tien_mat', 'nhan_chuyen_khoan', 'ly_do_nhan', 'nhan_boi', 'nhan_luc', 'ck_tt', 'ma_su_kien', 'nhat_ky'] };

var _ntMo = null;
function ntMo_() { if (_ntMo === null) _ntMo = PropertiesService.getScriptProperties().getProperty('ONE_NOP_MO') || ''; return _ntMo; }
function ntQuyen_(nv) {
  if (nv.vai === 'chu') return 'het'; if (!ntMo_()) return '';
  if (coQuyenPB_(nv, 'ke-toan') || (ntMo_() === 'het' && nv.vai === 'ql' && klVanHanh_(nv))) return 'het';
  if (ntMo_() !== 'het') return '';
  return ['giao-van', 'kinh-doanh', 'kho'].some(function (b) { return coQuyenPB_(nv, b); }) ? 'minh' : '';
}
function ntNhanDuoc_(nv, id) { return nv.vai === 'chu' || (ntMo_() && coQuyenPB_(nv, 'ke-toan') && nv.id !== id); }
function ntNV_() { return docBang_('NT1', 'nhan_vien').filter(function (n) { return n.vai !== 'chu' && n.trang_thai !== 'nghi' && n.chuc_vu !== 'Nghỉ việc' && !sgRieng_(n); }); }
function ntKhoa_(ngay, id) { return ngay + '|' + id; }

/** Tên trên chứng từ của 1 ngày → { id, ten }, đã gộp tên cũ (klTenKhac_); không khớp ai thì id 'ten:…'. */
function ntAi_(ngay) {
  var tim = ttTim_(ntNV_()), doi = klTenKhac_().filter(function (x) { return ngay >= x.tu && ngay <= x.den; });
  return function (ten) { var b = bo_dau_(ten); doi.forEach(function (x) { if (x.cu === b) ten = x.moi; }); var n = tim(ten); return { id: n ? n.id : 'ten:' + (bo_dau_(ten) || '(trong)'), ten: n ? vcTen_(n) : String(ten || '(trống)') }; };
}
/** Đơn trả ngay + đơn lẻ đã thu của 1 ngày, theo người: { nv_id hoặc 'ten:…': {id, ten, hd, dl, phan} } */
function ntDon_(ngay) {
  var nguoi = ntAi_(ngay), ra = {}, phieu = {};
  var ai = function (ten) { var n = nguoi(ten); return ra[n.id] || (ra[n.id] = { id: n.id, ten: n.ten, hd: [], dl: [], phan: [] }); };
  slHoaDon_().forEach(function (r) {
    if (ngayISO_(r.ngay) !== ngay) return; var k = String(r.inv_id || r.row_id), tt = bo_dau_(r.tinh_trang).replace(/\s+/g, '');
    var p = phieu[k] = phieu[k] || { id: k, nv: '', ch: r.cua_hang, tt: '', tien: 0, cuoi: null, anh: '' };
    if (!p.nv && r.nguoi_giao) p.nv = r.nguoi_giao; if (!p.tt && r.thanh_toan) p.tt = bo_dau_(r.thanh_toan); if (!p.anh && r.link_anh) p.anh = String(r.link_anh).slice(0, 700);
    if (r.thanh_tien_2 !== '' && r.thanh_tien_2 != null) p.cuoi = (p.cuoi || 0) + soTien_(r.thanh_tien_2);
    if (tt === 'giao' || tt === 'thuhoi') p.tien += tienHD_(r);
  });
  Object.keys(phieu).forEach(function (k) {
    var p = phieu[k], t = Math.round(p.cuoi !== null ? p.cuoi : p.tien), x = { id: k, ch: p.ch, tien: t, anh: p.anh };
    if (p.tt.indexOf('da thanh') === 0) { if (t) ai(p.nv).hd.push(x); } else if (p.tt.indexOf('mot phan') === 0) ai(p.nv).phan.push(x);
  });
  docBangSheet_('NT4', DL.TAB).forEach(function (r) { // tiền đơn lẻ tính vào ngày thu; thu ngay lúc nhập thì theo ngày của đơn
    if (r.trang_thai !== 'ok' || !r.thu_ai) return; var d = String(r.thu_luc) === String(r.tao_luc) ? ngayISO_(r.ngay) : String(r.thu_luc).slice(0, 10), t = soTien_(r.tong);
    if (d === ngay && t) ai(r.thu_ai).dl.push({ id: r.ma, ch: 'Đơn lẻ · ' + r.ten_khach, tien: t, kieu: r.thanh_toan === DL.KIEU.ck ? 'ck' : 'tm' });
  });
  return ra;
}
function ntTong_(a) { return a.reduce(function (s, x) { return s + x.tien; }, 0); }
function ntDoc_(r) { // 1 dòng đã nộp → số để app hiện
  var so = function (c) { return r[c] === '' || r[c] == null ? null : soTien_(r[c]); }, js = function (s) { try { return JSON.parse(s || '[]'); } catch (e) { return []; } };
  return { tt: r.trang_thai, phai: so('phai_nop'), ct: js(r.chi_tiet), tm: so('nop_tien_mat') || 0, ck: so('nop_chuyen_khoan') || 0, kh: so('khach_chuyen_khoan') || 0, chua: so('chua_thu') || 0, ly: r.ly_do, anh: Number(r.so_anh) || 0, boi: r.nop_boi, luc: r.nop_luc, ntm: so('nhan_tien_mat'), nck: so('nhan_chuyen_khoan'), nly: r.ly_do_nhan, nboi: r.nhan_boi, nluc: r.nhan_luc, nk: js(r.nhat_ky) };
}
/** Hạn nộp: trước NOP.HAN sáng hôm sau, Chủ nhật thì sang thứ Hai. */
function ntTre_(ngay) { var d = ngayCong_(ngay, 1); if (new Date(d + 'T00:00:00').getDay() === 0) d = ngayCong_(d, 1); return bayGio_().slice(0, 16) > d + 'T' + NOP.HAN; }
/** Trạng thái của 1 người 1 ngày: khong | chua | cho | khop | lech. lech = đã nộp / đã nhận − phải nộp hiện tại. */
function ntTinh_(o, r, ngay) {
  var b = r && r.trang_thai !== 'huy' ? ntDoc_(r) : null, no = b ? b.ct.filter(function (x) { return x.l === 'no'; }) : [], phai = ntTong_(o.hd) + ntTong_(o.dl) + ntTong_(no), k = { id: o.id, ten: o.ten, hd: o.hd, dl: o.dl, phan: o.phan, phai: phai, ban: b, doi: [] };
  if (!b) { k.tt = phai ? 'chua' : 'khong'; k.lech = 0; k.tre = !!phai && ntTre_(ngay); return k; }
  var nay = {}, cu = {}; o.hd.concat(o.dl).forEach(function (x) { nay[x.id] = x; }); b.ct.forEach(function (x) { if (x.l !== 'no') cu[x.id] = x; });
  Object.keys(Object.assign({}, cu, nay)).forEach(function (i) { var a = cu[i] ? cu[i].tien : 0, c = nay[i] ? nay[i].tien : 0; if (a !== c) k.doi.push({ ch: (nay[i] || cu[i]).ch, cu: a, moi: c }); });
  var nhan = b.tt === 'da_nhan'; k.lech = (nhan ? b.ntm + b.nck : b.tm + b.ck + b.kh) - phai; k.tt = !nhan ? 'cho' : k.lech ? 'lech' : 'khop'; return k;
}
function ntBang_(ngay) { var m = {}; docBangSheet_('NT5', NOP.TAB).forEach(function (r) { if (ngayISO_(r.ngay) === ngay) m[r.nv_id] = r; }); return m; }
function ntNgay_(x) { var d = ngayISO_(x) || homNay_(); if (d > homNay_() || d < cnDau_()) throw slLoi_('Chỉ xem được từ ' + nhanNgay_(cnDau_()) + ' tới hôm nay.'); return d; }
/** p.ngay */
function ntXem_(nv, p) {
  var q = ntQuyen_(nv); if (!q) return { ok: false, loi: 'Không có quyền.' };
  try { var ngay = ntNgay_(p.ngay); } catch (e) { return { ok: false, loi: e.message }; }
  var D = ntDon_(ngay), B = ntBang_(ngay), ds = [];
  Object.keys(B).forEach(function (id) { if (!D[id] && B[id].trang_thai !== 'huy') D[id] = { id: id, ten: B[id].ten, hd: [], dl: [], phan: [] }; }); // đơn đã đổi hết nhưng đã nộp tiền
  var sq = nv.vai === 'chu' ? sqNgay_(ngay) : null; if (sq) Object.keys(sq.nguoi).forEach(function (id) { if (!D[id]) D[id] = { id: id, ten: sq.nguoi[id].ten, hd: [], dl: [], phan: [] }; }); // có trong sổ quỹ mà không có đơn trả ngay
  if (q === 'minh') { var t = D[nv.id]; D = {}; D[nv.id] = t || { id: nv.id, ten: vcTen_(nv), hd: [], dl: [], phan: [] }; }
  Object.keys(D).forEach(function (id) { var k = ntTinh_(D[id], B[id], ngay); k.nhan = !!k.ban && ntNhanDuoc_(nv, id); k.nop = id.indexOf('ten:') !== 0 && (id === nv.id || ntNhanDuoc_(nv, id)); if (sq) k.sq = sqSo_(k, sq); ds.push(k); });
  ds.sort(function (a, b) { return a.ten < b.ten ? -1 : 1; });
  return { ok: true, ngay: ngay, nay: homNay_(), dau: cnDau_(), het: q === 'het', mo: ntMo_(), han: NOP.HAN, ds: ds, sq: sq ? { anh: sq.anh, co: sq.co } : null, nguoi: nv.vai === 'chu' ? ntNV_().map(function (n) { return { id: n.id, ten: vcTen_(n) }; }).sort(function (a, b) { return a.ten < b.ten ? -1 : 1; }) : [] };
}

/* ---------- GHI ---------- */
function ntTien_(x, ten) { var n = Number(x); if (x === '' || x == null || !isFinite(n) || n < 0 || n !== Math.floor(n) || n > 500000000) throw slLoi_(ten + ' chưa đúng.'); return n; }
function ntChu_(x, dai) { return dlAnToan_(String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, dai)); }
function ntTab_(ten, cot) { var sh = tabMoi_('NT5', ten); if (sh.getLastRow() === 0) { sh.getRange(1, 1, sh.getMaxRows(), cot.length).setNumberFormat('@'); sh.appendRow(cot); } return sh; }
function ntTim_(khoa) { var sh = ntTab_(NOP.TAB, NOP.COT), v = sh.getDataRange().getValues(); for (var h = v.length - 1; h > 0; h--) if (String(v[h][0]) === khoa) { var r = {}; NOP.COT.forEach(function (c, i) { r[c] = giaTri_(v[h][i]); }); return { sh: sh, h: h + 1, r: r }; } return { sh: sh, h: v.length + 1, r: null }; }
function ntLuu_(t, r, nk) {
  var ds = []; try { ds = JSON.parse(r.nhat_ky || '[]'); } catch (e) {} ds.push(nk); r.nhat_ky = JSON.stringify(ds.slice(-40));
  if (t.h > t.sh.getMaxRows()) t.sh.insertRowsAfter(t.sh.getMaxRows(), 200);
  t.sh.getRange(t.h, 1, 1, NOP.COT.length).setNumberFormat('@').setValues([NOP.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); })]); SpreadsheetApp.flush(); demMoi_('NT5.' + NOP.TAB);
}
/** Người giao nộp (Giám đốc, kế toán khai thay được). p: ngay, nv_id, ma_su_kien, phai_don (tổng đơn app đang hiện), kieu {id: tm|ck|chua}, no [{ch,tien,kieu}], tm, ck, ly_do, anh [..] */
function ntNop_(nv, p) {
  if (!ntQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var ngay = ntNgay_(p.ngay), id = String(p.nv_id || nv.id), msk = String(p.ma_su_kien || '').slice(0, 40), ng = ntNV_().filter(function (n) { return n.id === id; })[0];
    if (!ng || (id !== nv.id && !ntNhanDuoc_(nv, id))) throw slLoi_('Chỉ nộp được tiền của mình.'); if (msk.length < 6) throw slLoi_('Mở lại màn rồi nộp.');
    var t = ntTim_(ntKhoa_(ngay, id)), cu = t.r; if (cu && cu.ma_su_kien === msk) return { ok: true, lap_lai: true }; if (cu && cu.trang_thai === 'da_nhan') throw slLoi_('Đã nhận tiền ngày này rồi. Cần sửa thì nhờ người nhận tiền.');
    var o = ntDon_(ngay)[id] || { hd: [], dl: [] }, hd = ntTong_(o.hd), dl = ntTong_(o.dl); if (Number(p.phai_don) !== hd + dl) throw slLoi_('Đơn vừa đổi số. Tải lại màn rồi nộp.');
    var K = p.kieu || {}, tong = { tm: 0, ck: 0, chua: 0 }, ct = o.hd.map(function (x) { var k = K[x.id] || 'tm'; if (!(k in tong)) throw slLoi_('Chọn cách thu của ' + x.ch + '.'); tong[k] += x.tien; return { l: 'hd', id: x.id, ch: x.ch, tien: x.tien, kieu: k }; });
    o.dl.forEach(function (x) { tong[x.kieu] += x.tien; ct.push({ l: 'dl', id: x.id, ch: x.ch, tien: x.tien, kieu: x.kieu }); });
    var no = Array.isArray(p.no) ? p.no : []; if (no.length > 30) throw slLoi_('Quá nhiều dòng nợ cũ.'); var tNo = 0;
    no.forEach(function (x) { var ch = ntChu_(x.ch, 80), ti = ntTien_(x.tien, 'Số tiền nợ cũ'); if (!ch || !ti) throw slLoi_('Nợ cũ: ghi cửa hàng và số tiền.'); if (x.kieu !== 'tm' && x.kieu !== 'ck') throw slLoi_('Nợ cũ: chọn cách thu.'); tong[x.kieu] += ti; tNo += ti; ct.push({ l: 'no', id: '', ch: ch, tien: ti, kieu: x.kieu }); });
    var tm = ntTien_(p.tm, 'Tiền mặt'), ck = ntTien_(p.ck, 'Chuyển khoản'), phai = hd + dl + tNo; if (!ct.length) throw slLoi_('Ngày này không có tiền phải nộp.');
    var chenh = tm + ck - tong.tm, ly = ntChu_(p.ly_do, 300); if (chenh && ly.length < 5) throw slLoi_((chenh < 0 ? 'Đang thiếu ' : 'Đang thừa ') + slSo_(Math.abs(chenh)) + ' đ. Ghi lý do (từ 5 chữ).');
    var anh = (Array.isArray(p.anh) ? p.anh : []).slice(0, 3); anh.forEach(function (a) { if (!/^data:image\/jpeg;base64,/.test(a) || a.length > CC.ANH_TOI_DA) throw slLoi_('Ảnh chưa đọc được, chọn lại ảnh.'); });
    var giu = !anh.length && cu && cu.trang_thai !== 'huy' ? Number(cu.so_anh) || 0 : 0; if (ck && !anh.length && !giu) throw slLoi_('Thêm ảnh chuyển khoản.');
    var s = JSON.stringify(ct); if (s.length > 45000) throw slLoi_('Quá nhiều dòng trong một ngày.');
    if (anh.length) { var sa = ntTab_(NOP.ANH, ['khoa', 'ma_su_kien', 'stt', 'luc', 'anh']); anh.forEach(function (a, i) { sa.appendRow([ntKhoa_(ngay, id), msk, i + 1, bayGio_(), a]); }); }
    var luc = bayGio_(), r = { khoa: ntKhoa_(ngay, id), ngay: ngay, nv_id: id, ten: vcTen_(ng), trang_thai: 'cho_nhan', phai_nop: phai, don_tra_ngay: hd, don_le: dl, no_cu: tNo, chi_tiet: s, nop_tien_mat: tm, nop_chuyen_khoan: ck, khach_chuyen_khoan: tong.ck, chua_thu: tong.chua, chenh_khai: chenh, ly_do: ly, so_anh: anh.length || giu, nop_boi: vcTen_(nv), nop_luc: luc, ck_tt: ck + tong.ck ? 'đã khai' : '', ma_su_kien: msk, nhat_ky: cu ? cu.nhat_ky : '' };
    ntLuu_(t, r, { luc: luc, ai: vcTen_(nv), viec: cu && cu.trang_thai !== 'huy' ? 'nộp lại' : 'nộp', tm: tm, ck: ck + tong.ck, ly: ly });
    nhatKy_(nv.id, 'nop_tien', 'NT5.' + NOP.TAB, r.khoa, null, { tm: tm, ck: ck, khach_ck: tong.ck });
    if (ntMo_()) try { var kt = docBang_('NT1', 'nhan_vien').filter(function (n) { return n.trang_thai !== 'nghi' && n.vai !== 'chu' && ntNhanDuoc_(n, id); }); if (kt.length) tbThem_(vcTen_(nv), '💵 ' + r.ten + ' đã nộp tiền ngày ' + nhanNgay_(ngay), 'Mở mục Nộp tiền để đếm và nhận.', 'nv', kt.map(function (n) { return n.id; }), kt.map(vcTen_).join(', '), 'nop_tien'); } catch (e) {}
    return { ok: true };
  });
}
/** Thủ quỹ nhận, hoặc sửa số đã nhận. p: ngay, nv_id, nop_luc (đúng lượt đang xem), tm, ck, ly_do, ma_su_kien */
function ntNhan_(nv, p) {
  var id = String(p.nv_id || ''); if (!ntNhanDuoc_(nv, id)) return { ok: false, loi: 'Bạn không nhận được khoản này.' };
  return dlKhoa_(function () {
    var ngay = ntNgay_(p.ngay), t = ntTim_(ntKhoa_(ngay, id)), r = t.r; if (!r || r.trang_thai === 'huy') throw slLoi_('Người này chưa nộp.'); if (String(p.nop_luc) !== String(r.nop_luc) || String(p.nhan_luc || '') !== String(r.nhan_luc || '')) throw slLoi_('Số vừa đổi. Tải lại màn rồi nhận.');
    var tm = ntTien_(p.tm, 'Tiền mặt'), ck = ntTien_(p.ck, 'Chuyển khoản'), ly = ntChu_(p.ly_do, 300), sua = r.trang_thai === 'da_nhan', khai = { tm: soTien_(r.nop_tien_mat), ck: soTien_(r.nop_chuyen_khoan) + soTien_(r.khach_chuyen_khoan) };
    if ((sua || tm !== khai.tm || ck !== khai.ck) && ly.length < 5) throw slLoi_(sua ? 'Ghi lý do sửa số đã nhận (từ 5 chữ).' : 'Khác số người giao khai. Ghi lý do (từ 5 chữ).');
    var luc = bayGio_(), nk = { luc: luc, ai: vcTen_(nv), viec: sua ? 'sửa số nhận' : 'nhận', tm: tm, ck: ck, ly: ly }; if (sua) nk.cu = [soTien_(r.nhan_tien_mat), soTien_(r.nhan_chuyen_khoan)];
    r.trang_thai = 'da_nhan'; r.nhan_tien_mat = tm; r.nhan_chuyen_khoan = ck; r.ly_do_nhan = ly; r.nhan_boi = vcTen_(nv); r.nhan_luc = luc; ntLuu_(t, r, nk);
    nhatKy_(nv.id, 'nhan_tien', 'NT5.' + NOP.TAB, r.khoa, nk.cu || null, { tm: tm, ck: ck });
    if (ntMo_() === 'het' && id !== nv.id) try { tbThem_(vcTen_(nv), '💵 Đã nhận tiền ngày ' + nhanNgay_(ngay) + (tm !== khai.tm || ck !== khai.ck ? ', khác số bạn khai' : ''), 'Mở mục Nộp tiền để xem.', 'nv', [id], r.ten, 'nop_tien'); } catch (e) {}
    return { ok: true };
  });
}
/** Giám đốc hủy lượt nộp (nhập thử, nhầm người). Dòng vẫn còn, trạng thái 'huy'. */
function ntHuy_(nv, p) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Giám đốc hủy được.' };
  return dlKhoa_(function () {
    var t = ntTim_(ntKhoa_(ntNgay_(p.ngay), String(p.nv_id || ''))), r = t.r, ly = ntChu_(p.ly_do, 300); if (!r || r.trang_thai === 'huy') throw slLoi_('Không có lượt nộp để hủy.'); if (ly.length < 5) throw slLoi_('Ghi lý do hủy (từ 5 chữ).');
    var luc = bayGio_(); ['nhan_tien_mat', 'nhan_chuyen_khoan', 'ly_do_nhan', 'nhan_boi', 'nhan_luc', 'ma_su_kien'].forEach(function (c) { r[c] = ''; }); r.trang_thai = 'huy';
    ntLuu_(t, r, { luc: luc, ai: vcTen_(nv), viec: 'hủy', ly: ly }); nhatKy_(nv.id, 'huy_nop_tien', 'NT5.' + NOP.TAB, r.khoa); return { ok: true };
  });
}
function ntAnh_(nv, p) {
  var q = ntQuyen_(nv), id = String(p.nv_id || ''); if (!q || (q === 'minh' && id !== nv.id)) return { ok: false, loi: 'Không có quyền.' };
  var a = docBangSheet_('NT5', NOP.ANH).filter(function (r) { return r.khoa === ntKhoa_(String(p.ngay), id); }), cuoi = a.length ? a[a.length - 1].ma_su_kien : '';
  return { ok: true, anh: a.filter(function (r) { return r.ma_su_kien === cuoi; }).map(function (r) { return r.anh; }) };
}
