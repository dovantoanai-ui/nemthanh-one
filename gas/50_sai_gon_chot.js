/**
 * QUẢN LÝ SÀI GÒN: ĐỐI CHIẾU, KIỂM KHO, CHỐT NGÀY (V-261229-SG2, anh OK code 29/12/2026).
 *  - Mỗi ngày có phát sinh soát 4 phần: ảnh với sổ · hàng Thanh Hóa gửi với số nhận · kiểm kho · tiền nhân viên giữ. Tính lại từ chứng từ mỗi lần mở, không lưu.
 *  - Chốt (tab chot, 1 dòng / ngày): còn ảnh chưa kiểm thì không chốt được; phần khác chưa xong hoặc lệch thì phải ghi lý do.
 *  - Lưu "vết" của chứng từ trong ngày lúc chốt. Sau đó ai sửa, hủy, ghi bù cho ngày đó thì vết khác đi → ngày hiện "Cần chốt lại".
 *  - Kiểm kho: mỗi tuần (thứ Hai → Chủ nhật) đếm hết 1 lần, hạn thứ Hai. Nhân viên được giao đếm thì không thấy số tồn cho tới khi gửi tờ đếm.
 */
SG.COT.chot = ['ma', 'ngay', 'tom_tat', 'so_lieu', 'vet', 'ly_do', 'nv_id', 'nguoi', 'luc', 'ma_su_kien', 'nhat_ky'];
SG.COT.dem_tien = ['ma', 'ngay', 'nv_id', 'nguoi', 'so', 'dem', 'ly_do', 'dem_boi', 'luc', 'ma_su_kien', 'nhat_ky'];
SG.COT.giao_dem = ['ma', 'ngay', 'nv_id', 'nguoi', 'giao_boi', 'luc', 'ma_su_kien', 'nhat_ky'];
var SGQ = { TU: '2026-12-29', LUI: 13, GIO: 20 };

function sgT2_(ngay) { return ngayCong_(ngay, -((new Date(ngay + 'T00:00:00Z').getUTCDay() + 6) % 7)); }
function sgConDung_(r) { return r.trang_thai !== 'huy'; }

/* ---------- MÁY ĐỌC ĐÚNG HAY SAI ---------- */
/** So số máy đọc với số người kiểm ghi sổ → các chỗ người phải sửa ('' = máy không đọc được ảnh này). */
function sgMaySai_(r, goi, d, D) {
  var m = sgJ_(r.doc, null), sai = []; if (!m || !m.ct) return ''; var them = function (k) { if (sai.indexOf(k) < 0) sai.push(k); };
  var ct = d.ct || []; if (goi === 'sg_nhan') { var ch = D.chuyen.filter(function (x) { return x.ma === d.ma; })[0]; ct = (ch ? sgJ_(ch.chi_tiet, []) : []).map(function (x, i) { return { sp: x.sp, nhan: (ct[i] || {}).nhan }; }); }
  if (/^sg_(ban|nhap|nhan|kiem)$/.test(goi)) {
    var gom = function (ds, sl) { var o = {}; ds.forEach(function (x) { var k = (x.sp || '?') + '|' + (goi === 'sg_ban' ? x.tt : ''), y = o[k] || (o[k] = { sl: 0, gia: '' }); y.sl += Number(x[sl]) || 0; if (x.gia) y.gia = Number(x.gia); }); return o; };
    var a = gom(m.ct, 'sl'), b = gom(ct, goi === 'sg_ban' ? 'sl' : goi === 'sg_kiem' ? 'dem' : 'nhan'); if (Object.keys(a).sort().join() !== Object.keys(b).sort().join()) them('tên hàng');
    Object.keys(a).forEach(function (k) { if (!b[k]) return; if (a[k].sl !== b[k].sl) them('số lượng'); if (goi === 'sg_ban' && a[k].gia && b[k].gia && a[k].gia !== b[k].gia) them('giá'); });
  }
  if (goi === 'sg_ban' && r.loai === 'ban' && m.ch !== d.ma_ch) them('cửa hàng');
  if (goi === 'sg_ban' && r.loai !== 'tang' && m.tong !== '' && m.tong !== Number(d.tong)) them('tổng tiền'); if (/^sg_(thu|nop|chi)$/.test(goi) && m.tong !== Number(d.tien)) them('tổng tiền');
  if (/^sg_(ban|nhap|chi)$/.test(goi) && m.ngay && m.ngay !== d.ngay) them('ngày');
  return JSON.stringify(sai);
}
function sgMayDung_(D, nay) {
  var tu = ngayCong_(nay, -30), o = { doc: 0, sai: 0, loi: {} }; D.anh_cho.forEach(function (r) { if (r.trang_thai !== 'xong' || !r.may_sai || r.luc.slice(0, 10) < tu) return; var s = sgJ_(r.may_sai, []); o.doc++; if (s.length) o.sai++; s.forEach(function (k) { o.loi[k] = (o.loi[k] || 0) + 1; }); }); return o;
}

