/**
 * ĐÁNH GIÁ LẠI LỆCH KHO SAU KHI KHO TRẢ LỜI (V-261230-07). Anh 31/12/2026: không châm chước, "phải khớp hàng theo số lượng hàng ngày" (V-261231-06).
 * Chỉ xét dòng nhóm kho đã được trả lời: so lại sổ kho với vận đơn theo số HIỆN TẠI.
 *  - hết lệch → máy đóng "Đã sửa"
 *  - còn lệch, dù 1 gói → để mở, chờ Giám đốc: Hỏi thêm / Tính lỗi. Tính lỗi: không đụng Sheet cũ, 37_thuong_tru.js tạo khoản trừ chờ duyệt.
 * Người giao chưa có sổ kho trong ngày thì KHÔNG coi là hết lệch. Dòng Giám đốc mở lại thì máy không tự đóng nữa, tới khi kho trả lời lại.
 * Chạy: ngay sau khi kho trả lời (gtr_lai, app gọi) và mỗi lượt 7h, 13h, 19h (gtrQuet_).
 */
var DGL = { NGAY: 6, CC: 'Châm chước', LOI: 'Tính lỗi', MAY: 'Máy so lại' };
/** Chữ ghi vào cột Tình trạng tab LoiDoiChieu ('' = không ghi). DGL.CC chỉ còn để nhận ra dòng cũ. */
function dglTab_(kq) { return kq === DGL.CC ? 'Không phải lỗi' : kq === DGL.LOI ? '' : kq; }
/** Số liệu 1 dòng lệch kho: [[nhãn, giá trị]…] */
function dglSo_(loai, kho, vd, chenh) {
  var t = { 'Kho lệch': ['Kho: đi − về', 'Giao + Tặng'], 'Đổi khác kho': ['Kho nhận cũ', 'Vận đơn đổi'], 'Thu hồi khác kho': ['Kho thu hồi', 'Vận đơn thu hồi'] }[loai];
  return [[t[0], slSo_(kho)], [t[1], slSo_(vd)], ['Chênh', gtrDau_(chenh) + ' gói']];
}
function dglChu_(so) { return so.map(function (s) { return s[0] + ': ' + s[1]; }).join('; '); }
function dglTach_(s) { return String(s || '').split('; ').filter(String).map(function (t) { var i = t.lastIndexOf(': '); return [t.slice(0, i), t.slice(i + 2)]; }); }

