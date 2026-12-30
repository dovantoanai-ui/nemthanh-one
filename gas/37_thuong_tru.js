/**
 * THƯỞNG / TRỪ THƯỞNG (V-261223-16, anh OK code 23/12/2026). Áp dụng từ TT.TU; trước đó chỉ hiện để nhắc. Tháng trong TT.QUYET: duyệt đủ như thường, còn trừ thật hay không Giám đốc quyết cuối tháng (anh 23/12). Riêng việc giao theo 24_ky_luat.js từ 16/12.
 *  - Máy tìm lỗi CÒN TỒN TẠI (sửa xong trước khi duyệt thì tự rời danh sách) → nhân viên phản hồi → quản lý khối duyệt / bỏ. Việc giao: chỉ Giám đốc duyệt.
 *  - Trừ vào THƯỞNG, không phải phạt tiền / trừ lương (Điều 127 BLLĐ 2019). Máy không tự trừ, không ghi bảng lương.
 *  - Chụp ảnh đối phó (V-261225-30, anh OK code 25/12/2026): ảnh không có tờ phiếu, lượt soát 2h ghi "ĐỐI PHÓ:" ở Ghi chú máy của LoiDoiChieu. Tính từ hóa đơn TT.DOI_PHO_TU, bổ sung ảnh sau vẫn giữ, chỉ rời khi đóng "Không phải lỗi". Tháng 12 trừ luôn, không theo TT.QUYET.
 *  - NT3.thuong_tru_one chỉ giữ khoản đã duyệt / bỏ / có phản hồi / nhập tay; khoản máy tìm được tính lại mỗi lần, máy chủ tự định mức tiền.
 */
var TT = { TAB: 'thuong_tru_one', TU: '2026-12-01', QUYET: ['2026-12'], NGAY_TIEN: 2, ANH_GIO: 24, DOI_PHO_TU: '2026-12-25',
  LOAI: { muon: ['Đi muộn', -10000], gia: ['Nhập sai giá', -10000], thieu_anh: ['Thiếu ảnh hóa đơn quá 24 giờ', -10000], kho: ['Lệch kho', -10000], tien: ['Lệch thanh toán', -10000], viec: ['Việc được giao', 0], ghim: ['Ghim vị trí cửa hàng', 5000], tron: ['Cả tháng không muộn, không lỗi phiếu', 100000], anh_sai: ['Ảnh hóa đơn sai', -10000], doi_pho: ['Chụp ảnh đối phó', -30000], qua_date: ['Nem quá date', -10000], khac: ['Khoản khác', 0] },
  TAY: ['anh_sai', 'qua_date', 'khac'], MAT_TRON: ['muon', 'gia', 'thieu_anh', 'tien', 'anh_sai', 'doi_pho'],
  COT: ['khoa', 'thang', 'nv_id', 'ten', 'ngay', 'loai', 'noi_dung', 'tien', 'nguon', 'tao_boi', 'tao_luc', 'phan_hoi', 'phan_hoi_luc', 'trang_thai', 'ly_do', 'xu_ly_boi', 'xu_ly_luc'] };

function ttNV_() { return docBang_('NT1', 'nhan_vien').filter(function (n) { return n.trang_thai !== 'nghi' && n.chuc_vu !== 'Nghỉ việc' && n.vai !== 'chu' && !sgRieng_(n); }); }
function ttXemHet_(nv) { return nv.vai === 'chu' || coQuyenPB_(nv, 'ke-toan'); }
function ttThay_(nv, n) { return n.id === nv.id || ttXemHet_(nv) || (nv.vai === 'ql' && n.vai === 'nv' && bo_dau_(n.khoi) === bo_dau_(nv.khoi)); }
function ttDuyetDuoc_(nv, n, loai) { return nv.vai === 'chu' || (loai !== 'viec' && nv.vai === 'ql' && n.vai === 'nv' && n.id !== nv.id && bo_dau_(n.khoi) === bo_dau_(nv.khoi)); }
/** Tên trên phiếu → nhân viên. Khớp đúng tên trước, không chắc thì bỏ qua, không đoán. */
function ttTim_(ds) {
  var nho = {};
  return function (ten) {
    var k = bo_dau_(ten); if (!k) return null; if (k in nho) return nho[k];
    var a = ds.filter(function (n) { return bo_dau_(n.ten_goi) === k || bo_dau_(n.ten) === k; }); if (!a.length) a = ds.filter(function (n) { return khopNguoi_(ten, n); });
    return (nho[k] = a.length === 1 ? a[0] : null);
  };
}

