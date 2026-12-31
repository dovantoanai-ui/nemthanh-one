/**
 * LỆCH Ở ĐÂU, BỘ PHẬN ĐÓ GIẢI TRÌNH (V-261225-24, anh OK code 25/12/2026: "hạn trong 2 ngày còn lại ok code").
 *  - tien: sổ quỹ khác phải nộp quá SQ.CHO_LECH → quản lý giao hàng (trước 25/12 chiều là trưởng phòng sale); cửa hàng thu luôn mà phiếu ghi nợ → sale phụ trách cửa hàng + quản lý giao hàng (không báo người giao).
 *    Đơn giá trên phiếu khác bảng giá cửa hàng → cũng sale phụ trách + quản lý giao hàng (anh OK code 25/12/2026, lần 2). Dòng chưa có trong bảng giá vẫn ở Chốt ngày.
 *  - kho: Kho lệch / Đổi khác kho / Thu hồi khác kho → kho Hà Nội + quản lý Vận hành (32_kho_lech.js tính, màn Kho lệch).
 *  - anh: phiếu có hàng giao / thu hồi thiếu ảnh, ảnh mờ, ảnh không phải phiếu → kế toán bổ sung ảnh là xong, không phải giải trình, không chờ duyệt (anh 25/12/2026).
 * tien + kho: Chờ giải trình → Đã phản hồi → Đã xong. CHỈ Giám đốc đóng dòng hoặc hỏi thêm; riêng kho, máy so lại và tự đóng dòng đã hết lệch (51_danh_gia_lai.js, anh 30 + 31/12/2026). Không kết luận về người, không tự sửa vận đơn, không trừ lương từ đây.
 * Mọi câu trả lời của cả ba nhóm ở NT7.giai_trinh_one, mỗi dòng lệch 1 hàng; chat Kiểm soát hóa đơn bán đọc tab này nên chỉ THÊM cột ở cuối.
 * Sheet cũ: chỉ đổi cột "Tình trạng" tab LoiDoiChieu khi anh đóng dòng; ảnh mới đi qua cửa anh_hoadon của app cũ (link mới nối thêm, link cũ còn nguyên).
 * GTR.MO = false: chỉ Giám đốc thấy nhóm tien + anh, không gửi thông báo.
 */
var GTR = { MO: true, TAB: 'giai_trinh_one', TINH: 'lech_so_quy_one', TU: '2026-12-01', HAN: 2, ANH: 'Ảnh không phải phiếu', QUY: 'Sổ quỹ chưa khớp', LUON: 'Thu luôn mà ghi nợ', GIA: 'Khác bảng giá', THIEU: 'Phiếu chưa có ảnh',
  TT: { cho: 'Chờ giải trình', tra: 'Đã phản hồi', hoi: 'Cần bổ sung', xong: 'Đã xong' }, TEN: { tien: 'Thanh toán và giá', kho: 'Kho', anh: 'Ảnh hóa đơn' },
  LY: { tien: ['Khách chưa trả hết', 'Phiếu ghi sai', 'Nộp sang ngày khác', 'Lý do khác'], gia: ['Phiếu ghi sai', 'Bảng giá cũ', 'Giá khuyến mãi', 'Lý do khác'], kho: ['Sổ kho ghi sai', 'Vận đơn ghi sai', 'Hàng về sang ngày khác', 'Lý do khác'] },
  COT: ['khoa', 'nhom', 'ngay', 'loai', 'nguoi_giao', 'cua_hang', 'san_pham', 'ma_phieu', 'so_lieu', 'trang_thai', 'han', 'bao_luc', 'ly_do', 'giai_trinh', 'gt_nguoi', 'gt_luc', 'anh_moi', 'hoi_them', 'hoi_luc', 'trach_nhiem', 'ket_qua', 'dong_nguoi', 'dong_luc', 'ghi_tab', 'nhat_ky', 'so_moi', 'dg_luc', 'dg_kq'],
  COT_TINH: ['khoa', 'ngay', 'ten', 'phai', 'so', 'lech', 'don', 'ghi_chu', 'luc'] };

