/**
 * KHO HÀ NỘI THEO NGÀY (anh OK code 26/12/2026, V-261226-20): ba phần trên màn Nhập kho Hà Nội.
 * 1 Nhận hàng: Thanh Hóa ghi gửi (KhoThanhHoa, GuiHN) so với Hà Nội ghi nhập. 2 Kiểm tồn. 3 Lệch: kho xuất so với vận đơn, theo người giao.
 * TỒN cuối ngày = lần kiểm gần nhất TRƯỚC ngày đó + phát sinh trong sổ sau lần kiểm. Mới: + nhập, về mới; − mang đi, bán lẻ, tặng. Cũ: + về cũ, thu hồi; − hủy.
 * Số lưu và gửi đi tính theo CÁI như sổ kho; app hiện theo gói. Chưa kiểm lần nào thì KHÔNG đoán tồn. File này chỉ ghi NT4.kiem_ton_kho_hn_one, không đụng sổ kho.
 */
var KN = { TAB: 'kiem_ton_kho_hn_one', COT: ['ma', 'ngay', 'luc', 'nv_id', 'nguoi', 'san_pham', 'loai', 'so_tinh', 'dem', 'lech'], GAN: 14, DONG_TH: 2000 };

/** Tên sản phẩm ở các sổ → tên danh mục: bỏ dấu giống nhau, hoặc là phần đầu của ĐÚNG 1 tên ("... 150g" → "... 150gram"). Không khớp thì giữ nguyên, không đoán. */
function knTen_() {
  var ds = dsChon_().san_pham.map(function (t) { return [bo_dau_(t), t]; }), nho = {};
  return function (x) {
    var b = bo_dau_(x); if (nho[b]) return nho[b]; var c = ds.filter(function (d) { return d[0] === b; });
    if (!c.length && b.length >= 12) c = ds.filter(function (d) { return !d[0].indexOf(b); });
    return nho[b] = c.length === 1 || (c.length && c[0][0] === b) ? c[0][1] : String(x).trim();
  };
}
/** Hàng Thanh Hóa gửi trong ngày: { sản phẩm: cái }. Tiêu đề sổ TH lệch cột nên đọc theo VỊ TRÍ, sai chỗ thì báo chứ không đọc bừa. */
function knGui_(ngay, ten) {
  var sh = soCu_('KHO_TH').getSheetByName('KhoThanhHoa'); if (!sh) throw slLoi_('Không thấy sổ kho Thanh Hóa.');
  var t = sh.getRange(1, 1, 1, 7).getValues()[0].map(bo_dau_), cuoi = sh.getLastRow(), dau = Math.max(2, cuoi - KN.DONG_TH + 1), co = {}, ra = {};
  if (t[2] !== 'ngay' || t[3] !== 'noi dung' || t[5] !== 'san pham' || t[6] !== 'so luong') throw slLoi_('Sổ kho Thanh Hóa đổi cột, chưa so được hàng gửi.');
  if (cuoi < 2) return ra;
  sh.getRange(dau, 1, cuoi - dau + 1, 7).getValues().forEach(function (r) {
    if (bo_dau_(r[3]) !== 'guihn' || ngayISO_(r[2]) !== ngay) return; var id = String(r[1] || ''); if (id && co[id]) return; if (id) co[id] = 1;
    var s = ten(r[5]), q = soTien_(r[6]); if (q) ra[s] = (ra[s] || 0) + q;
  });
  return ra;
}
/** Một dòng sổ làm tồn đổi bao nhiêu: [loại, ±cái]. */
function knDoi_(v) {
  var cu = v.mc === 'cu' ? 'cu' : 'moi';
  if (v.tt === 'nhap' || v.tt === 'mang ve') return [cu, v.sl]; if (v.tt === 'thu hoi') return ['cu', v.sl];
  return ['mang di', 'ban', 'tang', 'huy', 'xuat'].indexOf(v.tt) >= 0 ? [cu, -v.sl] : null;
}
/** Lần kiểm: { 'sản phẩm|loại': { ngày: {dem, nguoi, luc} } } — lưu lại cùng ngày thì lần sau cùng được dùng. */
function knKiem_() {
  var m = {}; docBangSheet_('NT4', KN.TAB).forEach(function (r) { var k = r.san_pham + '|' + r.loai; (m[k] = m[k] || {})[ngayISO_(r.ngay)] = { dem: soTien_(r.dem), nguoi: r.nguoi, luc: String(r.luc) }; }); return m;
}
/** Tồn từng sản phẩm cuối ngày `ngay`. dong: khDoc_ cả DonLe. */
function knTon_(ngay, dong, ten) {
  var kiem = knKiem_(), gan = Utilities.formatDate(new Date(new Date(ngay + 'T00:00:00Z').getTime() - KN.GAN * 864e5), 'UTC', 'yyyy-MM-dd'), dau = dong.du ? '' : dong.reduce(function (a, v) { return v.ngay && v.ngay < a ? v.ngay : a; }, '9999'), o = {}; // mốc cũ hơn phần sổ đã đọc thì không dùng
  var lay = function (sp, l) { var k = sp + '|' + l; return o[k] = o[k] || { sp: sp, loai: l, ps: {}, gan: 0 }; };
  Object.keys(kiem).forEach(function (k) { var i = k.lastIndexOf('|'); lay(k.slice(0, i), k.slice(i + 1)); });
  dong.forEach(function (v) { if (!v.ngay || v.ngay > ngay) return; var d = knDoi_(v); if (!d || !d[1]) return; var x = lay(ten(v.sp), d[0]); x.ps[v.ngay] = (x.ps[v.ngay] || 0) + d[1]; if (v.ngay > gan) x.gan += Math.abs(d[1]); });
  return Object.keys(o).map(function (k) {
    var x = o[k], K = kiem[k] || {}, moc = Object.keys(K).filter(function (d) { return d < ngay && d >= dau; }).sort().pop(), nay = K[ngay], r = { sp: x.sp, loai: x.loai, gan: x.gan };
    if (moc) { r.moc = moc; r.tinh = Math.round(Object.keys(x.ps).reduce(function (t, d) { return d > moc ? t + x.ps[d] : t; }, K[moc].dem) * 100) / 100; }
    if (nay) { r.dem = nay.dem; r.nguoi = nay.nguoi; r.luc = nay.luc.slice(11, 16); if (moc) r.lech = Math.round((nay.dem - r.tinh) * 100) / 100; }
    return r;
  }).filter(function (r) { return r.gan || r.moc || r.dem != null; }).sort(function (a, b) { return a.sp === b.sp ? (a.loai === 'moi' ? -1 : 1) : 0; });
}
function knNgay_(p) { var n = ngayISO_(p.ngay) || homNay_(); if (!/^\d{4}-\d{2}-\d{2}$/.test(n) || n > homNay_() || n < ngayLui_(KH.LUI)) throw slLoi_('Chỉ xem được ' + KH.LUI + ' ngày gần đây.'); return n; }
function knCpt_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('ONE_DL_CPT') || '{}'); }
/** Nhận hàng + tồn của ngày. Sổ Thanh Hóa lỗi thì phần tồn vẫn hiện. */
function knXem_(nv, p) {
  var q = khQuyen_(nv); if (!q) return { ok: false, loi: 'Không có quyền.' };
  try {
    var ngay = knNgay_(p), ten = knTen_(), dong = khDoc_(khSo_(), function () { return true; }, true), nhan = {}, gui = {}, loi = '', di = {}, ve = {};
    dong.forEach(function (v) { if (v.ngay !== ngay) return; if (v.tt === 'nhap' && v.sl) { var s = ten(v.sp); nhan[s] = (nhan[s] || 0) + v.sl; } if (v.tt === 'mang di' && v.sl) di[bo_dau_(v.nguoi)] = v.nguoi; if (v.tt === 'mang ve') ve[bo_dau_(v.nguoi)] = 1; });
    try { gui = knGui_(ngay, ten); } catch (e) { loi = e.sl ? e.message : 'Chưa đọc được sổ kho Thanh Hóa.'; }
    var ds = Object.keys(gui).concat(Object.keys(nhan).filter(function (s) { return gui[s] == null; })).map(function (s) { return { sp: s, gui: gui[s] || 0, nhan: nhan[s] || 0, la: dsChon_().san_pham.indexOf(s) < 0 }; });
    return { ok: true, ngay: ngay, nhan: ds, loi_gui: loi, ton: knTon_(ngay, dong, ten), chua_ve: Object.keys(di).filter(function (n) { return !ve[n]; }).map(function (n) { return di[n]; }), kiem: khKiemDuoc_(nv, ngay), cpt: knCpt_() };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}
/** Kho kiểm cho hôm nay và hôm qua (sáng sớm đếm trước khi xuất hàng); quản lý trong 31 ngày. */
function khKiemDuoc_(nv, ngay) { var q = khQuyen_(nv); return q === 'het' || (q === 'ghi' && ngay >= ngayLui_(1)); }
/** p.dong: [{ sp, loai: moi|cu, dem (cái) }] — chỉ gửi ô đã đếm. */
function knGhi_(nv, p) {
  return dlKhoa_(function () {
    var ngay = knNgay_(p); if (!khKiemDuoc_(nv, ngay)) throw slLoi_('Ngày này nhờ quản lý kiểm giúp.');
    var ten = knTen_(), dong = khDoc_(khSo_(), function () { return true; }, true), ton = {}, co = {}, luc = bayGio_(), sp = dsChon_().san_pham, ma = 'KTK-' + Date.now(), ds = Array.isArray(p.dong) ? p.dong : [];
    knTon_(ngay, dong, ten).forEach(function (r) { ton[r.sp + '|' + r.loai] = r; });
    if (!ds.length || ds.length > 200) throw slLoi_('Gõ số đếm được của ít nhất 1 sản phẩm.');
    var ra = ds.map(function (x) {
      var s = String(x && x.sp || ''), l = x && x.loai, k = s + '|' + l; if ((sp.indexOf(s) < 0 && !ton[k]) || (l !== 'moi' && l !== 'cu')) throw slLoi_('Chọn sản phẩm trong danh sách.'); if (co[k]) throw slLoi_(s + ' đang có 2 dòng, gộp lại 1 dòng.'); co[k] = 1;
      if (x.dem === '' || x.dem == null) throw slLoi_('Nhập số đếm được của ' + s + '.');
      var n = dlSo_(x.dem, 'Số đếm ' + s, 1000000, true), t = ton[k] && ton[k].tinh; return [ma, ngay, luc, nv.id, vcTen_(nv), s, l, t == null ? '' : t, n, t == null ? '' : Math.round((n - t) * 100) / 100].map(String);
    });
    var sh = tabMoi_('NT4', KN.TAB); if (sh.getLastRow() === 0) sh.appendRow(KN.COT);
    var h = sh.getLastRow() + 1; if (h + ra.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), ra.length + 200);
    sh.getRange(h, 1, ra.length, KN.COT.length).setNumberFormat('@').setValues(ra); SpreadsheetApp.flush(); demMoi_('NT4.' + KN.TAB);
    nhatKy_(nv.id, 'kho_hn_kiem_ton', 'NT4.' + KN.TAB, ma, null, { ngay: ngay, so_dong: ra.length });
    return { ok: true, ton: knTon_(ngay, dong, ten) };
  });
}
/** Lệch trong ngày theo người giao, đọc lại ngay từ sổ kho + vận đơn (chậm hơn, app gọi riêng). Cùng cách so với màn Kho lệch / Chốt ngày, tính từng gói. */
function knLech_(nv, p) {
  if (!khQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  try {
    var ngay = knNgay_(p), r;
    try { r = UrlFetchApp.fetchAll(['doi_soat_kho', 'kho_data'].map(function (l) { return { url: ONE.VDS_WEB + '?loai=' + l + '&ngay=' + ngay, muteHttpExceptions: true }; })).map(function (x) { return JSON.parse(x.getContentText()); }); } catch (e) { r = []; }
    if (!r[0] || !r[0].ok || !r[1] || !r[1].ok) return { ok: false, loi: 'Chưa đọc được vận đơn. Bấm So lại sau ít phút.' };
    var ton = r[0].tonKho || [], rows = r[1].rows || [], so = cnKhoNho_(ngay, ton, rows), m = {}, tron = function (n) { return Math.round(n * 100) / 100; };
    var khac = klTenKhac_().filter(function (x) { return ngay >= x.tu && ngay <= x.den; }), nguoi = function (n) { var b = bo_dau_(n), k = khac.filter(function (x) { return x.cu === b; })[0]; if (k) { n = k.moi; b = bo_dau_(n); } return m[b] = m[b] || { nv: n, kho: 0, vd: 0, ve: false, di: false, hd: false, ds: [] }; };
    ton.forEach(function (x) { var o = nguoi(x.nguoiGiao), hd = (x.hdGiao || 0) + (x.hdTang || 0); o.kho += x.khoDaGiao || 0; o.vd += hd; if (hd || x.hdDoi || x.hdThu) o.hd = true; });
    rows.forEach(function (x) { if (x[2] !== 'HangGiao' || !Number(x[7])) return; var t = bo_dau_(x[5]), o = nguoi(x[3]); if (t === 'mang di') o.di = true; if (t === 'mang ve') o.ve = true; });
    so.ds.forEach(function (x) { nguoi(x.nv).ds.push({ loai: x.loai, sp: x.sp, kho: x.kho, vd: x.vd, chenh: x.chenh, gc: x.ghi_chu }); });
    var ds = Object.keys(m).map(function (k) { var o = m[k], coKho = o.di || o.ve; return { nv: o.nv, kho: tron(o.kho), vd: tron(o.vd), tt: !coKho && o.hd ? 'chua_kho' : coKho && !o.hd ? 'chua_vd' : !o.ds.length ? 'khop' : !o.ve ? 'chua_ve' : 'lech', ds: o.ds, bo: !coKho && !o.hd && !o.ds.length }; }).filter(function (o) { return !o.bo; });
    return { ok: true, ngay: ngay, luc: bayGio_().slice(11, 16), ds: ds.sort(function (a, b) { return (a.tt === 'khop') - (b.tt === 'khop') || (bo_dau_(a.nv) < bo_dau_(b.nv) ? -1 : 1); }) };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}