/* ---------- SOÁT 1 NGÀY ---------- */
/** Vết của mọi chứng từ thuộc ngày: đổi một số là vết khác. Công ty bấm nhận đúng số nộp, trả lại tiền chi thì không tính là đổi. */
function sgVet_(D, ngay) {
  var L = [], t = function (tab, nk, f) { D[tab].forEach(function (r) { if (r[nk] === ngay && sgConDung_(r) && r.trang_thai !== 'gui') L.push(tab + '|' + r.ma + '|' + f(r)); }); };
  t('phieu', 'ngay', function (r) { return [r.ma_ch, r.chi_tiet, r.tong, r.tra, r.nv_id].join('|'); }); t('chuyen', 'ngay_nhan', function (r) { return r.chi_tiet; }); t('kiem', 'ngay', function (r) { return r.chi_tiet; });
  t('thu', 'ngay', function (r) { return [r.tien, r.cach, r.chi_tiet].join('|'); }); t('nop', 'ngay', function (r) { return r.trang_thai === 'nhan' ? r.nhan_tien : r.tien; }); t('chi', 'ngay', function (r) { return [r.tien, r.nguon].join('|'); });
  D.anh_cho.forEach(function (r) { if (r.luc.slice(0, 10) === ngay && (r.trang_thai === 'cho_doc' || r.trang_thai === 'cho_kiem')) L.push('anh|' + r.ma); });
  return sgBamNhanh_(L.sort().join('\n'));
}
function sgBamNhanh_(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return s.length + '-' + a.toString(36) + b.toString(36); }
function sgCoViec_(D, ngay) {
  return ['phieu', 'thu', 'nop', 'chi', 'kiem'].some(function (t) { return D[t].some(function (r) { return r.ngay === ngay && sgConDung_(r); }); }) || D.chuyen.some(function (r) { return r.trang_thai === 'nhan' && r.ngay_nhan === ngay; }) || D.anh_cho.some(function (r) { return sgConDung_(r) && r.luc.slice(0, 10) === ngay; });
}
/** Lần đếm hết kho gần nhất trong tuần của ngày: gộp các phiếu đếm cùng ngày, đủ khi mọi loại còn tồn đều đã đếm. */
function sgKiemTuan_(D, ngay) {
  var t2 = sgT2_(ngay), P = D.kiem.filter(function (r) { return sgConDung_(r) && r.loai === 'dem' && r.ngay <= ngay; }).sort(function (a, b) { return a.luc < b.luc ? -1 : 1; }), cuoi = P[P.length - 1], ton = sgTonLuc_(D, ngay + 'T23:59:59'), con = Object.keys(ton).filter(function (sp) { return ton[sp]; });
  var o = { t2: t2, lan: cuoi ? { ngay: cuoi.ngay, ai: cuoi.nguoi } : null, du: !con.length, ngay: '', dong: [], thieu: con, het: !con.length }, xet = {};
  P.slice().reverse().some(function (r) {
    if (r.ngay < t2) return true; if (xet[r.ngay]) return false; xet[r.ngay] = 1; var co = {}, ly = []; P.forEach(function (x) { if (x.ngay !== r.ngay) return; sgJ_(x.chi_tiet, []).forEach(function (y) { co[y.sp] = { sp: y.sp, so: y.so, dem: y.dem }; }); if (x.ly_do) ly.push(x.ly_do); });
    var t = sgTonLuc_(D, r.luc), thieu = Object.keys(t).filter(function (sp) { return t[sp] && !co[sp]; }); if (o.ngay && thieu.length) return false;
    o.ngay = r.ngay; o.dong = Object.keys(co).sort().map(function (k) { return co[k]; }); o.ly = ly.join('. '); o.ai = r.nguoi; o.thieu = thieu; if (!thieu.length) o.du = true; return !thieu.length;
  });
  return o;
}
function sgTienNgay_(D, ngay) {
  var den = function (d) { var o = { phieu: [], thu: [], nop: [], chi: [] }; Object.keys(o).forEach(function (t) { o[t] = D[t].filter(function (r) { return r.ngay <= d; }); }); return sgTien_(o).giu; }, cuoi = den(ngay), dau = den(ngayCong_(ngay, -1)), o = {};
  Object.keys(cuoi).forEach(function (id) { o[id] = { id: id, ten: cuoi[id].ten, dau: (dau[id] || { tien: 0 }).tien, thu: 0, chi: 0, nop: 0, cuoi: cuoi[id].tien }; });
  D.phieu.forEach(function (r) { if (sgConDung_(r) && r.ngay === ngay && r.tra === 'ngay') o[r.nv_id].thu += Number(r.tong); }); D.thu.forEach(function (r) { if (sgConDung_(r) && r.ngay === ngay && r.cach === 'nv') o[r.nv_id].thu += Number(r.tien); });
  D.nop.forEach(function (r) { if (sgConDung_(r) && r.ngay === ngay) o[r.nv_id].nop += Number(r.trang_thai === 'nhan' ? r.nhan_tien : r.tien); }); D.chi.forEach(function (r) { if (sgConDung_(r) && r.ngay === ngay && r.nguon === 'giu') o[r.nv_id].chi += Number(r.tien); });
  return Object.keys(o).map(function (id) { var x = o[id], d = D.dem_tien.filter(function (r) { return r.ngay === ngay && r.nv_id === id; }).sort(function (a, b) { return a.luc < b.luc ? 1 : -1; })[0]; if (d) { x.dem = Number(d.dem); x.ly = d.ly_do; x.boi = d.dem_boi; x.cu = Number(d.so) !== x.cuoi; } x.tt = d && !x.cu ? (x.dem === x.cuoi ? 'ok' : 'lech') : x.cuoi ? 'chua' : 'ok'; return x; }).filter(function (x) { return x.cuoi || x.dau || x.thu || x.chi || x.nop || x.dem; });
}
/** muc: ok | cần xử lý. Kiểm kho đã lệch thì phiếu đếm bắt ghi lý do rồi nên không hỏi lại lúc chốt. */
function sgSoat_(D, ngay, nay) {
  var A = D.anh_cho.filter(function (r) { return sgConDung_(r) && r.luc.slice(0, 10) === ngay; }), dem = function (f) { return A.filter(f).length; }, tt = function (x) { return function (r) { return r.trang_thai === x; }; };
  var o = { ngay: ngay, anh: { cho: dem(tt('cho_doc')) + dem(tt('cho_kiem')), lai: dem(tt('chup_lai')), xong: dem(tt('xong')), doc: dem(function (r) { return r.trang_thai === 'xong' && r.may_sai; }), sai: dem(function (r) { return r.trang_thai === 'xong' && r.may_sai && r.may_sai !== '[]'; }) } };
  o.hang = D.chuyen.filter(function (r) { return r.trang_thai === 'nhan' && r.ngay_nhan === ngay; }).map(function (r) { var ct = sgJ_(r.chi_tiet, []), n = function (k) { return ct.reduce(function (a, x) { return a + (x[k] || 0); }, 0); }; return { ma: r.ma, cho: sgCho_(r), gui: sgCho_(r) ? null : n('gui'), nhan: n('nhan'), hong: n('hong'), lech: sgCho_(r) ? [] : sgLech_(ct), ly: r.ly_do }; });
  o.ve = D.chuyen.filter(function (r) { return r.trang_thai === 'gui' && r.ngay <= ngay; }).map(function (r) { return { ma: r.ma, ngay: r.ngay }; });
  o.kiem = sgKiemTuan_(D, ngay); o.tien = sgTienNgay_(D, ngay);
  o.muc = { anh: o.anh.cho ? 'cho' : o.anh.lai ? 'lai' : 'ok', hang: o.hang.some(function (x) { return x.cho; }) ? 'cho' : o.hang.some(function (x) { return x.lech.length; }) ? 'lech' : 'ok', kiem: o.kiem.du ? 'ok' : ngay > o.kiem.t2 ? 'qua' : 'den', tien: o.tien.some(function (x) { return x.tt === 'chua'; }) ? 'chua' : o.tien.some(function (x) { return x.tt === 'lech'; }) ? 'lech' : 'ok' };
  o.con = Object.keys(o.muc).filter(function (k) { return o.muc[k] !== 'ok'; }).length; o.co = sgCoViec_(D, ngay); o.vet = sgVet_(D, ngay); o.the = sgBamNhanh_(o.vet + JSON.stringify([o.muc, o.tien, o.kiem]));
  var P = D.phieu.filter(function (r) { return sgConDung_(r) && r.ngay === ngay; }); o.dt = P.reduce(function (a, r) { return a + Number(r.tien_hang) - Number(r.giam); }, 0); o.phieu = P.length;
  var c = D.chot.filter(function (r) { return r.ngay === ngay; })[0]; if (c) o.chot = { ai: c.nguoi, luc: c.luc, ly: c.ly_do, lai: c.vet !== o.vet, nk: sgJ_(c.nhat_ky, []) }; return o;
}
function sgTTNgay_(D, ngay) { var c = D.chot.filter(function (r) { return r.ngay === ngay; })[0]; return c ? (c.vet === sgVet_(D, ngay) ? 'xong' : 'lai') : sgCoViec_(D, ngay) ? 'chua' : ''; }
function sgNgayDS_(D, nay) { var ds = []; for (var i = 0; i <= SGQ.LUI; i++) { var d = ngayCong_(nay, -i); if (d < SGQ.TU) break; var t = sgTTNgay_(D, d); if (t || !i) ds.push({ ngay: d, tt: t }); } return ds; }
function sgQuanLy_(D, nay, chon) {
  var ds = sgNgayDS_(D, nay), n = ds.some(function (x) { return x.ngay === chon; }) ? chon : nay, o = sgSoat_(D, n, nay); o.ds = ds; o.may = sgMayDung_(D, nay);
  o.nv = docBang_('NT1', 'nhan_vien').filter(function (x) { var q = x.trang_thai !== 'nghi' && x.vai !== 'chu' ? sgQ_(x) : null; return q && q.ban && !q.ql; }).map(function (x) { return { id: x.id, ten: vcTen_(x) }; });
  o.giao = D.giao_dem.filter(function (r) { return r.ngay >= o.kiem.t2 && r.ngay <= n; }).map(function (r) { return { ten: r.nguoi, luc: r.luc, xong: sgDaDem_(D, r) }; }).sort(function (a, b) { return a.luc < b.luc ? 1 : -1; }).slice(0, 3); return o;
}