/** Mọi khoản máy tìm được trong tháng (nhớ 15 phút). xem: vừa có dữ liệu mới mà lịch chưa tính lại thì dùng tạm bản gần nhất (tối đa 40 phút); lúc duyệt luôn tính theo số mới. */
function ttMay_(thang, xem) {
  var k = 'tt|' + thang + '|' + ['NT3.loi_hoa_don', 'NT3.sua_lech_one', 'NT4.chot_ngay_one', 'NT1.toa_do_ch_one', 'NT7.viec_one', 'NT7.giai_trinh_one', 'VDS.LoiDoiChieu', 'NT1.bang_gia', 'NT1.cua_hang'].map(demBan_).join('|');
  var cu = 'ttcu|' + thang + '|' + ONE.PHIEN_BAN + '|' + homNay_(), moi = !xem, kq = demBoc_(k, 900, function () { var c = xem ? demLay_(cu) : null; if (c) { c.loi_so = 1; return c; } moi = true; return ttTinh_(thang); });
  if (moi) demGhi_(cu, kq, 2400); return kq;
}
function ttTinh_(thang) {
  var nay = homNay_(), nv = ttNV_(), tim = ttTim_(nv), ra = [], cong = {}, co = {};
  var them = function (l, n, ngay, ref, nd, x) { if (!n) return; var kh = [l, n.id, ngay, ref].join('|').slice(0, 200); if (co[kh]) return; co[kh] = 1; ra.push(Object.assign({ k: kh, nv: n.id, ngay: ngay, l: l, nd: nd, t: TT.LOAI[l][1] }, x || {})); };
  var src = ccNguon_();
  nv.filter(phaiCham_).forEach(function (n) {
    var c = ccCongNguoi_(n, thang, src); cong[n.id] = c.tong.cong;
    c.ngays.forEach(function (d) { if (d.muon && d.thu !== 0 && !(d.ly_do && d.ly_do.tt === 'Duyệt')) them('muon', n, d.ngay, '', 'vào ' + d.vao + ', ca ' + (CC.MUON[d.noi] || CC.MUON._)); });
  });
  var ct = chotThang_({ thang: thang }); if (!ct.ok) throw new Error(ct.loi);
  ct.ds.forEach(function (x) {
    if (x.ngay >= nay) return; var b = x.r.ban, h = x.r.hang;
    b.gia_lech.forEach(function (y) { them('gia', tim(y.nv), x.ngay, y.id, y.ch + ' · ' + y.sp + ': ghi ' + slSo_(y.gia) + ', bảng giá ' + slSo_(y.chuan), { anh: y.anh }); });
    if (x.ngay <= ngayLui_(TT.NGAY_TIEN)) b.sai_thu.forEach(function (y) { if (y.sang) them('tien', tim(y.nv), x.ngay, y.hd, y.ch + ': ' + y.ly, { anh: y.anh }); });
    if (h) h.ds.forEach(function (y) { if (y.loai === 'Kho lệch') them('kho', tim(y.nv), x.ngay, bo_dau_(y.sp), y.sp + ': vận đơn ' + slSo_(y.vd) + ', kho ' + slSo_(y.kho) + (y.gt ? ' · giải trình: ' + String(y.gt).slice(0, 150) : '')); });
  });
  var sg = gtrSo_(); Object.keys(sg).forEach(function (k) { // Giám đốc bấm Tính lỗi cho hàng đổi / thu hồi (V-261230-07); Kho lệch đã có ở trên
    var r = sg[k], d = ngayISO_(r.ngay) || ''; if (r.nhom === 'kho' && r.ket_qua === DGL.LOI && r.loai !== 'Kho lệch' && d.slice(0, 7) === thang) them('kho', tim(r.trach_nhiem || r.nguoi_giao), d, k.split('|')[1] + '|' + bo_dau_(r.san_pham), r.loai + ' · ' + r.san_pham + ': ' + (r.so_moi || r.so_lieu));
  });
  var dp = {}, so = null; klDongTab_().forEach(function (x) {
    if (x.loai !== GTR.ANH || !/^doi pho *:/.test(bo_dau_(x.ghi_chu)) || x.ngay < TT.DOI_PHO_TU || x.ngay.slice(0, 7) !== thang) return;
    so = so || gtrSo_(); if (x.tt === 'Không phải lỗi' || (so[x.khoa] || {}).ket_qua === 'Không phải lỗi') return;
    var hd = x.khoa.split('|')[2]; dp[hd] = 1; them('doi_pho', tim(x.nv), x.ngay, hd, x.ch + ': ' + (x.ghi_chu.replace(/^[^:]*: */, '') || 'ảnh không có tờ phiếu'), { anh: x.anh });
  });
  var gio = function (s) { return s ? klNgay_(giaTri_(s)) : null; }, now = new Date();
  docBang_('NT3', 'loi_hoa_don').forEach(function (r) {
    var d = ngayISO_(r.ngay) || ''; if (r.loai !== 'THIEU_ANH' || d.slice(0, 7) !== thang || dp[r.inv_id]) return;
    var a = gio(r.phat_hien_luc), b = gio(r.sua_luc) || now; if (a && (b - a) / 36e5 > TT.ANH_GIO) them('thieu_anh', tim(r.nv), d, r.inv_id || r.khoa, r.cua_hang + (r.sua_luc ? ': bổ sung sau ' + Math.round((b - a) / 36e5) + ' giờ' : ': chưa có ảnh'));
  });
  var gh = {}; docBangSheet_('NT1', 'toa_do_ch_one').forEach(function (r) { // lần ghim đầu của cửa hàng; ô sai số trống = sửa ghim sai, không tính
    if (gh[r.cua_hang_id]) return; gh[r.cua_hang_id] = 1; var d = ngayISO_(r.luc) || ''; if (d.slice(0, 7) === thang && String(r.sai_so_m) !== '') them('ghim', tim(r.nguoi_ghim), d, r.cua_hang_id, r.cua_hang + (r.sai_so_m === 'link' ? ' (dán link)' : ''));
  });
  kyLuat_({ id: '', vai: 'chu' }, { thang: thang }).dong.forEach(function (y) { var n = nv.filter(function (m) { return m.id === y.nv_id; })[0]; them('viec', n, y.ngay, thang + y.ma + (y.so_ngay ? 'C' : 'N'), y.loi + ' · ' + y.viec + ' · ' + y.mo_ta, { t: -y.tien, chay: !!y.dang_chay }); });
  return { ok: true, ds: ra, cong: cong, luc: bayGio_() };
}