/* ---------- AI XEM NHÓM NÀO ---------- */
function gtrTP_(nv) { return nv.vai === 'ql' && klVanHanh_(nv); } // anh 25/12/2026: tiền + giá chuyển từ trưởng phòng sale sang quản lý giao hàng
function gtrNhom_(nv) {
  if (nv.vai === 'chu') return ['tien', 'kho', 'anh']; var a = klXem_(nv) ? ['kho'] : []; if (!GTR.MO) return a;
  if (gtrTP_(nv) || dsPB_(nv).indexOf('kinh-doanh') >= 0) a.unshift('tien'); if (dsPB_(nv).indexOf('ke-toan') >= 0) a.push('anh'); return a;
}
/** Sale chỉ thấy dòng thu luôn + khác bảng giá của cửa hàng mình phụ trách; ghi chú đọc từ sổ quỹ chỉ Giám đốc thấy. */
function gtrLoc_(nv, ds) {
  if (nv.vai === 'chu') return ds; var tp = gtrTP_(nv), tim = null;
  return ds.filter(function (x) {
    if (x.n !== 'tien' || tp) return true; if (x.l !== GTR.LUON && x.l !== GTR.GIA) return false;
    tim = tim || ttTim_(ntNV_()); var q = tim(x.tn); return !!q && q.id === nv.id;
  }).map(function (x) { if (x.l !== GTR.QUY) return x; var y = Object.assign({}, x); y.gc = ''; return y; });
}
function gtrNguoi_(nhom) {
  if (nhom === 'kho') return klNguoiBao_();
  return ntNV_().filter(function (n) { return nhom === 'tien' ? gtrTP_(n) : dsPB_(n).indexOf('ke-toan') >= 0; });
}

