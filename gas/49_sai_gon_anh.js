/**
 * SÀI GÒN NHẬP BẰNG ẢNH (V-261229-SG1, anh OK code 29/12/2026). Nhân viên chỉ chụp → máy đọc ảnh → người kiểm bấm "Đúng, ghi sổ" → lúc đó mới vào sổ.
 *  - Tab anh_cho (NT9): mỗi lượt gửi (tối đa 3 ảnh) = 1 dòng = 1 phiếu. cho_doc → cho_kiem → xong; chup_lai (có lý do) → gửi lại; huy.
 *  - Ghi sổ đi qua đúng hàm có sẵn của 40_sai_gon.js, dưới tên NGƯỜI CHỤP (tiền đang giữ tính theo người) và giờ CHỤP (tồn kho tính theo giờ); nhật ký kèm tên người kiểm.
 *  - Tab chi: chi phí phát sinh. nguon 'giu' = lấy từ tiền bán đang giữ (trừ vào số phải nộp), 'rieng' = tự bỏ tiền, công ty trả lại.
 *  - Máy đọc (may-doc-sai-gon/, chạy trên máy anh) gọi 'sg_may' bằng khóa riêng: chỉ lấy ảnh chờ đọc và trả kết quả, không ghi được sổ nào khác.
 */
SG.COT.anh_cho = ['ma', 'loai', 'phu', 'ghi_chu', 'anh', 'nv_id', 'nguoi', 'luc', 'trang_thai', 'doc', 'doc_luc', 'ly_do', 'ma_phieu', 'xl_nguoi', 'xl_luc', 'ma_su_kien', 'nhat_ky', 'may_sai'];
SG.COT.chi = ['ma', 'ngay', 'loai', 'noi_dung', 'tien', 'nguon', 'anh', 'nv_id', 'nguoi', 'luc', 'trang_thai', 'tra_boi', 'tra_luc', 'ma_su_kien', 'nhat_ky'];
var SGA = { CHO: ['cho_doc', 'cho_kiem', 'chup_lai'], MAY_LAY: 2, LOI: 3,
  LOAI: { nhap: ['Nhập hàng', ['sg_nhap', 'sg_nhan']], ban: ['Hóa đơn bán siêu thị', ['sg_ban']], le: ['Đơn lẻ, CTV', ['sg_ban']], tang: ['Tặng đối tác', ['sg_ban']], thu: ['Thu tiền, nộp tiền', ['sg_thu', 'sg_nop']], chi: ['Chi phí phát sinh', ['sg_chi']], kiem: ['Kiểm kho', ['sg_kiem']], ch: ['Cửa hàng mới', ['sg_ch']] } };
function sgLuc_(nv) { return nv._luc || bayGio_(); }
function sgHom_(nv) { return nv._luc ? nv._luc.slice(0, 10) : homNay_(); }
function sgDuyet_(q) { return !!q && (q.ql || q.nhan_tien); }
function sgCanDuyet_(nv) { var q = sgQ_(nv); if (!sgDuyet_(q)) throw slLoi_('Chỉ Giám đốc, quản lý Sài Gòn hoặc kế toán kiểm được ảnh.'); return q; }
/** Phiếu vào sổ từ ảnh đã kiểm: nhân viên không tự sửa, hủy nữa. */
function sgTuAnh_(D, loai, ma) { return D.anh_cho.some(function (r) { return r.trang_thai === 'xong' && r.ma_phieu === ma && loai.indexOf(r.loai) >= 0; }); }
function sgTonLuc_(D, luc) { var o = {}; sgKho_(D, '9999', luc).forEach(function (x) { o[x.sp] = x.ton; }); return o; }