/** Khoản máy tìm + khoản đã lưu → danh sách cuối cùng. tt: nhac (chưa áp dụng) | cho | duyet | bo */
function ttDs_(thang, xem) {
  var may = ttMay_(thang, xem), luu = {}, ds = [], nay = homNay_();
  docBangSheet_('NT3', TT.TAB).forEach(function (r) { if (String(r.thang).slice(0, 7) === thang) luu[r.khoa] = r; });
  var gop = function (x, r) { // đã duyệt / bỏ, hoặc nhập tay: giữ số lúc ghi
    var chot = r && (r.trang_thai === 'duyet' || r.trang_thai === 'bo');
    return { k: x ? x.k : r.khoa, nv: x ? x.nv : r.nv_id, ngay: x ? x.ngay : ngayISO_(r.ngay), l: x ? x.l : r.loai, nd: chot || !x ? r.noi_dung : x.nd, t: chot || !x ? soTien_(r.tien) : x.t, anh: x && x.anh || '', chay: !!(x && x.chay),
      tay: r && r.nguon === 'tay' ? r.tao_boi : '', ph: r ? r.phan_hoi : '', ph_luc: r ? r.phan_hoi_luc : '', ly: r ? r.ly_do : '', boi: r ? r.xu_ly_boi : '', xl_luc: r ? r.xu_ly_luc : '', tt: chot ? r.trang_thai : x && x.l !== 'viec' && x.ngay < TT.TU ? 'nhac' : 'cho' };
  };
  may.ds.forEach(function (x) { ds.push(gop(x, luu[x.k])); delete luu[x.k]; });
  Object.keys(luu).forEach(function (k) { var r = luu[k]; if (r.loai !== 'tron' && (r.nguon === 'tay' || r.trang_thai === 'duyet' || r.trang_thai === 'bo')) { ds.push(gop(null, r)); delete luu[k]; } });
  if (thang < nay.slice(0, 7) && thang >= TT.TU.slice(0, 7)) Object.keys(may.cong).forEach(function (id) { // thưởng tháng trọn vẹn: chỉ khi hết tháng
    var k = ['tron', id, thang].join('|'), r = luu[k], cho = !may.cong[id] || ds.some(function (x) { return x.nv === id && x.tt !== 'bo' && TT.MAT_TRON.indexOf(x.l) >= 0; });
    if (r && r.trang_thai) ds.push(gop(null, r)); else if (!cho) ds.push(gop({ k: k, nv: id, ngay: thang + '-28', l: 'tron', nd: may.cong[id] + ' ngày công', t: TT.LOAI.tron[1] }, r));
  });
  return ds.sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : a.k < b.k ? -1 : 1; });
}
function ttThang_(t) { return sllThang_(t); }
/** p: thang → khoản của mình; quản lý: người trong khối; Giám đốc + kế toán: mọi người. */
function ttXem_(nv, p) {
  var thang = ttThang_(p.thang), nguoi = {}, ds; ttNV_().forEach(function (n) { if (ttThay_(nv, n)) nguoi[n.id] = n; });
  ds = ttDs_(thang, true).filter(function (x) { return nguoi[x.nv]; });
  var tong = {}; Object.keys(nguoi).forEach(function (id) { tong[id] = { id: id, ten: vcTen_(nguoi[id]), cong: 0, tru: 0, cho: 0, nhac: 0 }; });
  ds.forEach(function (x) { var t = tong[x.nv]; if (x.tt === 'duyet') { if (x.t > 0) t.cong += x.t; else t.tru -= x.t; } else if (x.tt === 'cho') t.cho++; else if (x.tt === 'nhac') t.nhac++; x.duyet = x.tt !== 'nhac' && !x.chay && ttDuyetDuoc_(nv, nguoi[x.nv], x.l); });
  var nhieu = ttXemHet_(nv) || nv.vai === 'ql', loai = {}; Object.keys(TT.LOAI).forEach(function (l) { loai[l] = { ten: TT.LOAI[l][0], tien: TT.LOAI[l][1] }; });
  return { ok: true, thang: thang, tu: TT.TU, quyet: TT.QUYET.indexOf(thang) >= 0, loai: loai, ds: ds, toi: nv.id, nhieu: nhieu, tong: Object.keys(tong).map(function (k) { return tong[k]; }).sort(function (a, b) { return a.ten < b.ten ? -1 : 1; }), them: nhieu && homNay_() >= TT.TU ? TT.TAY : [] };
}