/* ---------- ĐỌC DÒNG LỆCH ---------- */
function gtrSo_() { var m = {}; gtrDem_('so', ['NT7.' + GTR.TAB], function () { return docBangSheet_('NT7', GTR.TAB); }).forEach(function (r) { if (r.khoa) m[r.khoa] = r; }); return m; }
/** Nhớ 15 phút, lượt đồng bộ 10 phút tính sẵn (04_dong_bo.js); bảng nào trong "theo" đổi phiên bản thì tính lại. */
function gtrDem_(ten, theo, fn) { var k = 'gtr|' + ten + '|' + homNay_() + '|' + ONE.PHIEN_BAN + '|' + theo.map(demBan_).join('|'), d = demLay_(k); if (!d) { d = fn(); demGhi_(k, d, 900); } return d; }
function gtrDau_(n) { return (n > 0 ? '+' : '') + slSo_(n); }
function gtrNguon_(nhom, so) {
  return gtrDem_(nhom, ['VDS.' + KL.TAB, 'NT4.kho_lech_tinh_one', 'NT5.' + GTR.TINH, 'NT3.hoa_don_gan_day', 'NT3.' + SL.TAB, 'NT1.cua_hang', 'NT1.bang_gia'], function () { return gtrNguon0_(nhom, so); });
}
/** Các dòng đang lệch của 1 nhóm, chưa kèm giải trình. so: [[nhãn, giá trị]…]; kq: đã đóng trên Sheet LoiDoiChieu. */
function gtrNguon0_(nhom, so) {
  if (nhom === 'kho') { var bo = slNguon_(so).bo; return klTatCa_(so).map(function (x) {
    return { k: x.khoa, n: nhom, l: x.loai, ng: x.ngay, nv: x.nv, ch: '', sp: x.sp, so: dglSo_(x.loai, x.kho, x.vd, x.chenh), gc: x.ghi_chu, tn: x.nv, tab: x.tab, kq: x.tt !== 'Mở' ? x.tt : bo['hang|' + x.khoa] ? 'Không phải lỗi' : '' }; // anh đóng ở Chốt ngày cũng tính
  }); }
  if (nhom === 'tien') {
    var ds = docBangSheet_('NT5', GTR.TINH).filter(function (r) { return r.khoa; }).map(function (r) {
      var l = soTien_(r.lech), don = []; try { don = JSON.parse(r.don || '[]'); } catch (e) {}
      return { k: String(r.khoa), n: nhom, l: GTR.QUY, ng: ngayISO_(r.ngay), nv: r.ten, ch: '', sp: '', so: [['Phải nộp', slSo_(soTien_(r.phai)) + ' đ'], ['Sổ ghi', slSo_(soTien_(r.so)) + ' đ'], [l < 0 ? 'Thiếu' : 'Thừa', slSo_(Math.abs(l)) + ' đ']], gc: r.ghi_chu, don: don, tn: '' };
    });
    var ch = {}; docBang_('NT1', 'cua_hang').forEach(function (r) { var t = bo_dau_(r.sieu_thi); if (t && !ch[t]) ch[t] = bo_dau_(r.thanh_toan); });
    var H = slHoaDon_(), sua = slNguon_(so), anh = {}, nay = homNay_(); H.forEach(function (r) { if (r.inv_id && r.link_anh && !anh[r.inv_id]) anh[r.inv_id] = String(r.link_anh).slice(0, 700); });
    H.forEach(function (r) {
      var d = ngayISO_(r.ngay); if (d < GTR.TU || d > nay || !r.row_id || sua.bo['gia|' + r.row_id] || bo_dau_(r.tinh_trang).replace(/\s+/g, '') !== 'giao') return; var g = cnGia_(r, sua); if (!g.lech) return;
      ds.push({ k: d + '|GIA|' + r.row_id, n: nhom, l: GTR.GIA, ng: d, nv: r.nguoi_giao || '', ch: r.cua_hang, sp: r.san_pham + ' × ' + slSo_(g.q), hd: String(r.inv_id || ''), so: [['Phiếu ghi', slSo_(Math.round(g.a)) + ' đ'], ['Bảng giá', slSo_(g.g) + ' đ'], ['Chênh cả dòng', gtrDau_(Math.round((g.a - g.g) * g.q)) + ' đ']], gc: '', anh: anh[r.inv_id] || '', tn: r.nv_quan_ly || '' });
    });
    return ds.concat(tlTim_(H, ch, sua.bo, TL.TU, homNay_()).map(function (x) {
      return { k: x.ngay + '|THULUON|' + x.hd, n: nhom, l: GTR.LUON, ng: x.ngay, nv: x.nv, ch: x.ch, sp: '', hd: x.hd, so: [['Tiền phiếu', slSo_(x.tien) + ' đ'], ['Cửa hàng khai', 'Thu luôn'], ['Phiếu ghi', x.tt.indexOf('mot phan') === 0 ? 'Thu một phần' : 'Chưa thu']], gc: '', anh: x.anh || '', tn: x.ql };
    }));
  }
  var ra = klDongTab_().filter(function (x) { return x.loai === GTR.ANH; }).map(function (x) {
    return { k: x.khoa, n: nhom, l: /mo|toi/.test(bo_dau_(x.phieu).split(/[ ,]/)[0]) ? 'Ảnh mờ' : GTR.ANH, ng: x.ngay, nv: x.nv, ch: x.ch, sp: x.sp, hd: x.khoa.split('|')[2], so: [['Ảnh hiện có', x.phieu]], gc: x.ghi_chu, anh: x.anh, tn: '', tab: 1, kq: x.tt === 'Mở' ? '' : x.tt };
  }), ph = {}, nay = homNay_();
  docBang_('NT3', 'hoa_don_gan_day').forEach(function (r) { // hết ngày mà phiếu vẫn chưa có link ảnh
    var d = ngayISO_(r.ngay), tt = bo_dau_(r.tinh_trang).replace(/\s+/g, ''); if (!r.inv_id || d < GTR.TU || d >= nay) return;
    var x = ph[r.inv_id] = ph[r.inv_id] || { k: d + '|THIEUANH|' + r.inv_id, n: nhom, l: GTR.THIEU, ng: d, nv: r.nguoi_giao || '', ch: r.cua_hang, sp: '', hd: String(r.inv_id), so: [], gc: '', anh: '', tn: '' }, a = String(r.link_anh || '');
    if (/https?:/.test(a)) x.anh = a; else if (a) x.gc = a.slice(0, 200); if (tt === 'giao' || tt === 'thuhoi') { x.co = 1; x.sp = [x.sp, r.san_pham + ' ' + r.so_luong].filter(String).join(', '); }
  });
  Object.keys(ph).forEach(function (k) { if (ph[k].co && !ph[k].anh) ra.push(ph[k]); });
  return ra;
}
/** Dòng lệch + giải trình. tt: cho | hoi | tra | xong. Đã trả lời mà nguồn hết lệch thì vẫn chờ Giám đốc duyệt, không tự đóng. */
function gtrDong_(nhoms) {
  var so = gtrSo_(), co = {}, tu = ngayLui_(30), nay = homNay_(), ma = {}; Object.keys(GTR.TT).forEach(function (k) { ma[GTR.TT[k]] = k; });
  var gan = function (x, s) {
    x.kq = s.ket_qua === DGL.CC ? DGL.CC : x.kq || s.ket_qua || ''; if (x.n === 'kho') { x.sm = dglTach_(s.so_moi); x.sl = String(s.dg_luc || '').replace('T', ' ').slice(0, 16); x.dk = s.dg_kq || ''; x.ghi = String(s.ghi_tab || ''); } x.tt = x.kq ? 'xong' : ma[s.trang_thai] || 'cho'; x.han = s.han || ''; x.qua = (x.tt === 'cho' || x.tt === 'hoi') && !!x.han && x.han < nay;
    x.ly = s.ly_do || ''; x.gt = s.giai_trinh || ''; x.gn = s.gt_nguoi || ''; x.gl = String(s.gt_luc || '').replace('T', ' ').slice(0, 16); x.am = s.anh_moi || ''; x.hoi = s.hoi_them || ''; x.hl = String(s.hoi_luc || '').replace('T', ' ').slice(0, 16);
    x.lg = x.l === GTR.GIA ? 'gia' : ''; x.tn = s.trach_nhiem || x.tn || ''; x.dn = x.kq ? s.dong_nguoi || '' : ''; x.bao = s.bao_luc || ''; return x;
  }, ds = [];
  nhoms.forEach(function (n) { gtrNguon_(n, so).forEach(function (x) { co[x.k] = 1; ds.push(gan(x, so[x.k] || {})); }); });
  Object.keys(so).forEach(function (k) {
    var s = so[k]; if (co[k] || nhoms.indexOf(s.nhom) < 0 || (!s.ket_qua && !s.gt_luc)) return;
    var x = gan({ k: k, n: s.nhom, l: s.loai, ng: ngayISO_(s.ngay), nv: s.nguoi_giao, ch: s.cua_hang, sp: s.san_pham, hd: s.ma_phieu, so: dglTach_(s.so_lieu), gc: '', anh: '' }, s);
    if (x.tt !== 'xong') { x.tt = 'tra'; x.qua = false; x.het = 1; } ds.push(x);
  });
  return ds.filter(function (x) { return x.tt !== 'xong' || x.ng >= tu; }).sort(function (a, b) { return a.ng < b.ng ? 1 : a.ng > b.ng ? -1 : a.nv < b.nv ? -1 : a.nv > b.nv ? 1 : a.k < b.k ? -1 : 1; });
}
/** p.nhom: chỉ 1 nhóm (màn Kho lệch). */
function gtrDs_(nv, p) {
  var ns = gtrNhom_(nv).filter(function (n) { return !p.nhom || n === p.nhom; }); if (!ns.length) return { ok: false, loi: 'Không có quyền.' };
  var kho = {}; if (ns.indexOf('kho') >= 0) try { kho = JSON.parse(PropertiesService.getScriptProperties().getProperty('ONE_KL_SO') || '{}'); } catch (e) {}
  var ds = gtrLoc_(nv, gtrDong_(ns)), xong = 0;
  return { ok: true, nhom: ns, ten: GTR.TEN, ly: GTR.LY, mo: GTR.MO, duyet: nv.vai === 'chu', doi_nguoi: nv.vai === 'chu' || (nv.vai === 'ql' && klVanHanh_(nv)), nay: homNay_(), chua_so: kho.ds || [], cham: [], cham_goi: 0, /* app bản cũ còn đọc 2 ô này */ luc: String(kho.luc || '').replace('T', ' ').slice(0, 16),
    dong: ds.filter(function (x) { return x.tt !== 'xong' || ++xong <= 150; }).map(dglGon_) };
}