/* ---------- ĐỌC ---------- */
function sgAnhDS_(nv, q, D, trong) {
  var duyet = sgDuyet_(q), tu = ngayCong_(homNay_(), -7), cho = function (r) { return SGA.CHO.indexOf(r.trang_thai) >= 0; };
  return D.anh_cho.filter(function (r) { return r.trang_thai !== 'huy' && (duyet || r.nv_id === nv.id) && (cho(r) || r.luc.slice(0, 10) >= tu || trong(r.luc)); }).sort(function (a, b) { return a.luc < b.luc ? 1 : -1; }).filter(function (r, i) { return cho(r) || i < 80; }).map(function (r) {
    var o = { ma: r.ma, loai: r.loai, phu: sgJ_(r.phu, {}), gc: r.ghi_chu, anh: sgAnh_(r.anh), nv: r.nv_id, ai: r.nguoi, luc: r.luc, tt: r.trang_thai, ly: r.ly_do, mp: r.ma_phieu, xl: r.xl_nguoi, cua_toi: r.nv_id === nv.id };
    if (duyet && cho(r)) { o.doc = sgJ_(r.doc, null); if (r.loai === 'kiem') o.ton = sgTonLuc_(D, r.luc); } return o; });
}
function sgChiDS_(nv, q, D, trong) {
  return D.chi.filter(function (r) { return (trong(r.ngay) || (r.nguon === 'rieng' && r.trang_thai === 'ok' && !r.tra_luc)) && (sgDuyet_(q) || r.nv_id === nv.id); }).map(function (r) { return { ma: r.ma, ngay: r.ngay, l: r.loai, nd: r.noi_dung, tien: Number(r.tien), nguon: r.nguon, anh: sgAnh_(r.anh), nv: r.nv_id, ai: r.nguoi, luc: r.luc, huy: r.trang_thai === 'huy', tb: r.tra_boi, tl: r.tra_luc, nk: sgJ_(r.nhat_ky, []) }; }).sort(function (a, b) { return a.luc < b.luc ? 1 : -1; });
}

/* ---------- NHÂN VIÊN GỬI ẢNH ---------- */
function sgPhu_(D, loai, x) {
  x = x || {}; var o = {}, chon = function (k, ds, loi) { if (ds.indexOf(x[k]) < 0) throw slLoi_(loi); o[k] = x[k]; };
  if (loai === 'ban' || loai === 'le') chon('tra', Object.keys(SG.MO), 'Chọn đã thu tiền hay chưa.');
  if (loai === 'le') chon('kx', ['le', 'ctv'], 'Chọn khách lẻ hay CTV.');
  if (loai === 'thu') chon('viec', ['thu', 'nop'], 'Chọn thu tiền khách hay nộp về công ty.');
  if (loai === 'chi') { chon('nguon', ['giu', 'rieng'], 'Chọn tiền chi lấy từ đâu.'); o.loai_chi = ntChu_(x.loai_chi, 40); if (!o.loai_chi) throw slLoi_('Chọn chi cho việc gì.'); }
  if (loai === 'nhap' && x.ma_chuyen) { if (!D.chuyen.some(function (r) { return r.ma === x.ma_chuyen && r.trang_thai === 'gui'; })) throw slLoi_('Chuyến này đã nhận hoặc đã hủy.'); o.ma_chuyen = x.ma_chuyen; }
  if (x.ma_ch && (loai === 'thu' || loai === 'ban')) { o.ma_ch = ntChu_(x.ma_ch, 60); }
  if (loai === 'ch' && /^\d{1,2}\.\d+,\s*\d{2,3}\.\d+$/.test(x.toa_do || '')) o.toa_do = String(x.toa_do);
  return o;
}
/** p: loai_anh, phu, ghi_chu, anh [tệp], ma (gửi lại cho lượt bị báo chụp lại) */
function sgAGui_(nv, p) {
  sgCan_(nv, 'ban');
  return sgGhi_(nv, p, 'anh_cho', function (D, msk) {
    var cu = p.ma ? sgLay_(D, 'anh_cho', p.ma) : null, loai = cu ? cu.loai : String(p.loai_anh || ''); if (!Object.prototype.hasOwnProperty.call(SGA.LOAI, loai)) throw slLoi_('Chọn loại giấy tờ.');
    if (cu && (cu.nv_id !== nv.id || cu.trang_thai !== 'chup_lai')) throw slLoi_('Lượt này không cần chụp lại.');
    var phu = cu ? null : sgPhu_(D, loai, p.phu); if (!Array.isArray(p.anh) || !p.anh.length) throw slLoi_('Chụp ảnh trước khi gửi.');
    var r = cu || { ma: sgMa_(D, 'anh_cho', 'A' + sgNgan_(homNay_())), loai: loai, phu: JSON.stringify(phu), nv_id: nv.id, nguoi: vcTen_(nv), luc: bayGio_() }, truoc = cu ? cu.anh : null;
    r.anh = sgLuuAnh_(nv, p.anh, r.ma).join(','); if (!cu || p.ghi_chu) r.ghi_chu = ntChu_(p.ghi_chu, 300); r.trang_thai = 'cho_doc'; r.doc = ''; r.doc_luc = ''; r.ly_do = ''; r.ma_su_kien = msk;
    sgLuu_(nv, 'anh_cho', r, { viec: cu ? 'chụp lại' : 'gửi ảnh', cu: truoc }); return { ok: true, ma: r.ma };
  });
}
function sgAHuy_(nv, p) {
  var q = sgQ_(nv);
  return dlKhoa_(function () { var r = sgLay_(sgDoc_(true), 'anh_cho', p.ma), ly = sgLy_(p); if (SGA.CHO.indexOf(r.trang_thai) < 0) throw slLoi_('Ảnh này đã ghi sổ hoặc đã hủy.'); if (r.nv_id !== nv.id && !sgDuyet_(q)) throw slLoi_('Không có quyền.'); r.trang_thai = 'huy'; r.ly_do = ly; sgLuu_(nv, 'anh_cho', r, { viec: 'hủy ảnh', ly: ly }); return { ok: true }; });
}