/* ---------- GIAO ĐẾM KHO ---------- */
function sgDaDem_(D, g) { return D.anh_cho.some(function (r) { return r.loai === 'kiem' && r.nv_id === g.nv_id && r.luc > g.luc && sgConDung_(r) && r.trang_thai !== 'chup_lai'; }) || D.kiem.some(function (r) { return r.loai === 'dem' && sgConDung_(r) && r.nv_id === g.nv_id && r.luc > g.luc; }); }
/** Lượt giao còn hiệu lực (hôm nay, hôm qua) mà người này chưa gửi tờ đếm. */
function sgPhaiDem_(D, id) { var tu = ngayCong_(homNay_(), -1), g = D.giao_dem.filter(function (r) { return r.nv_id === id && r.ngay >= tu; }).sort(function (a, b) { return a.luc < b.luc ? 1 : -1; })[0]; return g && !sgDaDem_(D, g) ? { giao: g.giao_boi, luc: g.luc } : null; }
/** p: nv_id */
function sgGiaoDem_(nv, p) {
  sgCanDuyet_(nv); var n = timNV_(String(p.nv_id || '')), q = n && n.trang_thai !== 'nghi' ? sgQ_(n) : null; if (!q || !q.ban || q.chu) throw slLoi_('Chọn nhân viên Sài Gòn.');
  var kq = sgGhi_(nv, p, 'giao_dem', function (D, msk) {
    if (sgPhaiDem_(D, n.id)) throw slLoi_(vcTen_(n) + ' đã được giao, chưa gửi tờ đếm.'); var nay = homNay_(), ma = sgMa_(D, 'giao_dem', 'D' + sgNgan_(nay));
    sgLuu_(nv, 'giao_dem', { ma: ma, ngay: nay, nv_id: n.id, nguoi: vcTen_(n), giao_boi: vcTen_(nv), luc: bayGio_(), ma_su_kien: msk }, { viec: 'giao đếm kho' }); return { ok: true, ma: ma };
  });
  if (kq.ok && !kq.lap_lai) sgBao_(nv, function (x) { return x.id === n.id; }, 'Đếm kho Sài Gòn', 'Đếm hết từng loại, ghi ra giấy tên hàng và số gói, rồi chụp gửi. Số tồn tạm ẩn tới khi gửi xong.', 'sg_nay'); return kq;
}