/* ---------- GHI ---------- */
function ttTab_() { var sh = tabMoi_('NT3', TT.TAB); if (sh.getLastRow() === 0) { sh.getRange(1, 1, sh.getMaxRows(), TT.COT.length).setNumberFormat('@'); sh.appendRow(TT.COT); } return sh; }
/** Ghi nhiều khoản: khoa có rồi thì sửa dòng, chưa có thì thêm. m = { khoa: {cột: giá trị} } */
function ttGhi_(m) {
  var sh = ttTab_(), v = sh.getDataRange().getValues(), iK = TT.COT.indexOf('khoa'), moi = [], co = {};
  var dong = function (r) { return TT.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); }); };
  for (var h = 1; h < v.length; h++) { var k = String(v[h][iK]); if (!m[k]) continue; co[k] = 1; var r = {}; TT.COT.forEach(function (c, i) { r[c] = giaTri_(v[h][i]); }); sh.getRange(h + 1, 1, 1, TT.COT.length).setNumberFormat('@').setValues([dong(Object.assign(r, m[k]))]); }
  Object.keys(m).forEach(function (k) { if (!co[k]) moi.push(dong(Object.assign({ khoa: k }, m[k]))); });
  if (moi.length) { var dau = v.length + 1; if (dau + moi.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), Math.max(200, moi.length)); sh.getRange(dau, 1, moi.length, TT.COT.length).setNumberFormat('@').setValues(moi); }
  SpreadsheetApp.flush();
}
function ttDong_(x, thang, n) { return { thang: thang, nv_id: x.nv, ten: vcTen_(n), ngay: x.ngay, loai: x.l, noi_dung: dlAnToan_(String(x.nd)), tien: x.t, nguon: x.tay ? 'tay' : 'may' }; }
function ttQL_(n, loai) { // người duyệt được khoản của n; khối chưa có quản lý → Giám đốc
  var ds = docBang_('NT1', 'nhan_vien').filter(function (q) { return q.trang_thai !== 'nghi' && q.chuc_vu !== 'Nghỉ việc' && q.id !== n.id; }), ql = ds.filter(function (q) { return q.vai !== 'chu' && ttDuyetDuoc_(q, n, loai); });
  return ql.length ? ql : ds.filter(function (q) { return q.vai === 'chu'; });
}
function ttBao_(gui, ds, td, nd) { if (!ds.length) return; try { tbThem_(vcTen_(gui), td, nd, 'nv', ds.map(function (n) { return n.id; }), ds.map(vcTen_).join(', '), 'thuong_tru'); } catch (e) {} }
function ttQuyet_(thang, loai) { // loai: các loại trong tin; ảnh đối phó trừ luôn
  var dp = loai.indexOf('doi_pho') >= 0, khac = loai.some(function (l) { return l !== 'doi_pho'; }); if (TT.QUYET.indexOf(thang) < 0 || !khac) return '';
  return '\nTháng ' + thang.slice(5) + ' trừ hay không do Giám đốc quyết cuối tháng.' + (dp ? ' Riêng ảnh đối phó trừ luôn.' : '');
}
function ttTien_(t) { return (t > 0 ? '+' : '-') + slSo_(Math.abs(t)) + ' đ'; }

