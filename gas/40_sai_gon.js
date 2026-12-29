/**
 * CHI NHÁNH SÀI GÒN (V-261223-27, anh OK code 23/12/2026). Sổ riêng NT9, không đụng vận đơn / kho / doanh số Hà Nội, không ghi MISA.
 * Chuyến gửi từ Thanh Hóa → nhận (đếm, ảnh) → kho → phiếu bán (giao, đổi, tặng, thu hồi) → thu tiền → nộp công ty → nhận.
 *  - Sài Gòn được tự nhập hàng trước (sg_nhap), kho Thanh Hóa ghi số gửi sau (sg_doi); tồn luôn theo số Sài Gòn đếm. Chờ đối chiếu = đã nhận mà gui_id trống.
 *  - Mỗi chứng từ 1 dòng, không xóa dòng: hủy = trang_thai 'huy', sửa có lý do, người và số cũ nằm ở nhat_ky.
 *  - Tồn kho, đang giữ, còn nợ, doanh số KHÔNG lưu: tính lại từ chứng từ mỗi lần mở.
 *  - Kho trừ lô cũ trước. Kiểm kho = đặt lại số thật; phiếu ghi bù cho ngày trước lần kiểm thì xếp trước lần kiểm (số đếm đã gồm).
 *  - Doanh số = tiền hàng sau giảm giá, chưa VAT, đã trừ thu hồi.
 * Người chỉ có phòng Sài Gòn (sgRieng_) bị chặn mọi lệnh khác ở 09_web.js.
 */
var SG = { PB: 'sai-gon', HSD: 15, LUI: 31, ANH_LE: '2026-12-26', TT: ['Giao', 'Đổi', 'Tặng', 'Thu hồi'],
  MO: { ngay: 'Thu tiền ngay', sau: 'Thu sau', ct: 'Siêu thị trả thẳng công ty' },
  RIENG: ['toi', 'doi_pin', 'menu_luu', 'tb_ds', 'tb_doc', 'tb_xn'],
  COT: {
    cai_dat: ['ma', 'gia_tri', 'nhat_ky'],
    chuyen: ['ma', 'ngay', 'tom_tat', 'chi_tiet', 'ghi_chu', 'trang_thai', 'gui_id', 'nguoi_gui', 'gui_luc', 'ngay_nhan', 'nguoi_nhan', 'nhan_luc', 'ly_do', 'anh', 'ma_su_kien', 'nhat_ky', 'nhan_id'],
    phieu: ['ma', 'ngay', 'ma_ch', 'cua_hang', 'tom_tat', 'chi_tiet', 'tien_hang', 'giam_pt', 'giam', 'vat_pt', 'vat', 'tong', 'tra', 'ghi_chu', 'anh', 'khong_anh', 'nv_id', 'nguoi', 'luc', 'trang_thai', 'ma_su_kien', 'nhat_ky', 'khach', 'sdt', 'dia_chi', 'ly_do_sdt'],
    thu: ['ma', 'ngay', 'cach', 'tien', 'chi_tiet', 'cua_hang', 'nv_id', 'nguoi', 'luc', 'trang_thai', 'ma_su_kien', 'nhat_ky'],
    nop: ['ma', 'ngay', 'cach', 'tien', 'anh', 'ghi_chu', 'nv_id', 'nguoi', 'luc', 'trang_thai', 'nhan_tien', 'nhan_ly_do', 'nhan_boi', 'nhan_luc', 'ma_su_kien', 'nhat_ky'],
    kiem: ['ma', 'ngay', 'loai', 'tom_tat', 'chi_tiet', 'ly_do', 'nv_id', 'nguoi', 'luc', 'trang_thai', 'ma_su_kien', 'nhat_ky']
  } };

/* ---------- QUYỀN ---------- */
/** Người chỉ thuộc Sài Gòn: không thấy gì của Hà Nội / Thanh Hóa, cũng không nằm trong danh sách chấm công, báo cáo, thưởng trừ, nộp tiền HN. */
function sgRieng_(nv) { var pb = dsPB_(nv); return !!nv && nv.vai !== 'chu' && pb.length === 1 && pb[0] === SG.PB; }
/** null = không vào được. chu · ql (chủ, quản lý có phòng Sài Gòn) · ban (nhân viên SG) · gui (kho Thanh Hóa: chỉ ghi chuyến gửi) · kt (kế toán được gán thêm: xem + nhận tiền) */
function sgQ_(nv) {
  if (!coQuyenPB_(nv, SG.PB) && khoCua_(nv) !== 'TH') return null; // kho Thanh Hóa ghi chuyến gửi, không cần tick phòng (anh chốt 23/12)
  var chu = nv.vai === 'chu', ql = chu || nv.vai === 'ql', pb = dsPB_(nv), kt = pb.indexOf('ke-toan') >= 0, kho = pb.indexOf('kho') >= 0;
  return { chu: chu, ql: ql, ban: ql || (!kt && !kho), gui: ql || kho, nhan_tien: chu || (kt && nv.vai !== 'ql'), xem: ql || kt || !kho };
}
function sgCan_(nv, k) { var q = sgQ_(nv); if (!q || !q[k]) throw slLoi_('Không có quyền.'); return q; }
function sgDinhTuyen_(nv, p) {
  var f = { sg_xem: sgXem_, sg_tep: sgTep_, sg_gui: sgGui_, sg_gui_huy: sgGuiHuy_, sg_nhan: sgNhan_, sg_nhap: sgTuNhap_, sg_doi: sgDoiChieu_, sg_ban: sgBan_, sg_ban_huy: sgBanHuy_, sg_ban_anh: sgBanAnh_, sg_thu: sgThu_, sg_thu_huy: sgThuHuy_,
    sg_nop: sgNop_, sg_nop_nhan: sgNopNhan_, sg_nop_huy: sgNopHuy_, sg_kiem: sgKiem_, sg_ch: sgCuaHang_, sg_ch_ds: sgCuaHangDS_, sg_cai: sgCaiDat_, sg_bang: sgBangGoi_,
    sg_a_gui: sgAGui_, sg_a_huy: sgAHuy_, sg_a_lai: sgALai_, sg_a_ghi: sgAGhi_, sg_chi_huy: sgChiHuy_, sg_chi_tra: sgChiTra_, sg_may_khoa: sgMayKhoa_,
    sg_giao_dem: sgGiaoDem_, sg_dem_tien: sgDemTien_, sg_chot: sgChot_ }[p.loai];
  if (!f) return { ok: false, loi: 'Lệnh không hỗ trợ.' };
  if (!sgQ_(nv)) return { ok: false, loi: 'Không có quyền xem Sài Gòn.' };
  try { return f(nv, p); } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}