/* ---------- ĐẾM TIỀN, CHỐT NGÀY ---------- */
function sgNgayChot_(x) { var d = ngayISO_(x), nay = homNay_(); if (!d || d > nay || d < SGQ.TU || d < ngayCong_(nay, -SGQ.LUI)) throw slLoi_('Ngày này không chốt được.'); return d; }
/** p: ngay, nv_id, so (số sổ app đang hiện), dem, ly_do */
function sgDemTien_(nv, p) {
  sgCanDuyet_(nv);
  return sgGhi_(nv, p, 'dem_tien', function (D, msk) {
    var ngay = sgNgayChot_(p.ngay), x = sgTienNgay_(D, ngay).filter(function (y) { return y.id === String(p.nv_id || ''); })[0], ly = ntChu_(p.ly_do, 300); if (!x) throw slLoi_('Người này không giữ tiền trong ngày.'); if (Number(p.so) !== x.cuoi) throw slLoi_('Sổ tiền vừa đổi. Tải lại màn rồi đếm.');
    var dem = ntTien_(p.dem, 'Số tiền đếm được'); if (dem !== x.cuoi && ly.length < 5) throw slLoi_((dem < x.cuoi ? 'Thiếu ' : 'Thừa ') + slSo_(Math.abs(dem - x.cuoi)) + ' đ. Ghi lý do (từ 5 chữ).');
    var ma = sgMa_(D, 'dem_tien', 'Q' + sgNgan_(ngay)); sgLuu_(nv, 'dem_tien', { ma: ma, ngay: ngay, nv_id: x.id, nguoi: x.ten, so: x.cuoi, dem: dem, ly_do: dem === x.cuoi ? '' : ly, dem_boi: vcTen_(nv), luc: bayGio_(), ma_su_kien: msk }, { viec: 'đếm tiền', ly: ly }); return { ok: true, ma: ma, lech: dem - x.cuoi };
  });
}
/** p: ngay, the (dấu của số liệu app đang hiện), ly_do (bắt buộc khi còn phần chưa xong hoặc lệch) */
function sgChot_(nv, p) {
  sgCanDuyet_(nv);
  return sgGhi_(nv, p, 'chot', function (D, msk) {
    var ngay = sgNgayChot_(p.ngay), o = sgSoat_(D, ngay, homNay_()), cu = D.chot.filter(function (r) { return r.ngay === ngay; })[0], ly = ntChu_(p.ly_do, 300);
    if (cu && !o.chot.lai) return { ok: true, lap_lai: true, ma: cu.ma }; if (!o.co && !cu) throw slLoi_('Ngày này không có phát sinh.'); if (o.anh.cho) throw slLoi_('Còn ' + o.anh.cho + ' ảnh chưa kiểm. Kiểm hết ảnh rồi chốt.');
    if (p.the !== o.the) throw slLoi_('Số vừa đổi. Tải lại màn, xem lại rồi chốt.'); if (o.con && ly.length < 5) throw slLoi_('Còn ' + o.con + ' phần chưa xong hoặc lệch. Ghi lý do (từ 5 chữ).'); if (cu && ly.length < 5) throw slLoi_('Ngày này đã chốt rồi mới có thay đổi. Ghi lý do (từ 5 chữ).');
    var r = cu || { ma: 'CH' + sgNgan_(ngay).slice(0, 6), ngay: ngay }, truoc = cu ? { hang: cu.tom_tat, tong: sgJ_(cu.so_lieu, {}).dt } : null; Object.assign(r, { tom_tat: o.con ? 'Còn ' + o.con + ' phần: ' + ly : 'Khớp cả 4 phần', so_lieu: JSON.stringify({ dt: o.dt, phieu: o.phieu, muc: o.muc, tien: o.tien, kiem: { ngay: o.kiem.ngay, dong: o.kiem.dong }, hang: o.hang }), vet: o.vet, ly_do: o.con || cu ? ly : '', nv_id: nv.id, nguoi: vcTen_(nv), luc: bayGio_(), ma_su_kien: msk });
    sgLuu_(nv, 'chot', r, { viec: cu ? 'chốt lại' : 'chốt ngày', ly: ly, cu: truoc }); return { ok: true, ma: r.ma };
  });
}