/** Đọc lại sổ kho + vận đơn các ngày. Trả { ngày: kết quả klSoNgay_ }, ngày đọc lỗi thì không có. */
function dglDoc_(ngays) {
  var ra = {};
  for (var i = 0; i < ngays.length; i += 3) {
    var a = ngays.slice(i, i + 3), req = []; a.forEach(function (d) { ['doi_soat_kho', 'kho_data'].forEach(function (l) { req.push({ url: ONE.VDS_WEB + '?loai=' + l + '&ngay=' + d, muteHttpExceptions: true }); }); });
    var kq; try { kq = UrlFetchApp.fetchAll(req).map(function (r) { try { return JSON.parse(r.getContentText()); } catch (e) { return {}; } }); } catch (e) { continue; }
    a.forEach(function (d, k) { var t = kq[k * 2], b = kq[k * 2 + 1]; if (t.ok && b.ok) ra[d] = klSoNgay_(d, t.tonKho || [], b.rows || [], 0.01); });
  }
  return ra;
}
/** 1 dòng + kết quả so lại của ngày đó → { kq: het | con | chua, so } */
function dglXet_(x, s) {
  if (!s.co_so || s.thieu.some(function (n) { return bo_dau_(n) === bo_dau_(x.nv); })) return { kq: 'chua', so: '' };
  var k = bo_dau_(x.k), y = s.ds.filter(function (z) { return bo_dau_(z.khoa) === k; })[0]; if (!y) return { kq: 'het', so: 'Chênh: 0 gói' };
  return { kq: 'con', so: dglChu_(dglSo_(x.l, y.kho, y.vd, y.chenh)) };
}
/** Dòng máy được xét: đã trả lời, chưa đóng, Giám đốc chưa mở lại. */
function dglCho_(khoa) { return gtrDong_(['kho']).filter(function (x) { return x.tt === 'tra' && x.dk !== 'mo' && (!khoa || khoa.indexOf(x.k) >= 0); }); }
/** khoa: chỉ các dòng này (trống = tất cả). Trả số dòng từng loại + khóa các dòng đã xét. */
function dglChay_(khoa, toiDaNgay) {
  var dem = { het: 0, con: 0, chua: 0 }, ds = dglCho_(khoa), ngays = {}; ds.sort(function (a, b) { return a.sl < b.sl ? -1 : a.sl > b.sl ? 1 : 0; }).forEach(function (x) { ngays[x.ng] = 1; });
  ngays = Object.keys(ngays).slice(0, toiDaNgay); if (!ngays.length) return { ok: true, dem: dem, da: [], loi: 0 };
  var S = dglDoc_(ngays), luc = {}; ds.forEach(function (x) { luc[x.k] = x.gl; }); // đọc ngoài khóa, ghi trong khóa
  var kq = dlKhoa_(function () {
    var nay = bayGio_(), a = dglCho_(ds.map(function (x) { return x.k; })).filter(function (x) { return S[x.ng] && x.gl === luc[x.k]; }).map(function (x) { return { x: x, r: dglXet_(x, S[x.ng]) }; }), hong = {};
    gtrDongTab_(a.filter(function (z) { return z.r.kq === 'het' && z.x.tab; }).map(function (z) { return z.x; }), 'Đã sửa').forEach(function (k) { hong[k] = 1; });
    gtrLuu_(a.map(function (z) {
      var dong = z.r.kq === 'het' && !hong[z.x.k], m = { so_moi: z.r.so, dg_luc: nay, dg_kq: z.r.kq }; dem[z.r.kq]++;
      if (dong) { Object.assign(m, { trang_thai: GTR.TT.xong, ket_qua: 'Đã sửa', dong_nguoi: DGL.MAY, dong_luc: nay }); if (z.x.tab) m.ghi_tab = '1'; }
      return { x: z.x, moi: m, nk: dong ? 'máy so lại' : '' };
    }), DGL.MAY);
    return { ok: true, da: a.map(function (z) { return z.x.k; }) };
  });
  if (!kq.ok) return kq; return { ok: true, dem: dem, da: kq.da, loi: ngays.filter(function (d) { return !S[d]; }).length };
}
/** App gọi sau khi kho trả lời, hoặc Giám đốc bấm "So lại ngay". p.khoa: mỗi lượt tối đa DGL.NGAY ngày. */
function dglLai_(nv, p) {
  if (gtrNhom_(nv).indexOf('kho') < 0) return { ok: false, loi: 'Không có quyền.' };
  var ks = [].concat(p.khoa || []).map(String).slice(0, 200); if (!ks.length) return { ok: false, loi: 'Lệnh sai.' };
  var kq = dglChay_(ks, DGL.NGAY); if (!kq.ok) return kq;
  nhatKy_(nv.id, 'kho_lech_so_lai', 'NT7.' + GTR.TAB, kq.da.join(', ').slice(0, 2000), null, kq.dem);
  kq.dong = gtrDong_(['kho']).filter(function (x) { return kq.da.indexOf(x.k) >= 0; }).map(dglGon_); return kq;
}
function dglGon_(x) { delete x.bao; delete x.tab; delete x.ghi; return x; }
/** Giám đốc mở lại dòng One đã đóng. dk: 'mo' = máy không tự đóng nữa, '' = máy so lại bình thường. Dòng đóng ở nơi khác (Sheet, Chốt ngày) thì mở ở đó. */
function dglMo_(ks, ten, dk) {
  return dlKhoa_(function () {
    var bo = slNguon_().bo, ds = gtrDong_(['kho']).filter(function (x) { return ks.indexOf(x.k) >= 0; });
    if (ds.length !== ks.length || ds.some(function (x) { return x.tt !== 'xong'; })) throw slLoi_('Có dòng không còn ở mục Đã xong. Tải lại rồi làm tiếp.');
    if (ds.some(function (x) { return bo['hang|' + x.k] || !x.dn || (x.tab && x.ghi !== '1' && x.kq !== DGL.LOI); })) throw slLoi_('Dòng này đóng trên Sheet hoặc ở Chốt ngày, mở lại ở đó.');
    var tab = ds.filter(function (x) { return x.tab && x.ghi === '1'; });
    if (tab.length) { var t = klTab_(), h = {}; t.v.forEach(function (r, i) { if (i) h[String(r[12])] = i; });
      tab.forEach(function (x) { if (!h[x.k] || String(t.v[h[x.k]][10]) !== dglTab_(x.kq)) throw slLoi_('Sheet LoiDoiChieu vừa đổi. Tải lại rồi làm tiếp.'); });
      tab.forEach(function (x) { t.sh.getRange(h[x.k] + 1, 11).setValue('Mở'); }); SpreadsheetApp.flush(); demMoi_('VDS.' + KL.TAB); }
    var moi = { trang_thai: GTR.TT.tra, ket_qua: '', dong_nguoi: '', dong_luc: '', ghi_tab: '', dg_kq: dk };
    gtrLuu_(ds.map(function (x) { return { x: x, moi: moi, nk: 'mở lại' }; }), ten);
    return { ok: true, xong: ks, hong: [], moi: moi };
  });
}
/** 31/12/2026 anh bỏ châm chước: mở lại mọi dòng đã đóng kiểu này để so lại theo luật mới. Chạy lại không sao, hết dòng thì thôi. */
function dglBoCham_() {
  var so = gtrSo_(), ks = Object.keys(so).filter(function (k) { return so[k].ket_qua === DGL.CC; }); if (!ks.length) return 0;
  var r = dglMo_(ks, DGL.MAY, ''); if (!r.ok) throw new Error(r.loi); return ks.length;
}
/** Báo 1 lần cho kho + quản lý giao hàng sau khi mở lại. */
function dglBaoCham_() {
  var ds = gtrDong_(['kho']).filter(function (x) { return x.tt === 'tra' && x.dk === 'con'; }); if (!ds.length) return;
  gtrGuiNhom_('kho', ds, function (n) { return '⚠️ Kho: ' + n + ' dòng đã trả lời nhưng số chưa khớp'; }, 'Không còn châm chước: kho và vận đơn phải khớp số lượng từng ngày.\nQuản lý giao hàng xem ảnh phiếu ở Chốt ngày: vận đơn sai thì sửa vận đơn, phiếu đúng thì kho sửa sổ kho.\nSố khớp là máy tự đóng dòng.');
}