/* ---------- CÔNG TY KIỂM ---------- */
function sgALai_(nv, p) {
  sgCanDuyet_(nv);
  var kq = dlKhoa_(function () { var r = sgLay_(sgDoc_(true), 'anh_cho', p.ma), ly = sgLy_(p); if (SGA.CHO.indexOf(r.trang_thai) < 0) throw slLoi_('Ảnh này đã ghi sổ hoặc đã hủy.'); r.trang_thai = 'chup_lai'; r.ly_do = ly; sgLuu_(nv, 'anh_cho', r, { viec: 'báo chụp lại', ly: ly }); return { ok: true, id: r.nv_id, loai: r.loai, ly: ly }; });
  if (kq.ok) sgBao_(nv, function (n) { return n.id === kq.id; }, 'Chụp lại: ' + SGA.LOAI[kq.loai][0], kq.ly, 'sg_nay');
  return kq.ok ? { ok: true } : kq;
}
/** Người kiểm xác nhận số đúng → ghi sổ. p: ma, goi (lệnh ghi hợp loại ảnh), d (dữ liệu như form nhập tay). trung / vuot trả nguyên để hỏi lại. */
function sgAGhi_(nv, p) {
  sgCanDuyet_(nv);
  var D0 = sgDoc_(true), r = sgLay_(D0, 'anh_cho', p.ma), goi = String(p.goi || ''); if (r.trang_thai === 'xong') return { ok: true, lap_lai: true, ma: r.ma_phieu }; if (r.trang_thai === 'huy') throw slLoi_('Ảnh này đã hủy.');
  if (SGA.LOAI[r.loai][1].indexOf(goi) < 0) throw slLoi_('Loại ảnh không khớp loại phiếu.');
  var d = Object.assign({}, p.d), ids = sgAnh_(r.anh), phu = sgJ_(r.phu, {}), ct = goi === 'sg_thu' && d.cach === 'ct', nguoi = ct ? nv : timNV_(r.nv_id); if (!nguoi) throw slLoi_('Không thấy người chụp trong danh sách nhân viên.');
  if (goi !== 'sg_nhan') delete d.ma; Object.assign(d, { anh: ids, khong_anh: '', sua: '', ma_su_kien: 'anh-' + r.ma }); if (goi === 'sg_ban') { d.kx = r.loai === 'ban' ? 'ch' : r.loai === 'tang' ? 'tang' : d.kx === 'ctv' ? 'ctv' : 'le'; d.le = r.loai === 'ban' ? '' : 1; } if (goi === 'sg_ch') d.toa_do = phu.toa_do || '';
  var thay = Object.assign({}, nguoi, { _luc: r.luc, _anh: ids, _duyet: vcTen_(nv), _duyet_id: nv.id });
  var kq = { sg_nhap: sgTuNhap_, sg_nhan: sgNhan_, sg_ban: sgBan_, sg_thu: sgThu_, sg_nop: sgNop_, sg_chi: sgChi_, sg_kiem: sgKiem_, sg_ch: sgCuaHang_ }[goi](thay, d); if (!kq.ok) return kq;
  var g = dlKhoa_(function () { var x = sgLay_(sgDoc_(true), 'anh_cho', r.ma); x.trang_thai = 'xong'; x.ma_phieu = kq.ma || ''; x.ly_do = ''; x.xl_nguoi = vcTen_(nv); x.xl_luc = bayGio_(); x.may_sai = sgMaySai_(r, goi, d, D0); sgLuu_(nv, 'anh_cho', x, { viec: 'kiểm, ghi sổ' }); return { ok: true }; });
  return g.ok ? kq : { ok: false, loi: 'Đã ghi ' + (kq.ma || 'sổ') + ' nhưng chưa đóng được ảnh. Bấm lại lần nữa, sổ không ghi đôi.' };
}