/* ---------- NHẮC (gọi từ lượt đồng bộ 10 phút) ---------- */
function sgNhac_() {
  var P = PropertiesService.getScriptProperties(), nay = homNay_(), gio = Number(bayGio_().slice(11, 13)), may = { id: 'may-sg', ten: 'Sài Gòn' }, D; if (gio < 8 || nay < SGQ.TU) return;
  if (P.getProperty('SG_NHAC_KIEM') !== nay) {
    P.setProperty('SG_NHAC_KIEM', nay); D = sgDoc_(); var k = sgKiemTuan_(D, nay);
    if (!k.du) { if (nay === k.t2) sgBao_(may, function (n, q) { return q && q.ban && !q.chu; }, 'Hôm nay kiểm kho Sài Gòn', 'Đếm hết từng loại, ghi ra giấy tên hàng và số gói, rồi chụp gửi.', 'sg_nay'); else sgBao_(may, function (n, q) { return sgDuyet_(q); }, 'Kiểm kho Sài Gòn quá hạn', 'Hạn thứ Hai ' + nhanNgay_(k.t2) + '. Vào mục Quản lý để giao nhân viên đếm.', 'sg_ql'); }
  }
  if (gio >= SGQ.GIO && P.getProperty('SG_NHAC_CHOT') !== nay) {
    P.setProperty('SG_NHAC_CHOT', nay); var ds = sgNgayDS_(D || sgDoc_(), nay).filter(function (x) { return x.tt === 'chua' || x.tt === 'lai'; });
    if (ds.length) sgBao_(may, function (n, q) { return sgDuyet_(q); }, 'Sài Gòn chưa chốt ' + ds.length + ' ngày', ds.map(function (x) { return nhanNgay_(x.ngay) + (x.tt === 'lai' ? ' (có sửa, chốt lại)' : ''); }).join(', ') + '.', 'sg_ql');
  }
}