/* ---------- GHI ---------- */
/** ds: [{x: dòng lệch, moi: {cột: giá trị}, nk: việc}]. Hàng chưa có thì thêm kèm số liệu lúc đó. */
function gtrLuu_(ds, ai) {
  if (!ds.length) return; var sh = tabMoi_('NT7', GTR.TAB); if (sh.getLastRow() === 0) { sh.getRange(1, 1, sh.getMaxRows(), GTR.COT.length).setNumberFormat('@'); sh.appendRow(GTR.COT); }
  var v = sh.getDataRange().getValues(), o = {}, them = [], luc = bayGio_();
  if (v[0].length < GTR.COT.length) { var rong = sh.getMaxColumns(); if (rong < GTR.COT.length) sh.insertColumnsAfter(rong, GTR.COT.length - rong); sh.getRange(1, 1, 1, GTR.COT.length).setValues([GTR.COT]); }
  for (var h = 1; h < v.length; h++) o[String(v[h][0])] = h;
  ds.forEach(function (d) {
    var x = d.x, h = o[x.k], r = {};
    if (h) GTR.COT.forEach(function (c, i) { r[c] = v[h][i] == null ? '' : giaTri_(v[h][i]); });
    else r = { khoa: x.k, nhom: x.n, ngay: x.ng, loai: x.l, nguoi_giao: x.nv, cua_hang: x.ch, san_pham: x.sp, ma_phieu: x.hd, so_lieu: x.so.map(function (s) { return s[0] + ': ' + s[1]; }).join('; '), trang_thai: GTR.TT.cho, trach_nhiem: x.tn };
    if (d.nk) { var nk = [], cu = {}; try { nk = JSON.parse(r.nhat_ky || '[]'); } catch (e) {} Object.keys(d.moi).forEach(function (c) { if (r[c]) cu[c] = r[c]; }); nk.push({ luc: luc, ai: ai, viec: d.nk, cu: cu, moi: d.moi }); r.nhat_ky = JSON.stringify(nk.slice(-20)); }
    Object.assign(r, d.moi); var a = GTR.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); });
    if (h) sh.getRange(h + 1, 1, 1, a.length).setNumberFormat('@').setValues([a]); else them.push(a);
  });
  if (them.length) { var d0 = sh.getLastRow() + 1; if (d0 + them.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), them.length + 200); sh.getRange(d0, 1, them.length, GTR.COT.length).setNumberFormat('@').setValues(them); }
  SpreadsheetApp.flush(); demMoi_('NT7.' + GTR.TAB);
}
/** Ảnh phiếu kế toán gắn. Phiếu nhập trên One còn thiếu ảnh → đi đường bổ sung ảnh sẵn có; còn lại gửi thẳng cửa anh_hoadon (msk giữ nguyên khi gửi lại nên không ra hai file). */
function gtrAnh_(nv, x, tep, msk) {
  if (!tep.b64 || !/^image\/(jpeg|png|webp)$/.test(String(tep.mime || ''))) throw slLoi_('Cần 1 ảnh chụp phiếu.'); if (msk.length < 6) throw slLoi_('Mở lại rồi gửi ảnh.');
  if (!x.hd) throw slLoi_('Không rõ mã phiếu.'); var d = hdcDoc_(x.hd);
  if (d && !d.ds[0].tep_id) { var k = hdcBoSungAnh_(nv, { ma: x.hd, tep: tep }, true); if (!k.ok) throw slLoi_(k.loi); return hdcDoc_(x.hd).ds[0].anh; }
  var r = hdcPost_({ loai: 'anh_hoadon', anh: 'data:' + tep.mime + ';base64,' + tep.b64, hdId: x.hd, ngay: x.ng, tenCH: x.ch, anhId: x.hd + '-kt-' + msk });
  if (!r.ok || !r.link || (r.ghi && r.ghi.ok === false)) throw slLoi_('Ảnh chưa lên được, bấm gửi lại.'); return r.link;
}
/** p: nhom, khoa [..], viec: tra (ly_do, noi_dung, tep, ma_su_kien) | hoi (noi_dung) | dong (ket_qua) | nguoi (noi_dung). tra + nguoi: bộ phận; hoi + dong: chỉ Giám đốc. */
function gtrGhi_(nv, p) {
  var chu = nv.vai === 'chu', viec = p.viec, nhom = String(p.nhom || ''), ten = vcTen_(nv), nd = ntChu_(p.noi_dung, 500), ks = [].concat(p.khoa || []).map(String).filter(function (k, i, a) { return k && a.indexOf(k) === i; }).slice(0, 100), viecTen = { mo: 'mở lại', tra: 'giải trình', hoi: 'hỏi thêm', dong: 'đóng dòng', nguoi: 'đổi người chịu trách nhiệm' };
  if (gtrNhom_(nv).indexOf(nhom) < 0) return { ok: false, loi: 'Không có quyền.' }; if (!viecTen[viec] || !ks.length) return { ok: false, loi: 'Lệnh sai.' };
  if ((viec === 'hoi' || viec === 'dong' || viec === 'mo') && !chu) return { ok: false, loi: 'Chỉ Giám đốc duyệt và đóng dòng.' };
  if (viec === 'nguoi' && (nhom !== 'kho' || !(chu || (nv.vai === 'ql' && klVanHanh_(nv))))) return { ok: false, loi: 'Chỉ quản lý làm được việc này.' };
  if (viec === 'mo') { if (nhom !== 'kho') return { ok: false, loi: 'Lệnh sai.' }; var km = dglMo_(ks, ten, 'mo'); if (km.ok) nhatKy_(nv.id, 'giai_trinh_mo', 'NT7.' + GTR.TAB, ks.join(', ').slice(0, 2000), null, km.moi); return km; }
  var kiem = function () { var ds = gtrLoc_(nv, gtrDong_([nhom])).filter(function (x) { return ks.indexOf(x.k) >= 0; }); if (ds.length !== ks.length) throw slLoi_('Có dòng không còn trong danh sách. Tải lại rồi làm tiếp.'); if (ds.some(function (x) { return x.tt === 'xong'; })) throw slLoi_('Có dòng đã đóng rồi. Tải lại rồi làm tiếp.'); return ds; };
  try {
    var moi, luc = bayGio_(), link = '';
    if (viec === 'tra') {
      if (p.tep) { if (nhom !== 'anh' || ks.length !== 1) throw slLoi_('Mỗi lần gắn ảnh cho 1 phiếu.'); link = gtrAnh_(nv, kiem()[0], p.tep, String(p.ma_su_kien || '').replace(/[^\w-]/g, '').slice(0, 40)); } // gửi ảnh ngoài khóa
      else if (nhom === 'anh') throw slLoi_('Chọn ảnh phiếu.'); else { if (GTR.LY[nhom].concat(nhom === 'tien' ? GTR.LY.gia : []).indexOf(p.ly_do) < 0) throw slLoi_('Chọn lý do.'); if (nd.length < 5) throw slLoi_('Ghi rõ thêm (ít nhất 5 chữ).'); }
      moi = { trang_thai: GTR.TT.tra, ly_do: link ? 'Đã gắn ảnh mới' : p.ly_do, giai_trinh: nd, gt_nguoi: ten, gt_luc: luc }; if (nhom === 'kho') Object.assign(moi, { so_moi: '', dg_luc: '', dg_kq: '' }); if (link) Object.assign(moi, { anh_moi: link, trang_thai: GTR.TT.xong, ket_qua: 'Đã sửa', dong_nguoi: ten, dong_luc: luc });
    } else if (viec === 'hoi') { if (nd.length < 5) throw slLoi_('Ghi rõ cần hỏi gì (ít nhất 5 chữ).'); moi = { trang_thai: GTR.TT.hoi, hoi_them: nd, hoi_luc: luc, han: ngayCong_(homNay_(), GTR.HAN) }; }
    else if (viec === 'nguoi') { if (dsChon_().nguoi.indexOf(nd) < 0) throw slLoi_('Chọn người trong danh sách nhân viên.'); moi = { trach_nhiem: nd }; }
    else { if (KL.DONG.concat(nhom === 'kho' ? [DGL.LOI] : []).indexOf(p.ket_qua) < 0) throw slLoi_('Chọn cách đóng dòng.'); moi = { trang_thai: GTR.TT.xong, ket_qua: p.ket_qua, dong_nguoi: ten, dong_luc: luc }; }
    var kq = dlKhoa_(function () {
      var ds = kiem(), loi = []; if (viec === 'tra' && !link && ds.some(function (x) { return GTR.LY[x.lg || nhom].indexOf(p.ly_do) < 0; })) throw slLoi_('Lý do này không dùng cho dòng đang chọn.');
      if (viec === 'dong' || link) loi = moi.ket_qua === DGL.LOI ? [] : gtrDongTab_(ds.filter(function (x) { return x.tab; }), dglTab_(moi.ket_qua)); // ghi Sheet trước: hai nơi không lệch nhau
      if (link && loi.length) { Object.assign(moi, { trang_thai: GTR.TT.tra, ket_qua: '', dong_nguoi: '', dong_luc: '' }); loi = []; } // Sheet vừa đổi: ảnh đã lên, để chờ Giám đốc đóng
      var dc = ds.filter(function (x) { return loi.indexOf(x.k) < 0; });
      gtrLuu_(dc.map(function (x) { return { x: x, moi: moi.ket_qua && moi.ket_qua !== DGL.LOI && x.tab ? Object.assign({ ghi_tab: '1' }, moi) : moi, nk: viecTen[viec] }; }), ten);
      nhatKy_(nv.id, 'giai_trinh_' + viec, 'NT7.' + GTR.TAB, dc.map(function (x) { return x.k; }).join(', ').slice(0, 2000), null, moi);
      return { ok: true, xong: dc.map(function (x) { return x.k; }), hong: loi, ds: dc, moi: moi };
    });
    if (kq.ok && viec === 'hoi' && (GTR.MO || nhom === 'kho')) try { gtrGuiNhom_(nhom, kq.ds, function (n) { return '💬 Giám đốc hỏi thêm ' + n + ' dòng · ' + GTR.TEN[nhom]; }, nd + '\nHạn trả lời: hết ngày ' + nhanNgay_(moi.han) + '.'); } catch (e) { kq.chua_bao = true; }
    delete kq.ds; return kq;
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}
/** Đổi cột "Tình trạng" tab LoiDoiChieu cho các dòng anh đóng. Trả khóa của dòng không ghi được. */
function gtrDongTab_(ds, kq) {
  if (!ds.length) return []; var t = klTab_(), hang = {}, hong = []; t.v.forEach(function (r, i) { if (i) hang[String(r[12])] = i; });
  ds.forEach(function (x) { var i = hang[x.k]; if (!i || String(t.v[i][10] || 'Mở') !== 'Mở' || String(t.sh.getRange(i + 1, 13).getValue()) !== x.k) hong.push(x.k); else t.sh.getRange(i + 1, 11).setValue(kq); });
  SpreadsheetApp.flush(); demMoi_('VDS.' + KL.TAB); return hong;
}

/* ---------- TÍNH SỔ QUỸ + THÔNG BÁO: chạy sau mỗi lượt so kho 7h, 13h, 19h ---------- */
function gtrTinhQuy_() {
  var ng = {}, ra = [], tu = ngayLui_(60), nay = homNay_(), luc = bayGio_(); if (tu < GTR.TU) tu = GTR.TU;
  docBangSheet_('NT5', SQ.DOC).forEach(function (r) { var d = ngayISO_(r.ngay); if (d && d >= tu && d < nay) ng[d] = 1; });
  Object.keys(ng).sort().forEach(function (d) {
    var sq = sqNgay_(d), D = ntDon_(d), B = ntBang_(d); Object.keys(sq.nguoi).forEach(function (id) { if (!D[id]) D[id] = { id: id, ten: sq.nguoi[id].ten, hd: [], dl: [], phan: [] }; });
    Object.keys(D).forEach(function (id) {
      var k = ntTinh_(D[id], B[id], d), s = sqSo_(k, sq); if (s.tt !== 'lech') return;
      ra.push({ khoa: d + '|SOQUY|' + id, ngay: d, ten: k.ten, phai: k.phai, so: s.tien, lech: s.lech, don: JSON.stringify(k.hd.concat(k.dl).map(function (x) { return { ch: x.ch, tien: x.tien, anh: x.anh || '' }; })).slice(0, 45000), ghi_chu: s.gc, luc: luc });
    });
  });
  ghiObj_('NT5', GTR.TINH, GTR.COT_TINH, ra); demMoi_('NT5.' + GTR.TINH); return ra.length;
}
/** Gửi 1 tin cho bộ phận; nhóm tien gửi thêm riêng từng sale các dòng thu luôn + khác bảng giá của cửa hàng mình. Không tìm được người → Giám đốc. */
function gtrGuiNhom_(nhom, ds, td, nd) {
  var lien = nhom === 'kho' ? 'kho_lech' : 'giai_trinh:' + nhom, nguoi = gtrNguoi_(nhom), gui = function (a, n, them) { tbThem_('NemThanh One', td(n), nd + (them || ''), 'nv', a.map(function (x) { return x.id; }), a.map(vcTen_).join(', '), lien); }, da = {};
  if (nguoi.length) gui(nguoi, ds.length); else gui(docBang_('NT1', 'nhan_vien').filter(function (x) { return x.vai === 'chu'; }), ds.length, '\nChưa tìm được người nhận ở bộ phận này, kiểm lại Danh mục nhân viên.');
  if (nhom !== 'tien') return; nguoi.forEach(function (x) { da[x.id] = 1; }); var tim = ttTim_(ntNV_()), theo = {};
  ds.forEach(function (x) { var q = (x.l === GTR.LUON || x.l === GTR.GIA) && tim(x.tn); if (!q || da[q.id]) return; var t = theo[q.id] = theo[q.id] || { q: q, n: 0, gia: 0 }; t.n++; if (x.l === GTR.GIA) t.gia++; });
  Object.keys(theo).forEach(function (id) { tbThem_('NemThanh One', td(theo[id].n), ['Cửa hàng bạn phụ trách:', theo[id].n - theo[id].gia ? '• ' + (theo[id].n - theo[id].gia) + ' phiếu thu luôn mà ghi chưa thu' : '', theo[id].gia ? '• ' + theo[id].gia + ' dòng giá khác bảng giá' : ''].filter(String).join('\n') + '\n→ Mở mục Cần giải trình để trả lời.', 'nv', [id], vcTen_(theo[id].q), lien); });
}
/** Mỗi nhóm nhiều nhất 1 tin / ngày: dòng mới + dòng quá hạn. Ghi sổ TRƯỚC, gửi sau; gửi lỗi thì trả dấu để lượt sau gửi lại. */
function gtrBao_() {
  if (!GTR.MO) return 0; var pr = PropertiesService.getScriptProperties(), nay = homNay_(), da = {}, n = 0, loi = ''; try { da = JSON.parse(pr.getProperty('ONE_GTR_BAO') || '{}'); } catch (e) {}
  ['tien', 'kho', 'anh'].forEach(function (nhom) {
    try {
      var ds = gtrDong_([nhom]), so = gtrSo_(); // anh đóng thẳng trên Sheet → chép kết quả sang bảng giải trình
      gtrLuu_(ds.filter(function (x) { return x.tt === 'xong' && so[x.k] && !so[x.k].ket_qua; }).map(function (x) { return { x: x, moi: { trang_thai: GTR.TT.xong, ket_qua: x.kq }, nk: 'đóng ở nơi khác' }; }), 'Sheet / Chốt ngày');
      if (da[nhom] === nay) return; var moi = ds.filter(function (x) { return x.tt === 'cho' && !x.bao; }), qua = ds.filter(function (x) { return x.qua; }), han = ngayCong_(nay, GTR.HAN); if (!moi.length && !qua.length) return;
      gtrLuu_(moi.map(function (x) { return { x: x, moi: { bao_luc: bayGio_(), han: han } }; }), '');
      var nd = moi.slice(0, 10).map(function (x) { return '• ' + [nhanNgay_(x.ng), x.nv, x.ch, x.n === 'anh' ? '' : x.sp, x.l].filter(String).join(' · '); }).join('\n') + (moi.length > 10 ? '\n… và ' + (moi.length - 10) + ' dòng nữa' : '') + (moi.length ? '\nHạn: hết ngày ' + nhanNgay_(han) + '.' : '') + (qua.length ? '\n⏰ ' + qua.length + ' dòng đã quá hạn trả lời.' : '');
      try { gtrGuiNhom_(nhom, moi.concat(qua), function (k) { return (moi.length ? '📋 ' : '⏰ ') + GTR.TEN[nhom] + ': ' + k + (nhom === 'anh' ? (moi.length ? ' phiếu cần bổ sung ảnh' : ' phiếu quá hạn bổ sung ảnh') : moi.length ? ' dòng cần giải trình' : ' dòng quá hạn giải trình'); }, nd.trim()); }
      catch (e) { gtrLuu_(moi.map(function (x) { return { x: x, moi: { bao_luc: '', han: '' } }; }), ''); throw e; }
      da[nhom] = nay; pr.setProperty('ONE_GTR_BAO', JSON.stringify(da)); n++;
    } catch (e) { loi = String(e && e.message || e); }
  });
  if (loi) throw new Error(loi); return n;
}
function gtrQuet_() {
  var bd = Date.now(), n = '', loi = '', tin = ''; try { demMoi_('NT4.kho_lech_tinh_one'); n = gtrTinhQuy_(); try { var bc = dglBoCham_(), dg = dglChay_(null, 10); if (bc) dglBaoCham_(); tin = dg.ok ? 'so lại kho: ' + (bc ? 'mở lại ' + bc + ' dòng châm chước, ' : '') + 'đóng ' + dg.dem.het + ', còn ' + (dg.dem.con + dg.dem.chua) + (dg.loi ? ', lỗi ' + dg.loi + ' ngày' : '') + ' · ' : dg.loi + ' · '; } catch (e) { tin = 'so lại kho lỗi: ' + String(e && e.message || e).slice(0, 150) + ' · '; } tin += gtrBao_() + ' nhóm có tin'; } catch (e) { loi = String(e && e.message || e); }
  tabMoi_('NT8', 'log_dong_bo').appendRow([bayGio_(), 'giai_trinh', 'NT5.' + SQ.DOC, 'NT5.' + GTR.TINH, n, Math.round((Date.now() - bd) / 1000), loi, tin]);
}
/** "Không phải lỗi" ở Chốt ngày cho lệch kho, giá khác bảng giá, hoặc cửa hàng thu luôn mà ghi nợ = đóng dòng giải trình → chỉ Giám đốc. k: slKeHoach_ */
function gtrCuaChu_(k) {
  if (k.khoa.indexOf('hang|') === 0) return true;
  if (k.khoa.indexOf('gia|') === 0) { var g = docBang_('NT3', 'hoa_don_gan_day').filter(function (r) { return 'gia|' + r.row_id === k.khoa; })[0]; return !!g && cnGia_(g, slNguon_()).lech; }
  if (k.khoa.indexOf('thu|') !== 0) return false; var t = bo_dau_(k.cua_hang);
  return docBang_('NT1', 'cua_hang').some(function (r) { return bo_dau_(r.sieu_thi) === t && bo_dau_(r.thanh_toan).indexOf('luon') >= 0; });
}
/** Nhắc đứng ở đầu chuông và dải trên màn của bộ phận tới khi trả lời hết (anh 25/12: tin gửi 1 lần, mở chuông là tính đã đọc nên mất nhắc). */
function gtrNhac_(nv) {
  if (nv.vai === 'chu') return [];
  return gtrNhom_(nv).map(function (n) {
    var ds = gtrLoc_(nv, gtrDong_([n])).filter(function (x) { return x.tt === 'cho' || x.tt === 'hoi'; }); if (!ds.length) return null;
    var qua = ds.filter(function (x) { return x.qua; }).length, hoi = ds.filter(function (x) { return x.tt === 'hoi'; }).length, loai = {}, hans = ds.map(function (x) { return x.han; }).filter(String).sort(), han = hans[0]; ds.forEach(function (x) { loai[x.l] = (loai[x.l] || 0) + 1; }); var ls = Object.keys(loai);
    return { loai: 'gt', lien: n === 'kho' ? 'kho_lech' : 'giai_trinh:' + n, can: true, tre: qua > 0, so: ds.length, td: '📋 ' + GTR.TEN[n] + ': ' + ds.length + (n === 'anh' ? ' phiếu cần bổ sung ảnh' : ' dòng cần giải trình'), nut: n === 'anh' ? 'Bổ sung' : 'Trả lời',
      nd: [ls.length > 1 ? ls.map(function (l) { return l + ' ' + loai[l]; }).join(', ') : '', qua ? qua + ' dòng quá hạn' : han ? (hans[hans.length - 1] !== han || hans.length < ds.length ? 'Hạn sớm nhất: hết ngày ' : 'Hạn: hết ngày ') + nhanNgay_(han) : '', hoi ? 'Giám đốc hỏi thêm ' + hoi + ' dòng' : ''].filter(String).join(' · ') };
  }).filter(Boolean);
}
/** Số dòng đã trả lời chờ anh duyệt (chuông cá nhân của Giám đốc). */
function gtrCho_() { return docBangSheet_('NT7', GTR.TAB).filter(function (r) { return r.trang_thai === GTR.TT.tra && !r.ket_qua; }).length; }