/* ---------- CHI PHÍ PHÁT SINH ---------- */
function sgChi_(nv, p) {
  sgCan_(nv, 'ban');
  return sgGhi_(nv, p, 'chi', function (D, msk) {
    var ngay = sgNgay_(p.ngay), tien = ntTien_(p.tien, 'Số tiền chi'), nd = ntChu_(p.noi_dung, 200), loai = ntChu_(p.loai_chi, 40), x = sgTien_(D).giu[nv.id], giu = x ? x.tien : 0; if (!tien) throw slLoi_('Nhập số tiền chi.'); if (nd.length < 3) throw slLoi_('Ghi chi cho việc gì.'); if (!loai) throw slLoi_('Chọn loại chi.');
    if (p.nguon !== 'giu' && p.nguon !== 'rieng') throw slLoi_('Chọn tiền chi lấy từ đâu.'); if (p.nguon === 'giu' && tien > giu) throw slLoi_(vcTen_(nv) + ' chỉ đang giữ ' + slSo_(giu) + ' đ. Ghi các phiếu thu trước, hoặc chọn "Tự bỏ tiền".');
    var tr = !p.van_luu && D.chi.filter(function (r) { return r.trang_thai !== 'huy' && r.nv_id === nv.id && r.ngay === ngay && Number(r.tien) === tien; })[0]; if (tr) return { ok: false, trung: tr.ma, loi: 'Đã có khoản chi ' + tr.ma + ' cùng ngày, cùng số tiền (' + tr.noi_dung + ').' };
    var ma = sgMa_(D, 'chi', 'C' + sgNgan_(ngay));
    sgLuu_(nv, 'chi', { ma: ma, ngay: ngay, loai: loai, noi_dung: nd, tien: tien, nguon: p.nguon, anh: sgLuuAnh_(nv, p.anh, ma).join(','), nv_id: nv.id, nguoi: vcTen_(nv), luc: sgLuc_(nv), trang_thai: 'ok', ma_su_kien: msk }, { viec: 'chi' }); return { ok: true, ma: ma };
  });
}
function sgChiHuy_(nv, p) {
  sgCanDuyet_(nv);
  return dlKhoa_(function () { var r = sgLay_(sgDoc_(true), 'chi', p.ma), ly = sgLy_(p); if (r.trang_thai === 'huy') throw slLoi_('Khoản chi này đã hủy.'); if (r.tra_luc) throw slLoi_('Công ty đã trả lại tiền, không hủy được.'); r.trang_thai = 'huy'; sgLuu_(nv, 'chi', r, { viec: 'hủy', ly: ly }); return { ok: true }; });
}
/** Công ty đã trả lại tiền nhân viên tự bỏ. */
function sgChiTra_(nv, p) {
  sgCan_(nv, 'nhan_tien');
  return dlKhoa_(function () { var r = sgLay_(sgDoc_(true), 'chi', p.ma); if (r.trang_thai === 'huy' || r.nguon !== 'rieng') throw slLoi_('Khoản này không phải trả lại.'); if (r.tra_luc) return { ok: true, lap_lai: true }; r.tra_boi = vcTen_(nv); r.tra_luc = bayGio_(); sgLuu_(nv, 'chi', r, { viec: 'trả lại tiền' }); return { ok: true }; });
}