/* ---------- ĐỌC ---------- */
function sgJ_(s, md) { try { return JSON.parse(s || '') || md; } catch (e) { return md; } }
/** Bảng thô. moi = đọc thẳng Sheet (khi đang ghi), không thì lấy đệm theo phiên bản NT9. */
function sgDoc_(moi) {
  var k = 'sg4|' + demBan_('NT9'), dem = moi ? null : demLay_(k); if (dem) { dem.cua_hang = sgDM_(); return dem; }
  var D = {}; Object.keys(SG.COT).forEach(function (t) { D[t] = docBangSheet_('NT9', t).filter(function (r) { return r.ma; }); });
  if (!moi) demGhi_(k, D, 21600); D.cua_hang = sgDM_(moi); return D; // danh mục cửa hàng anh sửa thẳng trên Sheet nên đệm riêng, ngắn
}
/** Giờ xếp trong kho: ghi bù cho ngày cũ thì ngay trước lần kiểm của chính ngày đó, không có thì cuối ngày. */
function sgK_(ngay, luc, kiem) { if (ngay === luc.slice(0, 10)) return luc; var k = ''; kiem.forEach(function (d) { if (d.ngay === ngay && !k) k = d.luc; }); return k || ngay + 'T23:59:59'; }
/** Mọi việc làm đổi kho, cũ → mới: { k, ngay, l: nhap|Giao|Đổi|Tặng|Thu hồi|huy|dem, sp, sl, nsx } */
function sgSuKien_(D) {
  var ds = [], ok = function (r) { return r.trang_thai !== 'huy'; }, kiem = D.kiem.filter(ok).filter(function (r) { return r.loai === 'dem'; }).map(function (r) { return { ngay: r.ngay, luc: r.luc }; }).sort(function (a, b) { return a.luc < b.luc ? -1 : 1; });
  D.chuyen.forEach(function (r) { if (r.trang_thai === 'nhan') sgJ_(r.chi_tiet, []).forEach(function (x) { ds.push({ k: sgK_(r.ngay_nhan, r.nhan_luc, kiem), ngay: r.ngay_nhan, l: 'nhap', sp: x.sp, sl: x.nhan - x.hong, nsx: x.nsx }); }); });
  D.phieu.filter(ok).forEach(function (r) { var k = sgK_(r.ngay, r.luc, kiem); sgJ_(r.chi_tiet, []).forEach(function (x) { if (x.tt !== 'Thu hồi') ds.push({ k: k, ngay: r.ngay, l: x.tt, sp: x.sp, sl: x.sl }); else if (x.nk) ds.push({ k: k, ngay: r.ngay, l: 'Thu hồi', sp: x.sp, sl: x.sl, nsx: '' }); }); });
  D.kiem.filter(ok).forEach(function (r) { sgJ_(r.chi_tiet, []).forEach(function (x) { ds.push({ k: r.luc, ngay: r.ngay, l: r.loai, sp: x.sp, sl: r.loai === 'dem' ? x.dem : x.sl }); }); });
  return ds.map(function (e, i) { e.i = i; return e; }).sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : (a.l === 'dem') - (b.l === 'dem') || a.i - b.i; });
}
/** Tồn theo lô + sổ kho của 1 tháng. */
function sgKho_(D, thang, den) { // den: chỉ tính tới giờ đó
  var K = {}, o = function (sp) { return K[sp] || (K[sp] = { sp: sp, ton: 0, lo: [], dau: 0, nhap: 0, giao: 0, tang: 0, doi: 0, huy: 0, thu_hoi: 0, lech: 0 }); };
  var vao = function (x, nsx, n) { // có âm thì bù phần âm trước
    var am = Math.max(0, -x.ton); x.ton += n; n -= am; if (n <= 0) return; var l = x.lo.filter(function (y) { return y.nsx === nsx; })[0]; if (l) l.sl += n; else { x.lo.push({ nsx: nsx, sl: n }); x.lo.sort(function (a, b) { return (a.nsx || '0') < (b.nsx || '0') ? -1 : 1; }); }
  };
  var ra = function (x, n) { x.ton -= n; while (n > 0 && x.lo.length) { var t = Math.min(n, x.lo[0].sl); x.lo[0].sl -= t; n -= t; if (!x.lo[0].sl) x.lo.shift(); } };
  var MUC = { nhap: 'nhap', Giao: 'giao', 'Tặng': 'tang', 'Đổi': 'doi', huy: 'huy', 'Thu hồi': 'thu_hoi', dem: 'lech' };
  sgSuKien_(D).forEach(function (e) {
    if (den && e.k > den) return;
    var x = o(e.sp), d = e.l === 'nhap' || e.l === 'Thu hồi' ? e.sl : e.l === 'dem' ? e.sl - x.ton : -e.sl, th = e.ngay.slice(0, 7);
    if (d > 0) vao(x, e.nsx || '', d); else if (d < 0) ra(x, -d);
    if (th < thang) x.dau += d; else if (th === thang) x[MUC[e.l]] += d;
  });
  return Object.keys(K).sort().map(function (k) { var x = K[k]; x.cuoi = x.dau + x.nhap + x.giao + x.tang + x.doi + x.huy + x.thu_hoi + x.lech; return x; });
}
/** Tiền: đã thu theo phiếu, đang giữ theo người. Phiếu "Thu tiền ngay" tự tính là đã thu đủ bởi người nhập. */
function sgTien_(D) {
  var da = {}, giu = {}, cham = {}, g = function (id, ten) { return giu[id] || (giu[id] = { id: id, ten: ten, tien: 0, cho: 0 }); };
  D.phieu.forEach(function (r) { if (r.trang_thai !== 'huy' && r.tra === 'ngay') { da[r.ma] = Number(r.tong); g(r.nv_id, r.nguoi).tien += Number(r.tong); } });
  D.thu.forEach(function (r) { if (r.trang_thai === 'huy') return; sgJ_(r.chi_tiet, []).forEach(function (x) { da[x.ma] = (da[x.ma] || 0) + x.tien; cham[x.ma] = 1; }); if (r.cach === 'nv') g(r.nv_id, r.nguoi).tien += Number(r.tien); });
  D.nop.forEach(function (r) { if (r.trang_thai === 'huy') return; var x = g(r.nv_id, r.nguoi); if (r.trang_thai === 'nhan') x.tien -= Number(r.nhan_tien); else { x.tien -= Number(r.tien); x.cho += Number(r.tien); } });
  D.chi.forEach(function (r) { if (r.trang_thai !== 'huy' && r.nguon === 'giu') g(r.nv_id, r.nguoi).tien -= Number(r.tien); });
  return { da: da, giu: giu, cham: cham };
}
function sgCai_(D) { var o = {}; D.cai_dat.forEach(function (r) { o[r.ma] = sgJ_(r.gia_tri, null); }); return { gia: o.gia || {}, gia_le: o.gia_le || {}, hsd: Number(o.hsd) || SG.HSD, giam: Number(o.giam) || 0 }; }
function sgAnh_(s) { return String(s || '').split(',').filter(String); }
function sgXem_(nv, p) {
  var q = sgQ_(nv), D = sgDoc_(), nay = homNay_(), thang = /^\d{4}-\d{2}$/.test(p.thang || '') ? p.thang : nay.slice(0, 7), C = sgCai_(D), nk = function (r) { return sgJ_(r.nhat_ky, []); };
  var trong = function (d) { return String(d).slice(0, 7) === thang; }, cu = function (a, b) { return a.luc < b.luc ? 1 : -1; };
  var kq = { ok: true, q: q, toi: nv.id, nay: nay, thang: thang, hsd: C.hsd, sp: dsSanPham_(), lui: ngayCong_(nay, -SG.LUI) };
  kq.chuyen = D.chuyen.filter(function (r) { return r.trang_thai === 'gui' || sgCho_(r) || trong(r.ngay) || trong(r.ngay_nhan); }).map(function (r) { var kin = sgCho_(r) && !q.xem; return { ma: r.ma, ngay: r.ngay, cho: sgCho_(r), ct: sgJ_(r.chi_tiet, []).map(function (x) { return kin ? { sp: x.sp, nsx: x.nsx } : x; }), gc: r.ghi_chu, tt: r.trang_thai, gui: r.nguoi_gui, luc: r.gui_luc, cua_toi: r.gui_id === nv.id, toi_nhan: r.nhan_id === nv.id && !sgTuAnh_(D, ['nhap'], r.ma), nn: r.ngay_nhan, nhan: r.nguoi_nhan, nl: r.nhan_luc, ly: kin ? '' : r.ly_do, anh: sgAnh_(r.anh), nk: kin ? [] : nk(r) }; }).sort(function (a, b) { var x = a.luc || a.nl, y = b.luc || b.nl; return x < y ? 1 : -1; });
  if (!q.xem) return kq;
  var T = sgTien_(D);
  kq.gia = C.gia; kq.gia_le = C.gia_le; kq.giam = C.giam; if (q.ql) kq.dm = { loi: D.cua_hang.filter(function (r) { return r.loi; }).map(function (r) { return r.loi; }), url: q.chu ? 'https://docs.google.com/spreadsheets/d/' + ONE.SO.NT9 : '' };
  kq.ch = D.cua_hang.filter(function (r) { return r.ma && r.ten; }).map(function (r) { return { ma: r.ma, ten: r.ten, dc: r.dia_chi, sdt: r.sdt, chu: r.chu, vat: r.vat, tra: r.tra, giam: r.giam_pt === '' ? null : Number(r.giam_pt), gia: sgJ_(r.gia, {}), nghi: r.trang_thai === 'nghi' }; }).sort(function (a, b) { return a.ten.localeCompare(b.ten, 'vi'); });
  kq.phieu = D.phieu.map(function (r) { var tong = Number(r.tong), da = T.da[r.ma] || 0; return { ma: r.ma, ngay: r.ngay, ch: r.ma_ch, ten: r.cua_hang, le: sgLe_(r), kx: sgKieu_(r), can_anh: sgCanAnh_(r), khach: r.khach || '', sdt: r.sdt || '', dc: r.dia_chi || '', lsdt: r.ly_do_sdt || '', ct: sgJ_(r.chi_tiet, []), hang: Number(r.tien_hang), gpt: Number(r.giam_pt), giam: Number(r.giam), vpt: Number(r.vat_pt), vat: Number(r.vat), tong: tong, da: da, no: r.trang_thai === 'huy' ? 0 : tong - da, tra: r.tra, gc: r.ghi_chu, anh: sgAnh_(r.anh), kanh: r.khong_anh, nv: r.nv_id, ai: r.nguoi, luc: r.luc, huy: r.trang_thai === 'huy', da_thu: !!T.cham[r.ma], tu_anh: sgTuAnh_(D, ['ban', 'le', 'tang'], r.ma), nk: nk(r) }; })
    .filter(function (r) { return trong(r.ngay) || r.no || (!r.huy && r.can_anh && !r.anh.length); }).sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : cu(a, b); });
  kq.thu = D.thu.filter(function (r) { return trong(r.ngay); }).map(function (r) { return { ma: r.ma, ngay: r.ngay, cach: r.cach, tien: Number(r.tien), ct: sgJ_(r.chi_tiet, []), ten: r.cua_hang, nv: r.nv_id, ai: r.nguoi, luc: r.luc, huy: r.trang_thai === 'huy', tu_anh: sgTuAnh_(D, ['thu'], r.ma), nk: nk(r) }; }).sort(cu);
  kq.nop = D.nop.filter(function (r) { return (r.trang_thai === 'cho' || trong(r.ngay)) && (q.ql || q.nhan_tien || r.nv_id === nv.id); }).map(function (r) { return { ma: r.ma, ngay: r.ngay, cach: r.cach, tien: Number(r.tien), anh: sgAnh_(r.anh), gc: r.ghi_chu, nv: r.nv_id, ai: r.nguoi, luc: r.luc, tt: r.trang_thai, nt: r.trang_thai === 'nhan' ? Number(r.nhan_tien) : null, nly: r.nhan_ly_do, nboi: r.nhan_boi, nluc: r.nhan_luc, nk: nk(r) }; }).sort(cu);
  kq.giu = Object.keys(T.giu).map(function (k) { return T.giu[k]; }).filter(function (x) { return (x.tien || x.cho) && (q.ql || q.nhan_tien || x.id === nv.id); });
  kq.kho = sgKho_(D, thang); kq.duyet = sgDuyet_(q); kq.anh = sgAnhDS_(nv, q, D, trong); kq.chi = sgChiDS_(nv, q, D, trong); if (kq.duyet) kq.may_luc = PropertiesService.getScriptProperties().getProperty('SG_MAY_LUC') || ''; if (kq.duyet) kq.soat = sgQuanLy_(D, nay, p.ngay);
  kq.kiem = D.kiem.filter(function (r) { return trong(r.ngay); }).map(function (r) { return { ma: r.ma, ngay: r.ngay, l: r.loai, ct: sgJ_(r.chi_tiet, []), ly: r.ly_do, ai: r.nguoi, luc: r.luc, huy: r.trang_thai === 'huy' }; }).sort(cu);
  if (q.ban && !q.ql && (kq.phai_dem = sgPhaiDem_(D, nv.id))) { kq.kho = []; kq.kiem = []; } // đang được giao đếm: ẩn số tồn để đếm thật
  var th = {}; D.phieu.forEach(function (r) { if (r.trang_thai !== 'huy') { var m = String(r.ngay).slice(0, 7); th[m] = (th[m] || 0) + Number(r.tien_hang) - Number(r.giam); } });
  kq.thangs = Object.keys(th).sort().slice(-12).map(function (m) { return [m, th[m]]; });
  return kq;
}
/** Ảnh: chỉ trả file có tên trong sổ Sài Gòn. */
function sgTep_(nv, p) {
  var id = String(p.id || ''), q = sgQ_(nv), D = sgDoc_(), co = function (t) { return D[t].some(function (r) { return sgAnh_(r.anh).indexOf(id) >= 0 && (!/^(nop|chi|anh_cho)$/.test(t) || q.ql || q.nhan_tien || r.nv_id === nv.id); }); };
  if (!id || !(co('chuyen') || (q.xem && (co('phieu') || co('nop') || co('anh_cho') || co('chi'))))) return { ok: false, loi: 'Không thấy ảnh.' };
  var b = DriveApp.getFileById(id).getBlob(); return { ok: true, mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
}

/* ---------- GHI ---------- */
function sgTab_(tab) { var cot = SG.COT[tab], sh = tabMoi_('NT9', tab); if (sh.getLastRow() === 0) { sh.getRange(1, 1, sh.getMaxRows(), cot.length).setNumberFormat('@'); sh.appendRow(cot); } return sh; }
/** Ghi 1 dòng: r.ma đã có thì đè đúng dòng đó, chưa có thì thêm cuối. nk: { viec, ly, cu } */
function sgLuu_(nv, tab, r, nk) {
  var cot = SG.COT[tab], sh = sgTab_(tab), v = sh.getDataRange().getValues(), h = v.length + 1, ds = sgJ_(r.nhat_ky, []);
  for (var i = v.length - 1; i > 0; i--) if (String(v[i][0]) === r.ma) { h = i + 1; break; }
  if (v[0].length < cot.length) sh.getRange(1, 1, 1, cot.length).setValues([cot]); // tab cũ thiếu cột mới thêm
  ds.push(Object.assign({ luc: bayGio_(), ai: vcTen_(nv) + (nv._duyet ? ' (' + nv._duyet + ' kiểm ảnh)' : '') }, nk)); r.nhat_ky = JSON.stringify(ds.slice(-30)); if (h > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(h, 1, 1, cot.length).setNumberFormat('@').setValues([cot.map(function (c) { return r[c] == null ? '' : String(r[c]); })]); SpreadsheetApp.flush(); demMoi_('NT9'); if (/^(phieu|chuyen|kiem)$/.test(tab)) sgBangHen_(tab === 'phieu' ? [r.ngay, nk.cu && nk.cu.ngay] : []);
  nhatKy_(nv._duyet_id || nv.id, 'sg_' + nk.viec, 'NT9.' + tab, r.ma, nk.cu || null, r.tom_tat || r.tien || null);
}
/** Khóa + đọc sổ mới nhất + chống ghi đôi theo ma_su_kien. */
function sgGhi_(nv, p, tab, fn) {
  return dlKhoa_(function () {
    var msk = String(p.ma_su_kien || '').slice(0, 40), D = sgDoc_(true); if (msk.length < 6) throw slLoi_('Mở lại phiếu rồi ghi.');
    var co = D[tab].filter(function (r) { return r.ma_su_kien === msk; })[0]; if (co) return { ok: true, ma: co.ma, lap_lai: true };
    return fn(D, msk);
  });
}
function sgLay_(D, tab, ma) { var r = D[tab].filter(function (x) { return x.ma === String(ma || ''); })[0]; if (!r) throw slLoi_('Không thấy phiếu này.'); return r; }
function sgLy_(p) { var s = ntChu_(p.ly_do, 300); if (s.length < 5) throw slLoi_('Ghi lý do (từ 5 chữ).'); return s; }
function sgInt_(x, ten, max) { var n = Number(x); if (x === '' || x == null || !isFinite(n) || n < 0 || n !== Math.floor(n) || n > (max || 100000)) throw slLoi_(ten + ' chưa đúng.'); return n; }
function sgPt_(x) { var n = Number(x || 0); if (!isFinite(n) || n < 0 || n > 100) throw slLoi_('Giảm giá từ 0 đến 100%.'); return n; }
function sgNgay_(x) { var d = ngayISO_(x), nay = homNay_(); if (!d || d > nay) throw slLoi_('Ngày chưa đúng.'); if (d < ngayCong_(nay, -SG.LUI)) throw slLoi_('Chỉ ghi được trong ' + SG.LUI + ' ngày gần nhất.'); return d; }
function sgSP_(sp) { if (dsSanPham_().indexOf(sp) < 0) throw slLoi_('Sản phẩm "' + String(sp || '').slice(0, 60) + '" không có trong danh mục.'); return sp; }
function sgMa_(D, tab, dau) { var n = 0; D[tab].forEach(function (r) { if (r.ma.indexOf(dau) === 0) n = Math.max(n, Number(r.ma.slice(dau.length)) || 0); }); var s = String(n + 1); while (s.length < (dau === 'SG-' ? 3 : 2)) s = '0' + s; return dau + s; }
function sgNgan_(ngay) { return ngay.slice(8) + ngay.slice(5, 7) + ngay.slice(2, 4) + '-'; }
function sgLuuAnh_(nv, ds, ten) {
  if (nv._anh) return nv._anh.slice(); // ghi sổ từ ảnh đã gửi (49_sai_gon_anh.js)
  return (Array.isArray(ds) ? ds : []).slice(0, 3).map(function (t, i) { if (!t || !/^image\//.test(t.mime || '')) throw slLoi_('Chỉ nhận ảnh.'); var f = bcLuuTep_({ b64: t.b64, mime: t.mime, ten: 'SaiGon ' + ten + ' ' + (i + 1) + '.jpg' }, nv); if (!f.ok) throw slLoi_(f.loi); return f.id; });
}
function sgBao_(nv, loc, td, nd, lien) { try { var ds = docBang_('NT1', 'nhan_vien').filter(function (n) { return n.id !== nv.id && n.trang_thai !== 'nghi' && loc(n, sgQ_(n)); }); if (ds.length) tbThem_(vcTen_(nv), td, nd, 'nv', ds.map(function (n) { return n.id; }), ds.map(vcTen_).join(', '), lien); } catch (e) {} }
function sgTon_(D) { var o = {}; sgKho_(D, '9999').forEach(function (x) { o[x.sp] = x.ton; }); return o; }

/** Sài Gòn đã tự nhập, Thanh Hóa chưa ghi số gửi. */
function sgCho_(r) { return r.trang_thai === 'nhan' && !r.gui_id; }
/** Lệch gửi / nhận tính theo sản phẩm (hai bên có thể ghi khác ngày sản xuất). */
function sgLech_(ct) {
  var o = {}; ct.forEach(function (x) { var y = o[x.sp] || (o[x.sp] = { d: 0, h: 0 }); y.d += x.nhan - x.gui; y.h += x.hong; }); var kq = [];
  Object.keys(o).forEach(function (sp) { var y = o[sp]; if (y.d) kq.push(sp + (y.d < 0 ? ' thiếu ' : ' thừa ') + Math.abs(y.d)); if (y.h) kq.push(sp + ' hỏng ' + y.h); }); return kq;
}
/** Chặn 1 chuyến vào sổ 2 lần: có chuyến có thể trùng mà người ghi chưa xác nhận là chuyến khác (p.khac) thì hỏi lại. */
function sgHoiTrung_(ds, p, chu) {
  var khac = Array.isArray(p.khac) ? p.khac : [], ma = ds.map(function (r) { return r.ma; }).filter(function (m) { return khac.indexOf(m) < 0; });
  return ma.length ? { ok: false, trung: ma, loi: chu.replace('#', ma.join(', ')) + ' Nếu đây là chuyến khác thì bấm lưu lần nữa.' } : null;
}

/** Thanh Hóa ghi chuyến gửi. p: ngay, ct [{sp, nsx, gui}], ghi_chu, khac [mã đã xác nhận là chuyến khác] */
function sgGui_(nv, p) {
  sgCan_(nv, 'gui');
  var kq = sgGhi_(nv, p, 'chuyen', function (D, msk) {
    var ngay = sgNgay_(p.ngay), co = {}, ct = (Array.isArray(p.ct) ? p.ct : []).slice(0, 40).map(function (x) {
      var sp = sgSP_(x.sp), nsx = ngayISO_(x.nsx), n = sgInt_(x.gui, 'Số gửi'); if (!n) throw slLoi_('Nhập số gửi của ' + sp + '.'); if (!nsx || nsx > ngay) throw slLoi_('Ngày sản xuất của ' + sp + ' chưa đúng.');
      if (co[sp + nsx]) throw slLoi_(sp + ' ngày sản xuất ' + nhanNgay_(nsx) + ' bị nhập 2 dòng.'); co[sp + nsx] = 1; return { sp: sp, nsx: nsx, gui: n };
    });
    if (!ct.length) throw slLoi_('Chọn sản phẩm gửi.');
    var tr = sgHoiTrung_(D.chuyen.filter(function (r) { return sgCho_(r) && r.ngay_nhan >= ngay; }), p, 'Sài Gòn đã tự nhập #, đang chờ ghi số gửi.'); if (tr) return tr;
    var ma = sgMa_(D, 'chuyen', 'SG-'), tt = ct.map(function (x) { return x.sp + ' ' + x.gui; }).join(', ');
    sgLuu_(nv, 'chuyen', { ma: ma, ngay: ngay, tom_tat: 'Gửi: ' + tt, chi_tiet: JSON.stringify(ct), ghi_chu: ntChu_(p.ghi_chu, 300), trang_thai: 'gui', gui_id: nv.id, nguoi_gui: vcTen_(nv), gui_luc: bayGio_(), ma_su_kien: msk }, { viec: 'gửi' });
    return { ok: true, ma: ma, tt: tt };
  });
  if (kq.ok && !kq.lap_lai) sgBao_(nv, function (n, q) { return q && q.ban && !q.chu; }, 'Thanh Hóa đã gửi chuyến ' + kq.ma, kq.tt + '. Hàng tới thì đếm và bấm nhận.', 'sg_nhap');
  return kq;
}
function sgGuiHuy_(nv, p) {
  var q = sgQ_(nv); if (!q.gui && !q.ban) throw slLoi_('Không có quyền.');
  return dlKhoa_(function () { var r = sgLay_(sgDoc_(true), 'chuyen', p.ma), ly = sgLy_(p); if (sgCho_(r)) { if (!q.ql && !(q.ban && !sgTuAnh_(sgDoc_(), ['nhap'], r.ma) && r.nhan_id === nv.id && String(r.nhan_luc).slice(0, 10) === homNay_())) throw slLoi_('Chỉ người nhập (trong ngày) hoặc quản lý hủy được.'); r.trang_thai = 'huy'; sgLuu_(nv, 'chuyen', r, { viec: 'hủy', ly: ly }); return { ok: true }; } if (!q.gui) throw slLoi_('Không có quyền.'); if (r.trang_thai !== 'gui') throw slLoi_('Chuyến đã nhận hoặc đã hủy.'); if (!q.ql && r.gui_id !== nv.id) throw slLoi_('Chỉ người ghi hoặc quản lý hủy được.'); r.trang_thai = 'huy'; sgLuu_(nv, 'chuyen', r, { viec: 'hủy', ly: ly }); return { ok: true }; });
}
/** Nhận chuyến. p: ma, ct [{nhan, hong}] đúng thứ tự, ly_do, anh [tệp], khong_anh. Đã nhận rồi: chỉ quản lý sửa, phải có lý do. */
function sgNhan_(nv, p) {
  var q = sgCan_(nv, 'ban');
  var kq = dlKhoa_(function () {
    var D = sgDoc_(true), r = sgLay_(D, 'chuyen', p.ma), sua = r.trang_thai === 'nhan', ct = sgJ_(r.chi_tiet, []), cu = sua ? r.chi_tiet : null, ly = ntChu_(p.ly_do, 300), lech = [];
    if (r.trang_thai === 'huy') throw slLoi_('Chuyến này đã hủy.'); if (sua && !p.sua) return { ok: true, lap_lai: true, ma: r.ma }; if (sua && !q.ql) throw slLoi_('Chỉ quản lý sửa được chuyến đã nhận.');
    if (!Array.isArray(p.ct) || p.ct.length !== ct.length) throw slLoi_('Chuyến vừa đổi, tải lại màn rồi nhận.');
    ct.forEach(function (x, i) { x.nhan = sgInt_(p.ct[i].nhan, 'Số nhận ' + x.sp); x.hong = sgInt_(p.ct[i].hong || 0, 'Số hỏng ' + x.sp); if (x.hong > x.nhan) throw slLoi_(x.sp + ': số hỏng nhiều hơn số nhận.'); if (x.nhan < x.gui) lech.push(x.sp + ' thiếu ' + (x.gui - x.nhan)); if (x.nhan > x.gui) lech.push(x.sp + ' thừa ' + (x.nhan - x.gui)); if (x.hong) lech.push(x.sp + ' hỏng ' + x.hong); });
    if ((lech.length || sua) && ly.length < 5) throw slLoi_(sua ? 'Ghi lý do sửa (từ 5 chữ).' : lech.join(', ') + '. Ghi lý do (từ 5 chữ).');
    var ka = ntChu_(p.khong_anh, 200); if (!sua && !(p.anh || []).length && ka.length < 5) throw slLoi_('Chụp ảnh thùng hàng, hoặc ghi lý do không chụp được.');
    var anh = sgLuuAnh_(nv, p.anh, r.ma), luc = sgLuc_(nv);
    if (anh.length) r.anh = anh.join(','); if (!sua) { r.trang_thai = 'nhan'; r.nhan_luc = luc; r.ngay_nhan = luc.slice(0, 10); r.nguoi_nhan = vcTen_(nv); r.nhan_id = nv.id; }
    r.ly_do = [ly, ka ? 'Không ảnh: ' + ka : ''].filter(String).join('. '); r.chi_tiet = JSON.stringify(ct); r.tom_tat = 'Nhận: ' + ct.map(function (x) { return x.sp + ' ' + (x.nhan - x.hong) + (x.gui == null ? '' : '/' + x.gui); }).join(', ');
    sgLuu_(nv, 'chuyen', r, { viec: sua ? 'sửa số nhận' : 'nhận', ly: ly, cu: cu }); return { ok: true, ma: r.ma, lech: lech, gui: r.gui_id };
  });
  if (kq.ok && kq.lech && kq.lech.length) sgBao_(nv, function (n, q2) { return n.vai === 'chu' || (n.id === kq.gui && q2); }, 'Chuyến ' + kq.ma + ' lệch', kq.lech.join(', '), 'sg_nhap');
  return kq;
}

/** Sài Gòn tự nhập hàng, vào kho ngay, chờ Thanh Hóa ghi số gửi. p: ngay (ngày nhận), ct [{sp, nsx, nhan, hong}], ghi_chu, anh, khong_anh, khac */
function sgTuNhap_(nv, p) {
  sgCan_(nv, 'ban');
  var kq = sgGhi_(nv, p, 'chuyen', function (D, msk) {
    var ngay = sgNgay_(p.ngay), co = {}, ct = (Array.isArray(p.ct) ? p.ct : []).slice(0, 40).map(function (x) {
      var sp = sgSP_(x.sp), nsx = ngayISO_(x.nsx), n = sgInt_(x.nhan, 'Số đếm được ' + sp), h = sgInt_(x.hong || 0, 'Số hỏng ' + sp); if (!n) throw slLoi_('Nhập số đếm được của ' + sp + '.'); if (h > n) throw slLoi_(sp + ': số hỏng nhiều hơn số đếm được.');
      if (!nsx || nsx > ngay) throw slLoi_('Ngày sản xuất của ' + sp + ' chưa đúng.'); if (co[sp + nsx]) throw slLoi_(sp + ' ngày sản xuất ' + nhanNgay_(nsx) + ' bị nhập 2 dòng.'); co[sp + nsx] = 1; return { sp: sp, nsx: nsx, nhan: n, hong: h };
    });
    if (!ct.length) throw slLoi_('Chọn sản phẩm nhập.');
    var ka = ntChu_(p.khong_anh, 200); if (!(p.anh || []).length && ka.length < 5) throw slLoi_('Chụp ảnh thùng hàng, hoặc ghi lý do không chụp được.');
    var tr = sgHoiTrung_(D.chuyen.filter(function (r) { return (r.trang_thai === 'gui' && r.ngay <= ngay) || (sgCho_(r) && r.ngay_nhan === ngay); }), p, 'Đã có # đang về hoặc vừa nhập cùng ngày.'); if (tr) return tr;
    var ma = sgMa_(D, 'chuyen', 'SG-'), anh = sgLuuAnh_(nv, p.anh, ma), luc = sgLuc_(nv);
    sgLuu_(nv, 'chuyen', { ma: ma, ngay: ngay, tom_tat: 'Nhận: ' + ct.map(function (x) { return x.sp + ' ' + (x.nhan - x.hong); }).join(', '), chi_tiet: JSON.stringify(ct), ghi_chu: ntChu_(p.ghi_chu, 300), trang_thai: 'nhan', ngay_nhan: ngay, nguoi_nhan: vcTen_(nv), nhan_luc: luc, nhan_id: nv.id, ly_do: anh.length ? '' : 'Không ảnh: ' + ka, anh: anh.join(','), ma_su_kien: msk }, { viec: 'tự nhập' });
    return { ok: true, ma: ma, ngay: ngay };
  });
  if (kq.ok && !kq.lap_lai) sgBao_(nv, function (n, q) { return q && q.gui && !q.ql; }, 'Sài Gòn đã nhập chuyến ' + kq.ma, 'Nhận ngày ' + nhanNgay_(kq.ngay) + '. Kho ghi số đã gửi để đối chiếu.', 'sg_nhap');
  return kq;
}
/** Thanh Hóa ghi số gửi cho chuyến Sài Gòn tự nhập. p: ma, ngay (ngày gửi), ct [{gui}] đúng thứ tự dòng, them [{sp, nsx, gui}] hàng gửi mà Sài Gòn không ghi. Ghi rồi: chỉ quản lý sửa, có lý do. */
function sgDoiChieu_(nv, p) {
  var q = sgCan_(nv, 'gui');
  var kq = dlKhoa_(function () {
    var r = sgLay_(sgDoc_(true), 'chuyen', p.ma), sua = r.trang_thai === 'nhan' && !!r.gui_id, ct = sgJ_(r.chi_tiet, []), cu = sua ? r.chi_tiet : null, ly = '', co = {}, ngay = ngayISO_(p.ngay);
    if (r.trang_thai !== 'nhan') throw slLoi_('Chuyến này chưa nhận hoặc đã hủy.'); if (sua && !p.sua) { if (r.gui_id === nv.id) return { ok: true, lap_lai: true, ma: r.ma }; throw slLoi_('Chuyến này đã có số gửi, tải lại màn.'); } if (sua && !q.ql) throw slLoi_('Chỉ quản lý sửa được số gửi.'); if (sua) ly = sgLy_(p);
    if (!ngay || ngay > r.ngay_nhan || ngay < ngayCong_(r.ngay_nhan, -SG.LUI)) throw slLoi_('Ngày gửi chưa đúng (không sau ngày Sài Gòn nhận).');
    if (!Array.isArray(p.ct) || p.ct.length !== ct.length) throw slLoi_('Chuyến vừa đổi, tải lại màn rồi ghi.');
    ct.forEach(function (x, i) { x.gui = sgInt_(p.ct[i].gui, 'Số gửi ' + x.sp); co[x.sp + x.nsx] = 1; });
    (Array.isArray(p.them) ? p.them : []).slice(0, 40).forEach(function (x) {
      var sp = sgSP_(x.sp), nsx = ngayISO_(x.nsx), n = sgInt_(x.gui, 'Số gửi ' + sp); if (!n) throw slLoi_('Nhập số gửi của ' + sp + '.'); if (!nsx || nsx > ngay) throw slLoi_('Ngày sản xuất của ' + sp + ' chưa đúng.');
      if (co[sp + nsx]) throw slLoi_(sp + ' ngày sản xuất ' + nhanNgay_(nsx) + ' bị nhập 2 dòng.'); co[sp + nsx] = 1; ct.push({ sp: sp, nsx: nsx, nhan: 0, hong: 0, gui: n });
    });
    if (!ct.some(function (x) { return x.gui; })) throw slLoi_('Nhập ít nhất 1 số gửi.');
    r.ngay = ngay; r.chi_tiet = JSON.stringify(ct); if (!sua) { r.gui_id = nv.id; r.nguoi_gui = vcTen_(nv); r.gui_luc = bayGio_(); } if (p.ghi_chu) r.ghi_chu = ntChu_([r.ghi_chu, p.ghi_chu].filter(String).join('. '), 300);
    r.tom_tat = 'Nhận: ' + ct.map(function (x) { return x.sp + ' ' + (x.nhan - x.hong) + '/' + x.gui; }).join(', ');
    sgLuu_(nv, 'chuyen', r, { viec: sua ? 'sửa số gửi' : 'ghi số gửi', ly: ly, cu: cu }); return { ok: true, ma: r.ma, lech: sgLech_(ct), nhan: r.nhan_id };
  });
  if (kq.ok && kq.lech && kq.lech.length) sgBao_(nv, function (n, q2) { return n.vai === 'chu' || (q2 && ((q2.ql && q2.ban) || n.id === kq.nhan)); }, 'Chuyến ' + kq.ma + ' lệch', kq.lech.join(', '), 'sg_nhap');
  return kq;
}

/** Tính tiền phiếu từ dòng hàng. */
function sgTinh_(ct, gpt, vpt, gd) { // gd: khách lẻ giảm thẳng bằng tiền
  var hang = 0; ct.forEach(function (x) { if (x.tt === 'Giao') hang += x.sl * x.gia; if (x.tt === 'Thu hồi') hang -= x.sl * x.gia; });
  var giam = gd || Math.round(hang * gpt / 100), vat = Math.round((hang - giam) * vpt / 100); return { hang: hang, giam: giam, vat: vat, tong: hang - giam + vat };
}
/** Bán khách lẻ (V-261225-01): ma_ch = 'LE-' + SĐT (không có SĐT thì theo mã phiếu), nên cùng SĐT gộp chung nợ. */
function sgLe_(r) { return /^(LE|CTV)-/.test(String(r.ma_ch)); }
/** Xuất kho 3 loại (V-261225-31, anh OK code 26/12/2026), nhận theo đầu ma_ch: cửa hàng 'ch' | khách lẻ LE- | cộng tác viên CTV- | tặng đối tác TANG- (không tiền, không doanh số, lý do tặng nằm ở ghi_chu). */
var SG_KIEU = { le: ['LE-', ' (khách lẻ)', 'tên khách'], ctv: ['CTV-', ' (CTV)', 'tên cộng tác viên'], tang: ['TANG-', ' (tặng đối tác)', 'tên đối tác'] };
function sgKieu_(r) { var m = String(r.ma_ch); return Object.keys(SG_KIEU).filter(function (k) { return m.indexOf(SG_KIEU[k][0]) === 0; })[0] || 'ch'; }
function sgCanAnh_(r) { var k = sgKieu_(r); return k === 'ch' || (k !== 'tang' && String(r.luc).slice(0, 10) >= SG.ANH_LE); } // đơn lẻ trước ngày này chưa bắt ảnh
function sgKhach_(p, kx) {
  var ten = ntChu_(p.khach, 80), sdt = String(p.sdt || '').replace(/[^\d+]/g, '').replace(/^\+?84(?=\d{9}$)/, '0'), ly = ntChu_(p.ly_do_sdt, 200); if (ten.length < 2) throw slLoi_('Nhập ' + SG_KIEU[kx][2] + '.');
  if (sdt ? !/^0\d{9}$/.test(sdt) : kx !== 'tang' && ly.length < 5) throw slLoi_(sdt ? 'SĐT cần đủ 10 số.' : 'Nhập SĐT, hoặc ghi lý do không có (từ 5 chữ).'); return { khach: ten, sdt: sdt, dia_chi: ntChu_(p.dia_chi, 200), ly_do_sdt: sdt ? '' : ly };
}
/** Phiếu xuất mới hoặc sửa (p.ma + ly_do). p: ngay, ma_ch (hoặc kx 'le' | 'ctv' | 'tang' + khach, sdt, dia_chi, ly_do_sdt, giam_tien), ct [{sp, tt, sl, gia, nk}], giam_pt, vat, tra, ghi_chu, anh, khong_anh, tong (app đang hiện), vuot, van_luu */
function sgBan_(nv, p) {
  var q = sgCan_(nv, 'ban');
  return sgGhi_(nv, p, 'phieu', function (D, msk) {
    var cu = p.ma ? sgLay_(D, 'phieu', p.ma) : null, T = sgTien_(D), ly = cu ? sgLy_(p) : '';
    if (cu) { if (cu.trang_thai === 'huy') throw slLoi_('Phiếu này đã hủy.'); if (!q.ql && (cu.nv_id !== nv.id || cu.luc.slice(0, 10) !== homNay_() || sgTuAnh_(D, ['ban', 'le', 'tang'], cu.ma))) throw slLoi_('Phiếu của ngày khác, người khác hoặc đã kiểm: nhờ quản lý sửa.'); if (T.cham[cu.ma]) throw slLoi_('Phiếu đã thu tiền. Hủy lượt thu trước rồi sửa.'); }
    var kx = cu ? sgKieu_(cu) : SG_KIEU[p.kx] ? p.kx : p.le ? 'le' : 'ch', le = kx !== 'ch', tang = kx === 'tang', K = le ? sgKhach_(p, kx) : { khach: '', sdt: '', dia_chi: '', ly_do_sdt: '' }, maMoi = '';
    var ngay = cu && p.ngay === cu.ngay ? cu.ngay : sgNgay_(p.ngay), ch = le ? { ten: K.khach + SG_KIEU[kx][1] } : D.cua_hang.filter(function (r) { return r.ma && r.ma === p.ma_ch; })[0]; if (!cu) maMoi = sgMa_(D, 'phieu', 'B' + sgNgan_(ngay)); if (le) ch.ma = SG_KIEU[kx][0] + (K.sdt || (cu ? cu.ma : maMoi)); if (!ch || (ch.trang_thai === 'nghi' && !cu)) throw slLoi_('Chọn cửa hàng trong danh sách.');
    var ct = (Array.isArray(p.ct) ? p.ct : []).slice(0, 40).map(function (x) {
      var sp = sgSP_(x.sp), n = sgInt_(x.sl, 'Số lượng'), tien = x.tt === 'Giao' || x.tt === 'Thu hồi', o; if (SG.TT.indexOf(x.tt) < 0) throw slLoi_('Chọn Giao, Đổi, Tặng hoặc Thu hồi.'); if (tang && x.tt !== 'Tặng') throw slLoi_('Phiếu tặng đối tác chỉ ghi hàng tặng.'); if (!n) throw slLoi_('Nhập số lượng ' + sp + '.');
      o = { sp: sp, tt: x.tt, sl: n, gia: tien ? sgInt_(x.gia, 'Giá ' + sp, 5000000) : 0 }; if (tien && !o.gia) throw slLoi_('Nhập giá ' + sp + '.'); if (x.tt === 'Thu hồi' && x.nk) o.nk = 1; return o;
    });
    if (!ct.length) throw slLoi_('Chọn ít nhất 1 sản phẩm.'); if (tang) { if (ntChu_(p.ghi_chu, 300).length < 5) throw slLoi_('Ghi lý do tặng (từ 5 chữ).'); p = Object.assign({}, p, { giam_tien: '', giam_pt: 0, vat: '', tra: 'sau' }); }
    var gd = le && p.giam_tien ? sgInt_(p.giam_tien, 'Tiền giảm', 1e9) : 0, gpt = gd ? 0 : sgPt_(p.giam_pt), vpt = p.vat ? 8 : 0, M = sgTinh_(ct, gpt, vpt, gd), tra = p.tra; if (!SG.MO[tra]) throw slLoi_('Chọn cách thu tiền.'); if (M.tong <= 0 && tra === 'ngay') tra = 'sau';
    if (gd && gd > M.hang) throw slLoi_('Giảm nhiều hơn tiền hàng.');
    if (Number(p.tong) !== M.tong) throw slLoi_('Tổng tiền app hiện khác máy chủ. Tải lại màn rồi nhập lại.');
    var ky = function (a) { return a.map(function (x) { return [x.sp, x.tt, x.sl].join('|'); }).sort().join('/'); }, trung = !cu && !p.van_luu && D.phieu.filter(function (r) { return r.trang_thai !== 'huy' && (r.ma_ch === ch.ma || (tang && sgKieu_(r) === 'tang' && bo_dau_(r.cua_hang) === bo_dau_(ch.ten))) && r.ngay === ngay && ky(sgJ_(r.chi_tiet, [])) === ky(ct); })[0];
    if (trung) return { ok: false, trung: trung.ma, loi: (tang ? 'Đối tác' : le ? 'Khách' : 'Cửa hàng') + ' này đã có phiếu ' + trung.ma + ' cùng ngày, cùng hàng (' + trung.nguoi + ' nhập).' };
    var r = cu ? Object.assign({}, cu) : { ma: maMoi, nv_id: nv.id, nguoi: vcTen_(nv), luc: sgLuc_(nv), trang_thai: 'ok', anh: '', khong_anh: '' }, ka = ntChu_(p.khong_anh, 200);
    Object.assign(r, { ngay: ngay, ma_ch: ch.ma, cua_hang: ch.ten, chi_tiet: JSON.stringify(ct), tom_tat: ct.map(function (x) { return x.tt + ' ' + x.sp + ' ' + x.sl; }).join(', '), tien_hang: M.hang, giam_pt: gpt, giam: M.giam, vat_pt: vpt, vat: M.vat, tong: M.tong, tra: tra, ghi_chu: ntChu_(p.ghi_chu, 300), ma_su_kien: msk }, K);
    var D2 = Object.assign({}, D, { phieu: D.phieu.filter(function (x) { return x.ma !== r.ma; }).concat([r]) }), t0 = sgTon_(D), t1 = sgTon_(D2), am = Object.keys(t1).filter(function (sp) { return t1[sp] < 0 && t1[sp] < (t0[sp] || 0); });
    if (am.length && !p.vuot) return { ok: false, vuot: true, loi: 'Kho không đủ: ' + am.map(function (sp) { return sp + ' còn ' + (t0[sp] || 0); }).join(', ') + '. Kiểm lại chuyến đã nhận chưa, hoặc bấm Lưu lần nữa để vẫn ghi.' };
    if (cu && sgGiuAm_(D2, cu.nv_id)) throw slLoi_('Tiền của phiếu này đã nộp về công ty, không giảm được. Hủy lượt nộp trước.');
    if (!cu && !tang && !(p.anh || []).length && ka.length < 5) throw slLoi_('Chụp ảnh hóa đơn' + (le ? '' : ' đã ký') + ', hoặc ghi lý do không chụp được.');
    var anh = sgLuuAnh_(nv, p.anh, r.ma); if (anh.length) { r.anh = anh.join(','); r.khong_anh = ''; } else if (ka) r.khong_anh = ka;
    sgLuu_(nv, 'phieu', r, cu ? { viec: 'sửa', ly: ly, cu: { hang: cu.tom_tat, tong: Number(cu.tong), ch: cu.cua_hang, ngay: cu.ngay } } : { viec: 'ghi' }); return { ok: true, ma: r.ma, tong: M.tong, tra: tra };
  });
}
function sgGiuAm_(D, id) { var x = sgTien_(D).giu[id]; return !!x && x.tien < 0; }
function sgBanHuy_(nv, p) {
  var q = sgCan_(nv, 'ban');
  return dlKhoa_(function () {
    var D = sgDoc_(true), r = sgLay_(D, 'phieu', p.ma), ly = sgLy_(p); if (r.trang_thai === 'huy') throw slLoi_('Phiếu này đã hủy.'); if (!q.ql && (r.nv_id !== nv.id || r.luc.slice(0, 10) !== homNay_() || sgTuAnh_(D, ['ban', 'le', 'tang'], r.ma))) throw slLoi_('Phiếu của ngày khác, người khác hoặc đã kiểm: nhờ quản lý hủy.');
    if (sgTien_(D).cham[r.ma]) throw slLoi_('Phiếu đã thu tiền. Hủy lượt thu trước.'); r.trang_thai = 'huy'; if (r.tra === 'ngay' && sgGiuAm_(D, r.nv_id)) throw slLoi_('Tiền của phiếu này đã nộp về công ty. Hủy lượt nộp trước.');
    sgLuu_(nv, 'phieu', r, { viec: 'hủy', ly: ly }); return { ok: true };
  });
}
function sgBanAnh_(nv, p) {
  sgCan_(nv, 'ban');
  return dlKhoa_(function () { var r = sgLay_(sgDoc_(true), 'phieu', p.ma); if (r.trang_thai === 'huy') throw slLoi_('Phiếu này đã hủy.'); var a = sgLuuAnh_(nv, p.anh, r.ma); if (!a.length) throw slLoi_('Chưa có ảnh.'); r.anh = a.join(','); r.khong_anh = ''; sgLuu_(nv, 'phieu', r, { viec: 'thêm ảnh' }); return { ok: true }; });
}

/** Thu tiền của 1 cửa hàng. p: ma_phieu [..], cach 'nv' (người thu giữ) | 'ct' (đã về tài khoản công ty, chỉ Giám đốc / kế toán), tien (1 phiếu thì thu một phần được) */
function sgThu_(nv, p) {
  var q = sgQ_(nv), cach = p.cach === 'ct' ? 'ct' : 'nv'; if (cach === 'ct' ? !q.nhan_tien : !q.ban) return { ok: false, loi: cach === 'ct' ? 'Chỉ Giám đốc hoặc kế toán xác nhận tiền đã về công ty.' : 'Không có quyền.' };
  return sgGhi_(nv, p, 'thu', function (D, msk) {
    var T = sgTien_(D), mas = [].concat(p.ma_phieu || []).filter(function (m, i, a) { return a.indexOf(m) === i; }).slice(0, 60), ch = '', ten = '';
    var ct = mas.map(function (m) { var r = sgLay_(D, 'phieu', m), no = Number(r.tong) - (T.da[r.ma] || 0); if (r.trang_thai === 'huy' || !no) throw slLoi_('Phiếu ' + r.ma + ' không còn nợ.'); if (ch && ch !== r.ma_ch) throw slLoi_('Mỗi lượt chỉ thu 1 khách.'); ch = r.ma_ch; ten = r.cua_hang; return { ma: r.ma, tien: no }; });
    if (!ct.length) throw slLoi_('Chọn hóa đơn cần thu.'); var no = ct.reduce(function (a, x) { return a + x.tien; }, 0), tien = p.tien === '' || p.tien == null ? NaN : Number(p.tien); if (no < 0) throw slLoi_('Thu hồi nhiều hơn tiền hàng, chọn thêm hóa đơn để trừ.');
    if (!(tien >= 0) || tien !== Math.floor(tien)) throw slLoi_('Nhập số tiền thu.'); if (tien > no) throw slLoi_('Chỉ còn nợ ' + slSo_(no) + ' đ.');
    if (tien < no) { if (ct.length > 1) throw slLoi_('Thu một phần thì chọn từng hóa đơn.'); if (!tien) throw slLoi_('Nhập số tiền thu.'); ct[0].tien = tien; }
    var ngay = sgHom_(nv), r = { ma: sgMa_(D, 'thu', 'T' + sgNgan_(ngay)), ngay: ngay, cach: cach, tien: tien, chi_tiet: JSON.stringify(ct), cua_hang: ten, nv_id: nv.id, nguoi: vcTen_(nv), luc: sgLuc_(nv), trang_thai: 'ok', ma_su_kien: msk };
    sgLuu_(nv, 'thu', r, { viec: cach === 'ct' ? 'công ty nhận' : 'thu' }); return { ok: true, ma: r.ma };
  });
}
function sgThuHuy_(nv, p) {
  var q = sgQ_(nv);
  return dlKhoa_(function () {
    var D = sgDoc_(true), r = sgLay_(D, 'thu', p.ma), ly = sgLy_(p); if (r.trang_thai === 'huy') throw slLoi_('Lượt thu này đã hủy.');
    if (r.cach === 'ct' ? !q.nhan_tien : !(q.ql || (q.ban && r.nv_id === nv.id && r.ngay === homNay_() && !sgTuAnh_(D, ['thu'], r.ma)))) throw slLoi_('Không có quyền hủy lượt thu này.');
    r.trang_thai = 'huy'; if (r.cach === 'nv' && sgGiuAm_(D, r.nv_id)) throw slLoi_('Tiền này đã nộp về công ty. Hủy lượt nộp trước.'); sgLuu_(nv, 'thu', r, { viec: 'hủy', ly: ly }); return { ok: true };
  });
}
/** Nộp về công ty. p: tien, cach 'ck' | 'tm', anh, ghi_chu */
function sgNop_(nv, p) {
  sgCan_(nv, 'ban');
  var kq = sgGhi_(nv, p, 'nop', function (D, msk) {
    var x = sgTien_(D).giu[nv.id], giu = x ? x.tien : 0, tien = ntTien_(p.tien, 'Số tiền nộp'), cach = p.cach === 'tm' ? 'tm' : 'ck'; if (!tien) throw slLoi_('Nhập số tiền nộp.'); if (tien > giu) throw slLoi_('Đang giữ ' + slSo_(giu) + ' đ, không nộp nhiều hơn được.');
    if (cach === 'ck' && !(p.anh || []).length) throw slLoi_('Thêm ảnh chuyển khoản.');
    var ngay = sgHom_(nv), ma = sgMa_(D, 'nop', 'N' + sgNgan_(ngay)), anh = sgLuuAnh_(nv, p.anh, ma);
    sgLuu_(nv, 'nop', { ma: ma, ngay: ngay, cach: cach, tien: tien, anh: anh.join(','), ghi_chu: ntChu_(p.ghi_chu, 300), nv_id: nv.id, nguoi: vcTen_(nv), luc: sgLuc_(nv), trang_thai: 'cho', ma_su_kien: msk }, { viec: 'nộp' }); return { ok: true, ma: ma, tien: tien };
  });
  if (kq.ok && !kq.lap_lai) sgBao_(nv, function (n, q) { return q && q.nhan_tien; }, 'Sài Gòn nộp ' + slSo_(kq.tien) + ' đ', vcTen_(nv) + ' nộp, chờ bấm nhận.', 'sg_thu');
  return kq;
}
/** Công ty nhận: số thực nhận khác số khai thì phần chênh quay lại "đang giữ" của người nộp. */
function sgNopNhan_(nv, p) {
  sgCan_(nv, 'nhan_tien');
  var kq = dlKhoa_(function () {
    var D = sgDoc_(true), r = sgLay_(D, 'nop', p.ma); if (r.trang_thai === 'nhan') return { ok: true, lap_lai: true }; if (r.trang_thai !== 'cho') throw slLoi_('Lượt nộp này đã hủy.');
    var n = ntTien_(p.tien, 'Số thực nhận'), khac = n !== Number(r.tien), ly = khac ? sgLy_(p) : ''; if (n > Number(r.tien)) { var x = sgTien_(D).giu[r.nv_id]; if (n - Number(r.tien) > x.tien) throw slLoi_('Nhiều hơn số người này đang giữ, kiểm lại số tiền.'); }
    r.trang_thai = 'nhan'; r.nhan_tien = n; r.nhan_ly_do = ly; r.nhan_boi = vcTen_(nv); r.nhan_luc = bayGio_(); sgLuu_(nv, 'nop', r, { viec: 'nhận', ly: ly }); return { ok: true, id: r.nv_id, khac: khac, ma: r.ma, khai: Number(r.tien), n: n, ly: ly };
  });
  if (kq.khac) sgBao_(nv, function (n) { return n.id === kq.id; }, 'Lượt nộp ' + kq.ma + ' nhận khác số', 'Khai ' + slSo_(kq.khai) + ', nhận ' + slSo_(kq.n) + '. ' + kq.ly, 'sg_thu');
  return { ok: kq.ok, loi: kq.loi, lap_lai: kq.lap_lai };
}
function sgNopHuy_(nv, p) {
  var q = sgQ_(nv);
  return dlKhoa_(function () { var r = sgLay_(sgDoc_(true), 'nop', p.ma), ly = sgLy_(p); if (r.trang_thai === 'huy') throw slLoi_('Lượt nộp này đã hủy.'); if (r.trang_thai === 'nhan' ? !q.chu : !(q.chu || r.nv_id === nv.id)) throw slLoi_(r.trang_thai === 'nhan' ? 'Công ty đã nhận, chỉ Giám đốc hủy được.' : 'Chỉ người nộp hủy được.'); r.trang_thai = 'huy'; sgLuu_(nv, 'nop', r, { viec: 'hủy', ly: ly }); return { ok: true }; });
}

/** Kho. p.loai_phieu 'dem': ct [{sp, so, dem}] (so = số sổ app đang hiện) · 'huy': ct [{sp, sl}] hàng hỏng, hết hạn */
function sgKiem_(nv, p) {
  sgCan_(nv, 'ban');
  return sgGhi_(nv, p, 'kiem', function (D, msk) {
    var dem = p.loai_phieu === 'dem', ton = nv._luc ? sgTonLuc_(D, nv._luc) : sgTon_(D), ly = ntChu_(p.ly_do, 300), lech = [], co = {}; if (!dem && p.loai_phieu !== 'huy') throw slLoi_('Chọn kiểm kho hoặc hủy hàng.');
    var ct = (Array.isArray(p.ct) ? p.ct : []).slice(0, 60).map(function (x) {
      var sp = sgSP_(x.sp), t = ton[sp] || 0; if (co[sp]) throw slLoi_(sp + ' bị nhập 2 dòng.'); co[sp] = 1;
      if (dem) { if (!nv._luc && Number(x.so) !== t) throw slLoi_('Kho vừa đổi số (' + sp + '). Tải lại màn rồi đếm.'); var n = sgInt_(x.dem, 'Số đếm ' + sp); if (n !== t) lech.push(sp + ' ' + (n < t ? 'thiếu ' : 'thừa ') + Math.abs(n - t)); return { sp: sp, so: t, dem: n }; }
      var s = sgInt_(x.sl, 'Số hủy ' + sp); if (!s) throw slLoi_('Nhập số hủy ' + sp + '.'); if (s > t) throw slLoi_(sp + ' trong kho chỉ còn ' + t + '.'); return { sp: sp, sl: s };
    });
    if (!ct.length) throw slLoi_('Chọn sản phẩm.'); if ((lech.length || !dem) && ly.length < 5) throw slLoi_((lech.length ? lech.join(', ') + '. ' : '') + 'Ghi lý do (từ 5 chữ).');
    var ngay = sgHom_(nv), ma = sgMa_(D, 'kiem', 'K' + sgNgan_(ngay));
    sgLuu_(nv, 'kiem', { ma: ma, ngay: ngay, loai: dem ? 'dem' : 'huy', tom_tat: dem ? (lech.length ? 'Lệch: ' + lech.join(', ') : 'Khớp ' + ct.length + ' sản phẩm') : 'Hủy: ' + ct.map(function (x) { return x.sp + ' ' + x.sl; }).join(', '), chi_tiet: JSON.stringify(ct), ly_do: ly, nv_id: nv.id, nguoi: vcTen_(nv), luc: sgLuc_(nv), trang_thai: 'ok', ma_su_kien: msk }, { viec: dem ? 'kiểm kho' : 'hủy hàng', ly: ly });
    return { ok: true, ma: ma, lech: lech };
  });
}

/* ---------- CỬA HÀNG, GIÁ (chủ, quản lý) ---------- */
function sgGia_(g) { var o = {}; Object.keys(g || {}).forEach(function (sp) { var n = g[sp]; if (n === '' || n == null) return; n = sgInt_(n, 'Giá ' + sp, 5000000); if (n) o[sgSP_(sp)] = n; }); return o; }
/** Giá chung, mức giảm chung, hạn dùng; hoặc riêng bảng giá khách lẻ (p.gia_le). */
function sgCaiDat_(nv, p) {
  sgCan_(nv, 'ql');
  return dlKhoa_(function () {
    var D = sgDoc_(true), moi, hsd; if (p.gia_le) moi = { gia_le: sgGia_(p.gia_le) }; else { hsd = sgInt_(p.hsd, 'Hạn dùng', 365); moi = { gia: sgGia_(p.gia), giam: sgPt_(p.giam_pt), hsd: hsd }; if (!hsd) throw slLoi_('Nhập số ngày hạn dùng.'); }
    Object.keys(moi).forEach(function (k) { var cu = D.cai_dat.filter(function (r) { return r.ma === k; })[0], g = JSON.stringify(moi[k]); if (cu && cu.gia_tri === g) return; sgLuu_(nv, 'cai_dat', { ma: k, gia_tri: g, nhat_ky: cu ? cu.nhat_ky : '' }, { viec: 'cài ' + k, cu: cu ? cu.gia_tri : null }); });
    return { ok: true };
  });
}
