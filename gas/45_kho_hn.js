/**
 * NHẬP KHO HÀ NỘI (anh OK code 26/12/2026, V-261226-19): phiếu hàng giao theo người (mang đi, chuyến 2, về mới, về cũ, thu hồi) và phiếu nhập / hủy / tặng,
 * ghi thẳng vào tab KhoHaNoi như app kho cũ (loại HangGiao, NhapXuat). Đơn lẻ vẫn ở 35_don_le.js. Số lượng ghi như sổ cũ: loại nhiều cái / gói tính theo cái.
 * SỐ trên phiếu luôn đọc từ sổ kho (người khác sửa trên sổ là thấy ngay); NT4.phieu_kho_hn_one chỉ giữ ai nhập, ai sửa, phiếu ghi dở.
 * Không xóa dòng: bỏ sản phẩm hay hủy phiếu = số lượng về 0. Chỉ sửa dòng do One thêm (mã ONEK-).
 */
var KH = { TAB: 'phieu_kho_hn_one', COT: ['ma', 'msk', 'tao_luc', 'nv_id', 'nguoi_tao', 'ngay', 'kieu', 'nguoi', 'chi_tiet', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi', 'huy_boi'],
  LUI: 31, DONG: 4000, // đọc 4.000 dòng cuối sổ (khoảng 4 tháng)
  O: { di1: ['Mang di', 'Moi'], di2: ['Mang di', 'Moi'], ve_moi: ['Mang ve', 'Moi'], ve_cu: ['Mang ve', 'Cu'], thu: ['Thu hoi', 'Cu'] },
  NX: { nhap: ['Nhap', 'Moi'], huy: ['Huy', 'Cu'], tang: ['Tang', 'Moi'] } };
/** 'het' = sửa mọi phiếu · 'ghi' = nhập, sửa phiếu trong ngày · 'xem' · '' */
function khQuyen_(nv) {
  if (nv.vai === 'chu') return 'het';
  if (khoCua_(nv) === 'TH' || bo_dau_(nv.khoi) === 'san xuat') return '';
  var kho = coQuyenPB_(nv, 'kho'), dh = coQuyenPB_(nv, 'dieu-hanh');
  if (nv.vai === 'ql' && (kho || dh)) return 'het';
  return kho ? 'ghi' : dh || coQuyenPB_(nv, 'ke-toan') ? 'xem' : '';
}
function khDuocSua_(nv, r) { var q = khQuyen_(nv), nay = homNay_(); return r.trang_thai !== 'huy' && (q === 'het' || (q === 'ghi' && (ngayISO_(r.ngay) === nay || String(r.tao_luc).slice(0, 10) === nay))); }

/* ---------- Đọc sổ ---------- */
function khSo_() { var K = slKho_(''); ['inv_id', 'kho', 'ghi_chu', 'sync_time'].forEach(function (c) { if (!K.cot[c]) throw slLoi_('Sổ kho đổi cột, không thấy "' + c + '". Chưa ghi gì.'); }); return K; }
/** Dòng HangGiao / NhapXuat cuối sổ, bỏ dòng trùng row_id (kho cũ có lúc ghi 2 lần). loc(v) chọn dòng. */
function khDoc_(K, loc, le) { // le: đọc cả dòng bán lẻ (tính tồn)
  var cuoi = K.sh.getLastRow(), dau = Math.max(2, cuoi - KH.DONG + 1), co = {}, ra = []; ra.du = dau === 2; if (cuoi < 2) return ra; // du: đã đọc từ đầu sổ
  K.sh.getRange(dau, 1, cuoi - dau + 1, K.ten.length).getValues().forEach(function (d, i) {
    var g = function (c) { return d[K.cot[c] - 1]; }, l = bo_dau_(g('loai')); if (l !== 'hanggiao' && l !== 'nhapxuat' && !(le && l === 'donle')) return;
    var v = { h: dau + i, inv: String(g('inv_id')), id: String(g('row_id')), ngay: ngayISO_(g('ngay')), giao: l === 'hanggiao', nguoi: String(g('nhan_vien_nguoi_giao')), sp: String(g('san_pham')), tt: bo_dau_(g('tinh_trang')), mc: bo_dau_(g('moi_cu')), sl: soTien_(g('so_luong')), ghi: String(g('ghi_chu') || '') };
    if (!loc(v) || (v.id && co[v.id])) return; if (v.id) co[v.id] = 1; ra.push(v);
  });
  return ra;
}
/** Dòng sổ của 1 phiếu → ô: [{ sp, k, ds: [dòng] }]. Mang đi: dòng đầu của sản phẩm là chuyến 1, dòng sau là chuyến 2. */
function khO_(ds) {
  var m = {}, ra = [];
  ds.forEach(function (v) {
    var k = !v.giao ? 'sl' : v.tt === 'mang di' ? (m[v.sp + '|di1'] ? 'di2' : 'di1') : v.tt === 'thu hoi' ? 'thu' : v.mc === 'cu' ? 've_cu' : 've_moi', kh = v.sp + '|' + k;
    if (!m[kh]) ra.push(m[kh] = { sp: v.sp, k: k, ds: [] }); m[kh].ds.push(v);
  });
  return ra;
}
function khTong_(o) { return Math.round(o.ds.reduce(function (t, v) { return t + v.sl; }, 0) * 100) / 100; }
function khBang_(o) { var m = {}, ra = []; o.forEach(function (x) { var s = khTong_(x); if (!s) return; if (!m[x.sp]) ra.push(m[x.sp] = { sp: x.sp }); m[x.sp][x.k] = s; }); return ra; }
/** Chữ ký số trên phiếu, để biết sổ đã đổi từ lúc mở phiếu hay chưa. */
function khKy_(so) { var a = []; so.forEach(function (x) { Object.keys(x).forEach(function (k) { if (k !== 'sp' && Number(x[k])) a.push(x.sp + '|' + k + '|' + Number(x[k])); }); }); return a.sort().join('/'); }
function khKieu_(v) { return v.giao ? 'giao' : v.tt === 'huy' ? 'huy' : v.tt === 'tang' ? 'tang' : 'nhap'; }

/** p.ngay: mọi phiếu của ngày đó, cả phiếu app kho cũ (chỉ xem). */
function khDs_(nv, p) {
  var q = khQuyen_(nv); if (!q) return { ok: false, loi: 'Không có quyền.' };
  try {
    var ngay = ngayISO_(p.ngay) || homNay_(), nhom = {}, thu = [], K = khSo_();
    khDoc_(K, function (v) { return v.ngay === ngay; }).forEach(function (v) { var k = (v.inv || v.id) + '|' + khKieu_(v); if (!nhom[k]) { nhom[k] = []; thu.push(k); } nhom[k].push(v); });
    var meta = {}; docBangSheet_('NT4', KH.TAB).forEach(function (r) { if (ngayISO_(r.ngay) === ngay) meta[r.ma] = r; });
    var ds = thu.map(function (k) { var d = nhom[k], r = meta[d[0].inv]; if (r) delete meta[r.ma]; return r ? khGon_(nv, r, d) : { ma: d[0].inv || d[0].id, kieu: khKieu_(d[0]), nguoi: d[0].nguoi, so: khBang_(khO_(d)), ghi: d.map(function (x) { return x.ghi; }).filter(String).join('; ') }; });
    Object.keys(meta).forEach(function (m) { if (meta[m].trang_thai === 'dang_ghi') ds.push(khGon_(nv, meta[m], [])); }); // đứt mạng trước khi ghi được dòng nào
    return { ok: true, ngay: ngay, ghi: q === 'het' || q === 'ghi', tu: ngayLui_(KH.LUI), cpt: JSON.parse(PropertiesService.getScriptProperties().getProperty('ONE_DL_CPT') || '{}'), ds: ds };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}
function khGon_(nv, r, dong) {
  var so = khBang_(khO_(dong)), do_ = r.trang_thai === 'dang_ghi';
  return { ma: r.ma, one: true, kieu: r.kieu, nguoi: r.nguoi, so: do_ ? JSON.parse(r.chi_tiet) : so, ky: khKy_(so), ghi: r.ghi_chu, nhap: r.nguoi_tao, luc: String(r.tao_luc).slice(11, 16), sua: r.sua_boi, huy: r.trang_thai === 'huy' ? r.huy_boi : '', loi: do_, duoc_sua: khDuocSua_(nv, r) };
}

/* ---------- Ghi ---------- */
/** Số gửi lên → [{ sp, <ô>: số }]. spCu: sản phẩm đã có trên phiếu (lỡ đổi tên trong danh mục vẫn sửa được). */
function khKiem_(kieu, so, spCu) {
  var sp = dsChon_().san_pham.concat(spCu || []), cacO = kieu === 'giao' ? Object.keys(KH.O) : ['sl'], co = {};
  if (!Array.isArray(so) || !so.length || so.length > 40) throw slLoi_('Phiếu cần từ 1 tới 40 sản phẩm.');
  return so.map(function (x) {
    var ten = String(x && x.sp || ''), r = { sp: ten }; if (sp.indexOf(ten) < 0) throw slLoi_('Chọn sản phẩm trong danh sách.'); if (co[ten]) throw slLoi_(ten + ' đang có 2 dòng, gộp lại 1 dòng.'); co[ten] = 1;
    cacO.forEach(function (k) { var n = dlSo_(x[k] == null || x[k] === '' ? 0 : x[k], 'Số lượng ' + ten, 200000, true); if (n) r[k] = n; });
    if (r.di2 && !r.di1) { r.di1 = r.di2; delete r.di2; }
    return r;
  }).filter(function (r) { return Object.keys(r).length > 1; });
}
function khGhiChu_(r) { return ['One: ' + r.nguoi_tao + ' nhập', r.sua_boi ? r.sua_boi + ' sửa' : '', r.ghi_chu, r.trang_thai === 'huy' ? 'ĐÃ HỦY bởi ' + r.huy_boi : ''].filter(String).join('; '); }
/** Đưa dòng sổ của phiếu về đúng số `so`: ô có sẵn thì sửa số, thiếu thì thêm dòng, thừa thì về 0. Gọi lại không ghi đôi. */
function khDongBo_(K, r, so) {
  if (String(r.ma).indexOf('ONEK-')) throw slLoi_('Phiếu này không phải do One nhập.');
  var cua = function (v) { return v.inv === r.ma; }, dong = khDoc_(K, cua), o = khO_(dong), muon = {}, stt = 0;
  so.forEach(function (x) { Object.keys(x).forEach(function (k) { if (k !== 'sp') muon[x.sp + '|' + k] = { sp: x.sp, k: k, sl: x[k] }; }); });
  dong.forEach(function (v) { stt = Math.max(stt, Number(v.id.split('_').pop()) + 1 || 0); });
  var dat = function (h, c, gt) { if (String(K.sh.getRange(h, K.cot.inv_id).getValue()) !== r.ma) throw slLoi_('Sheet vừa đổi dòng, bấm lại.'); K.sh.getRange(h, K.cot[c]).setValue(gt); };
  o.forEach(function (x) { var kh = x.sp + '|' + x.k, sl = muon[kh] ? muon[kh].sl : 0; delete muon[kh]; if (khTong_(x) === sl) return; x.ds.forEach(function (v, i) { var n = i ? 0 : sl; if (v.sl !== n) dat(v.h, 'so_luong', n); }); });
  var ghi = dlAnToan_(khGhiChu_(r)), luc = "'" + Utilities.formatDate(new Date(), ONE_TZ_(), 'HH:mm:ss dd/MM/yyyy');
  if (dong.length && dong[0].ghi !== ghi) dat(dong[0].h, 'ghi_chu', ghi);
  Object.keys(muon).forEach(function (kh, i) {
    var x = muon[kh], g = r.kieu === 'giao', t = g ? KH.O[x.k] : KH.NX[r.kieu];
    var v = { inv_id: r.ma, row_id: r.ma + '_' + (stt + i), ngay: ngayISO_(r.ngay), loai: g ? 'HangGiao' : 'NhapXuat', nhan_vien_nguoi_giao: r.nguoi, san_pham: x.sp, tinh_trang: t[0], moi_cu: t[1], so_luong: x.sl, kho: g ? '' : 'Ha Noi', ghi_chu: !dong.length && !i ? ghi : '', sync_time: luc };
    K.sh.appendRow(K.ten.map(function (c) { return v[c] == null ? '' : v[c]; }));
  });
  SpreadsheetApp.flush(); dong = khDoc_(K, cua);
  if (khKy_(khBang_(khO_(dong))) !== khKy_(so)) throw slLoi_('Sổ kho chưa nhận đủ số.');
  return dong;
}
function khTab_() { var sh = tabMoi_('NT4', KH.TAB); if (sh.getLastRow() === 0) { sh.getRange(1, 1, sh.getMaxRows(), KH.COT.length).setNumberFormat('@'); sh.appendRow(KH.COT); } return sh; }
function khLuu_(sh, h, r) { if (h > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200); sh.getRange(h, 1, 1, KH.COT.length).setNumberFormat('@').setValues([KH.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); })]); SpreadsheetApp.flush(); demMoi_('NT4.' + KH.TAB); }
function khTim_(sh, cot, gt) { var v = sh.getDataRange().getValues(), i = KH.COT.indexOf(cot); for (var h = v.length - 1; h > 0; h--) if (gt && String(v[h][i]) === gt) { var r = {}; KH.COT.forEach(function (c, k) { r[c] = v[h][k]; }); return { h: h + 1, r: r }; } return null; }
/** Phiếu mới có trùng phiếu đã có trong ngày không. Hàng giao: mỗi người 1 phiếu One / ngày; đã có phiếu app cũ thì hỏi lại. Nhập, hủy, tặng: giống hệt thì hỏi lại. */
function khTrung_(K, o, so, vanLuu) {
  var ds = khDoc_(K, function (v) { return v.ngay === o.ngay && khKieu_(v) === o.kieu && bo_dau_(v.nguoi) === bo_dau_(o.nguoi) && v.sl; }), nhom = {};
  ds.forEach(function (v) { (nhom[v.inv || v.id] = nhom[v.inv || v.id] || []).push(v); });
  if (o.kieu === 'giao') {
    var one = Object.keys(nhom).filter(function (m) { return !m.indexOf('ONEK-'); })[0];
    if (one) return { ok: false, co_phieu: one, loi: o.nguoi + ' đã có phiếu ngày này. Mở phiếu đó để ghi tiếp.' };
    if (ds.length && !vanLuu) return { ok: false, hoi: true, loi: o.nguoi + ' đã có phiếu ngày này ở app kho cũ. Lưu thêm thì sổ cộng cả hai phiếu.' };
  } else if (!vanLuu && Object.keys(nhom).some(function (m) { return khKy_(khBang_(khO_(nhom[m]))) === khKy_(so); })) return { ok: false, hoi: true, loi: 'Ngày này đã có một phiếu giống hệt. Lưu thêm thì sổ cộng cả hai phiếu.' };
  return null;
}
/** Hàng tặng phải ghi tặng ai / lý do (V-261226-22). */
function khLyDo_(kieu, gc) { if (kieu === 'tang' && !gc) throw slLoi_('Ghi tặng ai hoặc lý do tặng.'); }
/** Lưu phiếu mới (p.dong, p.ma_su_kien) hoặc sửa số (p.ma, p.ky = chữ ký số lúc mở phiếu). Bấm lại thì ghi tiếp phần thiếu. */
function khGhi_(nv, p) {
  var q = khQuyen_(nv); if (q !== 'het' && q !== 'ghi') return { ok: false, loi: 'Không có quyền nhập kho Hà Nội.' };
  return dlKhoa_(function () {
    var d = p.dong || {}, sh = khTab_(), K = khSo_(), t, r, h, so, cuSo = null;
    if (p.ma) {
      t = khTim_(sh, 'ma', String(p.ma)); if (!t) throw slLoi_('Không thấy phiếu này.'); r = t.r; h = t.h;
      if (r.trang_thai === 'huy') throw slLoi_('Phiếu này đã hủy.'); if (!khDuocSua_(nv, r)) throw slLoi_('Phiếu ngày trước, nhờ quản lý sửa giúp.');
      var dong = khDoc_(K, function (v) { return v.inv === r.ma; }); cuSo = khBang_(khO_(dong)); so = khKiem_(r.kieu, d.so, cuSo.map(function (x) { return x.sp; }));
      var gc = dlChu_(d.ghi_chu, 200); if (r.trang_thai === 'ok' && khKy_(so) === khKy_(cuSo) && gc === r.ghi_chu) return { ok: true, phieu: khGon_(nv, r, dong) };
      if (r.trang_thai === 'ok' && khKy_(cuSo) !== String(p.ky || '')) throw slLoi_('Số trên phiếu vừa có người đổi. Đóng rồi mở lại phiếu để xem số mới.');
      if (!so.length) throw slLoi_('Phiếu không còn số nào. Muốn bỏ phiếu thì bấm Hủy phiếu.');
      khLyDo_(r.kieu, gc); r.ghi_chu = gc; if (r.trang_thai === 'ok') { r.sua_boi = vcTen_(nv); r.sua_luc = bayGio_(); }
    } else {
      var msk = String(p.ma_su_kien || '').slice(0, 40); if (msk.length < 6) throw slLoi_('Mở lại phiếu rồi lưu.'); msk = nv.id + '|' + msk;
      t = khTim_(sh, 'msk', msk);
      if (t && t.r.trang_thai !== 'dang_ghi') return { ok: true, lap_lai: true, phieu: khGon_(nv, t.r, khDoc_(K, function (v) { return v.inv === t.r.ma; })) };
      if (t) { r = t.r; h = t.h; so = JSON.parse(r.chi_tiet); }
      else {
        var o = { ngay: String(d.ngay || ''), kieu: String(d.kieu || '') };
        if (!/^\d{4}-\d{2}-\d{2}$/.test(o.ngay) || isNaN(new Date(o.ngay + 'T00:00:00Z'))) throw slLoi_('Chọn ngày.'); if (o.ngay > homNay_()) throw slLoi_('Ngày chưa tới.'); if (o.ngay < ngayLui_(KH.LUI)) throw slLoi_('Chỉ nhập được trong ' + KH.LUI + ' ngày gần đây.');
        if (o.kieu !== 'giao' && !KH.NX[o.kieu]) throw slLoi_('Chọn loại phiếu.');
        o.nguoi = dlNguoi_(d.nguoi, o.kieu === 'giao' ? 'Chọn người giao.' : 'Chọn người.'); so = khKiem_(o.kieu, d.so); if (!so.length) throw slLoi_('Nhập ít nhất 1 số lượng.'); khLyDo_(o.kieu, dlChu_(d.ghi_chu, 200));
        var tr = khTrung_(K, o, so, p.van_luu); if (tr) return tr;
        r = Object.assign(o, { ma: 'ONEK-' + Date.now() + '-' + Utilities.getUuid().slice(0, 4), msk: msk, tao_luc: bayGio_(), nv_id: nv.id, nguoi_tao: vcTen_(nv), ghi_chu: dlChu_(d.ghi_chu, 200) }); h = sh.getLastRow() + 1;
      }
    }
    r.chi_tiet = JSON.stringify(so); r.trang_thai = 'dang_ghi'; khLuu_(sh, h, r);
    var moi; try { moi = khDongBo_(K, r, so); } catch (e) { return { ok: false, dang_do: true, loi: 'Chưa ghi xong vào sổ kho. Bấm Lưu lại, không bị ghi đôi. (' + e.message + ')' }; }
    r.trang_thai = 'ok'; khLuu_(sh, h, r); nhatKy_(nv.id, p.ma ? 'kho_hn_sua' : 'kho_hn_ghi', 'NT4.' + KH.TAB, r.ma, cuSo, so);
    return { ok: true, phieu: khGon_(nv, r, moi) };
  });
}
function khHuy_(nv, p) {
  var q = khQuyen_(nv); if (q !== 'het' && q !== 'ghi') return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var sh = khTab_(), t = khTim_(sh, 'ma', String(p.ma || '')); if (!t) throw slLoi_('Không thấy phiếu này.'); var r = t.r, K = khSo_();
    if (r.trang_thai === 'huy') return { ok: true }; if (!khDuocSua_(nv, r)) throw slLoi_('Phiếu ngày trước, nhờ quản lý hủy giúp.');
    var cu = r.chi_tiet, tt = r.trang_thai; r.huy_boi = vcTen_(nv); r.sua_luc = bayGio_(); r.trang_thai = 'huy';
    if (tt === 'dang_ghi' && !khDoc_(K, function (v) { return v.inv === r.ma; }).length) { khLuu_(sh, t.h, r); return { ok: true }; }
    khDongBo_(K, r, []); khLuu_(sh, t.h, r); nhatKy_(nv.id, 'kho_hn_huy', 'NT4.' + KH.TAB, r.ma, cu, 'huy');
    return { ok: true };
  });
}