/* ---------- MÁY ĐỌC ---------- */
function sgBam_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))); }
/** Giám đốc cấp khóa cho máy đọc. Máy chủ chỉ giữ mã băm; cấp khóa mới thì khóa cũ hết dùng. */
function sgMayKhoa_(nv) { if (nv.vai !== 'chu') throw slLoi_('Chỉ Giám đốc nối được máy đọc.'); var k = Utilities.getUuid() + Utilities.getUuid(); PropertiesService.getScriptProperties().setProperty('SG_MAY', sgBam_(k)); nhatKy_(nv.id, 'sg_cấp khóa máy đọc', 'NT9', '', null, null); return { ok: true, khoa: k }; }
/** p: khoa, viec 'lay' | 'ghi' (ma, anh = danh sách ảnh đã đọc, doc | loi) */
function sgMay_(p) {
  var P = PropertiesService.getScriptProperties(), bam = P.getProperty('SG_MAY'); if (!bam || !p.khoa || sgBam_(p.khoa) !== bam) return { ok: false, loi: 'Khóa máy đọc không đúng.' };
  try { return p.viec === 'ghi' ? sgMayGhi_(p) : sgMayLay_(P); } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}
function sgMayLay_(P) {
  P.setProperty('SG_MAY_LUC', bayGio_()); var D = sgDoc_(), ds = D.anh_cho.filter(function (r) { return r.trang_thai === 'cho_doc'; }).sort(function (a, b) { return a.luc < b.luc ? -1 : 1; }); if (!ds.length) return { ok: true, con: 0, ds: [] };
  return { ok: true, con: ds.length, nay: homNay_(), sp: dsSanPham_(), ch: D.cua_hang.filter(function (r) { return r.ma && r.ten && r.trang_thai !== 'nghi'; }).map(function (r) { return { ten: r.ten, dc: r.dia_chi }; }),
    ds: ds.slice(0, SGA.MAY_LAY).map(function (r) { return { ma: r.ma, loai: r.loai, ten_loai: SGA.LOAI[r.loai][0], phu: sgJ_(r.phu, {}), ghi_chu: r.ghi_chu, luc: r.luc, anh: r.anh, tep: sgAnh_(r.anh).map(function (id) { var b = DriveApp.getFileById(id).getBlob(); return { mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) }; }) }; }) };
}
/** Kết quả đọc là gợi ý cho người kiểm: lọc lại hết, tên ngoài danh mục thì bỏ trống và đánh dấu nghi. */
function sgDocSach_(x, D) {
  var so = function (v) { var n = Number(v); return v === '' || v == null || !isFinite(n) || n < 0 || n > 1e9 ? '' : Math.round(n); }, sp = dsSanPham_(), nghi = (Array.isArray(x.nghi) ? x.nghi : []).map(String).slice(0, 20), them = function (k) { if (nghi.indexOf(k) < 0) nghi.push(k); };
  var ch = D.cua_hang.filter(function (r) { return r.ma && r.ten === x.cua_hang; })[0], ngay = ngayISO_(x.ngay) || ''; if (!ch) them('cua_hang'); if (!ngay || ngay > homNay_()) { ngay = ''; them('ngay'); }
  var o = { ch: ch ? ch.ma : '', ten: ntChu_(x.ten_tren_giay, 120), khach: ntChu_(x.khach, 80), chu: ntChu_(x.ten_chu, 80), sdt: ntChu_(x.sdt, 30), dc: ntChu_(x.dia_chi, 200), ngay: ngay, giam_pt: x.giam_pt === '' || x.giam_pt == null || !(Number(x.giam_pt) >= 0 && Number(x.giam_pt) <= 100) ? '' : Number(x.giam_pt), giam: so(x.giam_tien), vat: x.co_vat === true, tong: so(x.tong), nd: ntChu_(x.noi_dung, 200), gc: ntChu_(x.ghi_chu, 300) };
  o.ct = (Array.isArray(x.dong) ? x.dong : []).slice(0, 40).map(function (y) { y = y || {}; var n = (Array.isArray(y.nghi) ? y.nghi : []).map(String).slice(0, 6), t = function (k) { if (n.indexOf(k) < 0) n.push(k); }, z = { sp: sp.indexOf(y.sp) >= 0 ? y.sp : '', giay: ntChu_(y.ten_tren_giay, 80), tt: SG.TT.indexOf(y.loai) >= 0 ? y.loai : 'Giao', sl: so(y.so_luong), gia: so(y.don_gia), hong: so(y.hong), nsx: ngayISO_(y.ngay_san_xuat) || '' }; if (!z.sp) t('sp'); if (z.sl === '') t('sl'); z.nghi = n; return z; });
  o.nghi = nghi; return o;
}
function sgMayGhi_(p) {
  var may = { id: 'may-doc-sg', ten: 'Máy đọc' };
  var kq = dlKhoa_(function () {
    var D = sgDoc_(true), r = sgLay_(D, 'anh_cho', p.ma); if (r.trang_thai !== 'cho_doc' || r.anh !== p.anh) return { ok: true, bo: true }; // đã kiểm tay hoặc đã chụp lại trong lúc đọc
    if (p.loi || !p.doc) { var lan = (sgJ_(r.doc, {}).lan || 0) + 1; if (lan < SGA.LOI) { r.doc = JSON.stringify({ lan: lan }); sgLuu_(may, 'anh_cho', r, { viec: 'đọc lỗi', ly: ntChu_(p.loi, 150) }); return { ok: true }; } r.doc = ''; r.ly_do = 'Máy không đọc được, nhập tay theo ảnh.'; }
    else if (p.doc.doc_duoc === false) { r.trang_thai = 'chup_lai'; r.ly_do = ntChu_(p.doc.ly_do, 200) || 'Ảnh mờ hoặc thiếu góc.'; r.doc_luc = bayGio_(); sgLuu_(may, 'anh_cho', r, { viec: 'báo chụp lại', ly: r.ly_do }); return { ok: true, lai: r.nv_id, loai: r.loai, ly: r.ly_do }; }
    else { r.doc = JSON.stringify(sgDocSach_(p.doc, D)); r.ly_do = ''; }
    var dau = !D.anh_cho.some(function (x) { return x.trang_thai === 'cho_kiem'; }); r.trang_thai = 'cho_kiem'; r.doc_luc = bayGio_(); sgLuu_(may, 'anh_cho', r, { viec: 'đọc xong' }); return { ok: true, dau: dau, ai: r.nguoi, loai: r.loai };
  });
  if (kq.lai) sgBao_(may, function (n) { return n.id === kq.lai; }, 'Chụp lại: ' + SGA.LOAI[kq.loai][0], kq.ly, 'sg_nay');
  if (kq.dau) sgBao_(may, function (n, q) { return sgDuyet_(q); }, 'Sài Gòn có ảnh chờ kiểm', kq.ai + ' gửi ' + SGA.LOAI[kq.loai][0].toLowerCase() + '.', 'sg_nay'); // chỉ báo khi hàng chờ đang trống, không báo từng ảnh
  return { ok: kq.ok, loi: kq.loi, bo: kq.bo };
}