/** p: thang, khoa: [..], kq 'duyet' | 'bo', ly_do */
function ttXuLy_(nv, p) {
  if (nv.vai !== 'chu' && nv.vai !== 'ql') return { ok: false, loi: 'Chỉ quản lý duyệt được.' };
  return dlKhoa_(function () {
    var khoa = [].concat(p.khoa || []).map(String), thang = ttThang_(p.thang), ly = dlAnToan_(String(p.ly_do || '').trim().slice(0, 300));
    if (['duyet', 'bo'].indexOf(p.kq) < 0 || !khoa.length || khoa.length > 100 || p.thang !== thang) throw slLoi_('Tải lại màn rồi thử lại.');
    if (p.kq === 'bo' && ly.length < 5) throw slLoi_('Ghi lý do bỏ (từ 5 chữ).');
    var co = {}, nguoi = {}, m = {}, bao = {}; ttDs_(thang).forEach(function (x) { co[x.k] = x; }); ttNV_().forEach(function (n) { nguoi[n.id] = n; });
    khoa.forEach(function (k) {
      var x = co[k], n = x && nguoi[x.nv]; if (!x) throw slLoi_('Có khoản không còn (lỗi đã được sửa). Tải lại màn.');
      if (x.tt === 'nhac') throw slLoi_('Áp dụng từ ' + nhanNgay_(TT.TU) + '/' + TT.TU.slice(0, 4) + ', trước đó chỉ nhắc.');
      if (x.chay) throw slLoi_('Việc chưa xong, số ngày chậm còn tăng nên chưa duyệt được.');
      if (!n || !ttDuyetDuoc_(nv, n, x.l)) throw slLoi_(x.l === 'viec' ? 'Khoản việc được giao do Giám đốc duyệt.' : 'Bạn không duyệt được khoản của người này.');
      if (x.tt === p.kq && !(x.ph && !(x.xl_luc > x.ph_luc))) return; // có phản hồi chưa xem: cho duyệt lại = giữ nguyên
      m[k] = Object.assign(ttDong_(x, thang, n), { trang_thai: p.kq, ly_do: ly, xu_ly_boi: vcTen_(nv), xu_ly_luc: bayGio_() });
      if (p.kq === 'duyet' || x.tt === 'duyet' || x.ph) (bao[n.id] = bao[n.id] || []).push(x);
    });
    if (!Object.keys(m).length) return { ok: true, so: 0 };
    ttGhi_(m);
    Object.keys(bao).forEach(function (id) { var a = bao[id], t = a.reduce(function (s, x) { return s + x.t; }, 0);
      ttBao_(nv, [nguoi[id]], p.kq === 'duyet' ? '📌 Thưởng / trừ thưởng: ' + a.length + ' khoản đã duyệt, ' + ttTien_(t) : '✅ Đã bỏ ' + a.length + ' khoản thưởng / trừ thưởng', a.slice(0, 8).map(function (x) { return '• ' + nhanNgay_(x.ngay) + ' · ' + TT.LOAI[x.l][0] + ' ' + ttTien_(x.t); }).join('\n') + (ly ? '\nLý do: ' + ly : '') + (p.kq === 'duyet' ? ttQuyet_(thang, a.map(function (x) { return x.l; })) + '\nChưa đồng ý thì bấm Phản hồi ở mục Thưởng / trừ.' : '')); });
    return { ok: true, so: Object.keys(m).length };
  });
}
/** Nhân viên phản hồi 1 khoản của mình. p: thang, khoa, noi_dung */
function ttPhanHoi_(nv, p) {
  return dlKhoa_(function () {
    var nd = dlAnToan_(String(p.noi_dung || '').trim().slice(0, 500)), thang = ttThang_(p.thang), x = ttDs_(thang).filter(function (y) { return y.k === String(p.khoa) && y.nv === nv.id; })[0];
    if (!x || p.thang !== thang) throw slLoi_('Không thấy khoản này. Tải lại màn.'); if (nd.length < 5) throw slLoi_('Ghi rõ phản hồi (từ 5 chữ).');
    if (x.tt === 'nhac') throw slLoi_('Khoản này chỉ nhắc, chưa trừ.'); if (x.tt === 'bo') throw slLoi_('Khoản này đã được bỏ.');
    if (x.ph && !(x.xl_luc > x.ph_luc)) throw slLoi_('Bạn đã phản hồi, đang chờ quản lý xem.');
    var r = ttDong_(x, thang, nv); if (x.tt === 'cho') r.trang_thai = 'cho'; else { delete r.noi_dung; delete r.tien; } r.phan_hoi = nd; r.phan_hoi_luc = bayGio_(); var m = {}; m[x.k] = r; ttGhi_(m);
    ttBao_(nv, ttQL_(nv, x.l), '💬 ' + vcTen_(nv) + ' phản hồi khoản ' + TT.LOAI[x.l][0].toLowerCase() + ' ngày ' + nhanNgay_(x.ngay), nd + '\n→ Xem ở mục Thưởng / trừ.');
    return { ok: true };
  });
}
/** Quản lý / kế toán thêm khoản tay. p: ma_su_kien, nv_id, ngay, loai, so_luong, tien, noi_dung */
function ttThem_(nv, p) {
  if (!ttXemHet_(nv) && nv.vai !== 'ql') return { ok: false, loi: 'Chỉ quản lý hoặc kế toán thêm được.' };
  return dlKhoa_(function () {
    var n = ttNV_().filter(function (y) { return y.id === p.nv_id; })[0], ngay = ngayISO_(p.ngay), l = String(p.loai || ''), nd = String(p.noi_dung || '').trim().slice(0, 300), msk = String(p.ma_su_kien || '').slice(0, 40), sl = Number(p.so_luong), t;
    if (!n || n.id === nv.id || !ttThay_(nv, n)) throw slLoi_('Chọn nhân viên.'); if (msk.length < 6) throw slLoi_('Mở lại ô thêm khoản.'); if (TT.TAY.indexOf(l) < 0) throw slLoi_('Chọn loại khoản.');
    if (!ngay || ngay > homNay_() || ngay.slice(0, 7) !== ttThang_(ngay.slice(0, 7))) throw slLoi_('Chọn ngày trong tháng này hoặc tháng trước.'); if (ngay < TT.TU) throw slLoi_('Áp dụng từ ' + nhanNgay_(TT.TU) + '/' + TT.TU.slice(0, 4) + '.');
    if (nd.length < 5) throw slLoi_('Ghi rõ nội dung (từ 5 chữ).');
    if (l === 'qua_date') { if (!(sl > 0 && sl <= 1000 && sl === Math.floor(sl))) throw slLoi_('Nhập số cái.'); t = TT.LOAI[l][1] * sl; nd = slSo_(sl) + ' cái · ' + nd; }
    else if (l === 'khac') { t = Number(p.tien); if (!t || t !== Math.floor(t) || Math.abs(t) > 5000000) throw slLoi_('Nhập số tiền, tối đa 5.000.000 đ.'); } else t = TT.LOAI[l][1];
    var k = 'tay|' + nv.id + '|' + msk; if (docBangSheet_('NT3', TT.TAB).some(function (r) { return r.khoa === k; })) return { ok: true, lap_lai: true };
    var luon = ttDuyetDuoc_(nv, n, l), m = {}, luc = bayGio_();
    m[k] = { thang: ngay.slice(0, 7), nv_id: n.id, ten: vcTen_(n), ngay: ngay, loai: l, noi_dung: dlAnToan_(nd), tien: t, nguon: 'tay', tao_boi: vcTen_(nv), tao_luc: luc, trang_thai: luon ? 'duyet' : 'cho', xu_ly_boi: luon ? vcTen_(nv) : '', xu_ly_luc: luon ? luc : '' }; ttGhi_(m);
    var ct = nhanNgay_(ngay) + ' · ' + nd + ' · ' + ttTien_(t);
    if (luon) ttBao_(nv, [n], '📌 Thưởng / trừ thưởng: ' + TT.LOAI[l][0].toLowerCase(), ct + ttQuyet_(ngay.slice(0, 7), [l]) + '\nChưa đồng ý thì bấm Phản hồi ở mục Thưởng / trừ.'); else ttBao_(nv, ttQL_(n, l), '📌 Chờ duyệt: ' + TT.LOAI[l][0].toLowerCase() + ' của ' + vcTen_(n), ct);
    return { ok: true, duyet: luon };
  });
}
