/**
 * CHỐT NGÀY (anh OK code 23/12/2026, V-261223-07) — màn Hôm nay: 1 ngày có trọn vẹn không.
 * 1 Doanh số: giá trên phiếu = bảng giá cửa hàng; cửa hàng thu luôn thì phiếu phải ghi đã thu (công nợ mà trả luôn vẫn được, anh 25/12/2026).
 * 2 Hàng: giao, đổi, thu hồi trên vận đơn = sổ kho Hà Nội, khớp TỪNG GÓI (mục Kho lệch + thông báo vẫn giữ mức đổi từ 3 gói).
 * 3 Tỷ lệ đổi / giao. 4 Đủ số liệu. File này CHỈ ĐỌC; sửa chỗ lệch ở 34_sua_lech.js.
 */
function chotNgay_(p) {
  var nay = homNay_(), gio = Number(Utilities.formatDate(new Date(), ONE_TZ_(), 'H'));
  var ngay = ngayISO_(p.ngay) || (gio >= 17 ? nay : ngayLui_(1)), dau = cnDau_();
  if (ngay > nay || ngay < dau) return { ok: false, loi: 'Chỉ xem được từ ' + nhanNgay_(dau) + ' tới hôm nay.' };
  var k = 'cn|' + ngay + '|' + ONE.PHIEN_BAN + '|' + nay + '|' + ['NT3.hoa_don_gan_day', 'NT3.loi_hoa_don', 'NT3.hoa_don_one', 'NT1.cua_hang', 'NT1.bang_gia', 'NT7.giai_trinh_one', 'VDS.LoiDoiChieu', 'NT4.chot_ngay_one', 'NT3.sua_lech_one'].map(demBan_).join('|');
  k = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, k));
  var dem = p.lai ? null : demLay_(k); if (dem) return dem; // lai: vừa sửa số gói / sổ kho
  var kho = ngay < nay ? cnKho_(ngay, p.nhanh, p.lai) : null;
  var kq = cnTinh_(ngay, nay, slHoaDon_().filter(function (r) { return ngayISO_(r.ngay) === ngay; }), kho, cnNguon_());
  if (ngay < nay && !kho && p.nhanh) kq.cho_kho = true; // app cũ trả sổ kho ~15 giây: hiện trước phần còn lại, app gọi tiếp lượt đủ
  else if (ngay === nay || kho) demGhi_(k, kq, 1800); // sổ kho đọc lỗi thì không nhớ, lần sau đọc lại
  return kq;
}
function cnQuen_(ngay) { if (ngay) CacheService.getScriptCache().remove('cnk|' + ngay + '|' + ONE.PHIEN_BAN + ':n'); }
/** Sổ kho + vận đơn 1 ngày từ app cũ (chỉ đọc); đọc lỗi → null. */
function cnKho_(ngay, nhanh, lai) {
  var dem = lai ? null : demLay_('cnk|' + ngay + '|' + ONE.PHIEN_BAN); if (dem) return dem;
  if (!lai && ngay < ngayLui_(2)) { dem = cnDaLuu_()[ngay]; if (dem) return dem; } // ngày cũ: dùng số đã lưu, lượt quét đêm đọc lại
  if (nhanh) return null;
  try {
    var r = UrlFetchApp.fetchAll(['doi_soat_kho', 'kho_data'].map(function (l) { return { url: ONE.VDS_WEB + '?loai=' + l + '&ngay=' + ngay, muteHttpExceptions: true }; })).map(function (x) { return JSON.parse(x.getContentText()); });
    if (!r[0].ok || !r[1].ok) return null;
    var kq = cnKhoNho_(ngay, r[0].tonKho || [], r[1].rows || []), m = {}; m[ngay] = kq; try { cnLuu_(m, true); } catch (e2) {} return kq;
  } catch (e) { return null; }
}
/** So từng gói + nhớ. Lượt so kho 7h / 13h / 19h (klQuet_) cũng gọi vào đây cho 8 ngày gần nhất. 2 ngày gần nhất kho còn nhập → nhớ ngắn. */
function cnKhoNho_(ngay, ton, rows) {
  var kq = klSoNgay_(ngay, ton, rows, 0.01); try { dlCpt_(ton); } catch (e) {} // số cái / gói cho màn Đơn lẻ (35_don_le.js)
  demGhi_('cnk|' + ngay + '|' + ONE.PHIEN_BAN, kq, ngay >= ngayLui_(2) ? 1500 : 21600); return kq;
}
/** Ngày xa nhất xem được: 55 ngày, hoặc đầu tháng trước nếu xa hơn (bảng hóa đơn gần đây giữ 62 ngày). */
function cnThangTruoc_() { var n = homNay_().split('-').map(Number); return n[1] > 1 ? n[0] + '-' + ('0' + (n[1] - 1)).slice(-2) : (n[0] - 1) + '-12'; }
function cnDau_() { var a = ngayLui_(55), b = cnThangTruoc_() + '-01'; return a < b ? a : b; }
/** Bảng dùng chung, đọc 1 lần cho cả tháng. */
function cnNguon_() {
  var ch = {}; docBang_('NT1', 'cua_hang').forEach(function (r) { var t = bo_dau_(r.sieu_thi); if (t && !ch[t]) ch[t] = bo_dau_(r.thanh_toan); });
  return { ch: ch, kl: klTatCa_(), loi: docBang_('NT3', 'loi_hoa_don'), one: docBang_('NT3', 'hoa_don_one'), sua: slNguon_() };
}
/** Giá trên phiếu (a) và giá trong bảng giá (g, kể cả ô vừa sửa chưa đồng bộ). sua = slNguon_(). */
function cnGia_(r, sua) {
  var q = soTien_(r.so_luong), gm = sua.gia[bo_dau_(r.cua_hang) + '|' + bo_dau_(r.san_pham)], g = gm ? soTien_(gm.gia) : giaBan_(r.cua_hang, r.san_pham), a = soTien_(r.don_gia) || (q ? soTien_(r.thanh_tien) / q : 0);
  return { a: a, g: g, q: q, lech: !!g && Math.abs(a - g) > 1 };
}
/** H = dòng hóa đơn của đúng ngày đó. S = cnNguon_(). */
function cnTinh_(ngay, nay, H, kho, S) {
  var ch = S.ch, tien = 0, dong = 0, giaLech = [], giaThieu = [], phieu = {}, nguoi = {}, giao = 0, doi = 0, thu = 0, boQua = 0;
  H.forEach(function (r) {
    var tt = bo_dau_(r.tinh_trang).replace(/\s+/g, ''), q = soTien_(r.so_luong), ten = r.nguoi_giao || '(trống)';
    var ph = phieu[r.inv_id || r.row_id] = phieu[r.inv_id || r.row_id] || { hd: r.inv_id, nv: ten, ch: r.cua_hang, tt: '', tien: 0, cuoi: null, giao: 0, anh: '' };
    if (r.thanh_tien_2 !== '' && r.thanh_tien_2 != null) ph.cuoi = (ph.cuoi || 0) + soTien_(r.thanh_tien_2); // tổng CẢ PHIẾU sau chiết khấu, VAT: app cũ ghi ở dòng đầu
    if (!ph.anh && r.link_anh) ph.anh = String(r.link_anh).slice(0, 700); if (!ph.tt && r.thanh_toan) ph.tt = r.thanh_toan;
    var n = nguoi[ten] = nguoi[ten] || { giao: 0, doi: 0 };
    if (tt === 'doi') { doi += q; n.doi += q; return; }
    if (tt !== 'giao' && tt !== 'thuhoi') return;
    ph.tien += tienHD_(r);
    if (tt === 'thuhoi') { thu += q; return; }
    giao += q; n.giao += q; dong++; ph.giao = 1;
    var G = cnGia_(r, S.sua), g = G.g, a = G.a;
    if (S.sua.bo['gia|' + r.row_id]) { if (!g || Math.abs(a - g) > 1) boQua++; }
    else if (!g) giaThieu.push({ id: r.row_id, hd: r.inv_id, nv: ten, ch: r.cua_hang, sp: r.san_pham, gia: a });
    else if (Math.abs(a - g) > 1) giaLech.push({ id: r.row_id, hd: r.inv_id, nv: ten, ch: r.cua_hang, sp: r.san_pham, gia: a, chuan: g, lech: Math.round((a - g) * q) });
  });
  var ds = Object.keys(phieu).map(function (k) { return phieu[k]; }), saiThu = [];
  ds.forEach(function (x) { if (x.cuoi !== null) x.tien = x.cuoi; tien += x.tien; }); // phiếu trống tổng cuối → tiền hàng
  giaLech.concat(giaThieu).forEach(function (x) { x.anh = (phieu[x.hd || x.id] || {}).anh || ''; });
  ds.forEach(function (x) {
    if (!x.giao) return;
    var khai = ch[bo_dau_(x.ch)] || '', loai = khai.indexOf('cong no') >= 0 ? 'Công nợ' : khai.indexOf('luon') >= 0 ? 'Thu luôn' : '', ghi = bo_dau_(x.tt);
    var da = ghi.indexOf('da thanh') === 0, phan = ghi.indexOf('mot phan') === 0;
    var ly = !loai ? 'chưa khai công nợ hay thu luôn' : loai === 'Thu luôn' && !da ? 'thu luôn, phiếu ghi ' + (phan ? 'thu một phần' : 'chưa thu') : ''; // công nợ mà trả luôn: được (anh 25/12/2026)
    if (ly && S.sua.bo['thu|' + x.hd]) boQua++;
    else if (ly) saiThu.push({ hd: x.hd, anh: x.anh, sang: loai ? 'da' : '', nv: x.nv, ch: x.ch, ly: ly, tien: Math.round(x.tien) });
  });
  // hàng: dòng quản lý đã đóng "Không phải lỗi" thì không tính lệch nữa
  var hang = null;
  if (kho) {
    var bo = {}, gt = {}; S.kl.forEach(function (x) { if (x.ngay === ngay) { if (x.tt === 'Không phải lỗi' || x.tt === DGL.CC) bo[x.khoa] = 1; if (x.giai_trinh) gt[x.khoa] = x.giai_trinh; } });
    var con = kho.ds.filter(function (x) { return !bo[x.khoa] && !S.sua.bo['hang|' + x.khoa]; }).map(function (x) {
      var m = {}, an = {}; H.forEach(function (r) { if (x.loai !== 'Kho lệch' && bo_dau_(r.tinh_trang).replace(/\s+/g, '') === (x.loai === 'Đổi khác kho' ? 'doi' : 'thuhoi') && bo_dau_(r.nguoi_giao) === bo_dau_(x.nv) && bo_dau_(r.san_pham) === bo_dau_(x.sp)) { cong_(m, r.cua_hang, soTien_(r.so_luong)); if (!an[r.cua_hang]) an[r.cua_hang] = (phieu[r.inv_id || r.row_id] || {}).anh; } });
      return { khoa: x.khoa, cpt: x.cpt, loai: x.loai, nv: x.nv, sp: x.sp, vd: x.vd, kho: x.kho, chenh: x.chenh, gc: x.ghi_chu, gt: gt[x.khoa] || '', ch: sapGiam_(m).map(function (c) { return [c[0], c[1], an[c[0]] || '']; }) };
    });
    hang = { co_so: kho.co_so, thieu: kho.thieu, ds: con, bo_qua: kho.ds.length - con.length };
  }
  // đủ số liệu
  var ten = function (a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }).join(', '); };
  var loi = S.loi.filter(function (r) { return ngayISO_(r.ngay) === ngay && r.loai === 'THIEU_HD' && !/da sua|xong/.test(bo_dau_(r.trang_thai)); });
  var khongAnh = ds.filter(function (x) { return !x.anh; }), cho = {};
  S.one.forEach(function (r) { if (ngayISO_(r.ngay) === ngay && r.cu_tt && r.cu_tt !== HDC.XONG) cho[r.ma] = r.nguoi_tao; });
  var maCho = Object.keys(cho), dbLuc = Number(demBan_('NT3.hoa_don_gan_day')) || 0, dbNgay = dbLuc ? Utilities.formatDate(new Date(dbLuc), ONE_TZ_(), 'yyyy-MM-dd') : '';
  var muc = [
    { n: 'Sổ kho đủ người giao', ok: !!hang && !hang.thieu.length && (hang.co_so || !ds.length), ct: !hang ? (ngay === nay ? 'kho ghi sổ sau khi hết ngày' : 'chưa đọc được sổ kho, mở lại sau ít phút') : !hang.co_so && ds.length ? 'kho Hà Nội chưa nhập sổ ngày ' + nhanNgay_(ngay) + (hang.thieu.length ? ', thiếu ' + hang.thieu.join(', ') : '') : hang.thieu.length ? 'kho chưa nhập sổ của ' + hang.thieu.join(', ') : '' },
    { n: 'Phiếu nào cũng có ảnh hoặc lý do', ok: !khongAnh.length, ct: khongAnh.length ? khongAnh.length + ' phiếu thiếu: ' + ten(khongAnh.map(function (x) { return x.nv; })) : '' },
    { n: 'Đã giao thì đều có hóa đơn', ok: !loi.length, ct: loi.map(function (r) { return r.cua_hang + ' (' + r.nv + ')'; }).join(', ') },
    { n: 'Phiếu nhập trên One đã lên Sheet cũ', ok: !maCho.length, ct: maCho.length ? maCho.length + ' phiếu chưa lên: ' + ten(maCho.map(function (m) { return cho[m]; })) : '' },
    { n: 'Số đã cập nhật sau khi hết ngày', ok: dbNgay > ngay, ct: dbNgay > ngay ? '' : 'chờ lượt cập nhật kế tiếp' }
  ];
  return { ok: true, ngay: ngay, nay: nay, dau: ngayLui_(55), dang_chay: ngay === nay, so_phieu: ds.length,
    ban: { tien: Math.round(tien), dong: dong, gia_lech: giaLech, gia_thieu: giaThieu, sai_thu: saiThu, bo_qua: boQua },
    hang: hang, doi: { giao: giao, doi: doi, thu: thu, nv: Object.keys(nguoi).map(function (k) { return { nv: k, giao: nguoi[k].giao, doi: nguoi[k].doi }; }).filter(function (x) { return x.giao || x.doi; }).sort(function (a, b) { return (b.giao ? b.doi / b.giao : 9) - (a.giao ? a.doi / a.giao : 9); }) },
    du: { ok: muc.every(function (m) { return m.ok; }), muc: muc } };
}

/* ---------- SỔ KHO ĐÃ SO, LƯU TỪNG NGÀY (V-261223-08) → bảng cả tháng mở nhanh, khỏi đọc app cũ từng ngày ---------- */
var CN_COT = ['ngay', 'luc', 'kq'];
function cnDaLuu_() {
  var m = {}; docBangSheet_('NT4', 'chot_ngay_one').forEach(function (r) { try { m[ngayISO_(r.ngay)] = JSON.parse(r.kq); } catch (e) {} }); return m;
}
/** m = { ngày: kết quả klSoNgay_ }. chiKhiDoi: số không đổi thì khỏi ghi lại (người dùng mở từng ngày). */
function cnLuu_(m, chiKhiDoi) {
  var ngays = Object.keys(m); if (!ngays.length) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(8000)) return;
  try {
    var co = {}, doi = !chiKhiDoi, luc = bayGio_(), dau = cnDau_(); docBangSheet_('NT4', 'chot_ngay_one').forEach(function (r) { var d = ngayISO_(r.ngay); if (d >= dau) co[d] = { ngay: d, luc: r.luc, kq: r.kq }; });
    ngays.forEach(function (d) { var s = JSON.stringify(m[d]); if (!co[d] || co[d].kq !== s) doi = true; co[d] = { ngay: d, luc: luc, kq: s }; });
    if (doi) ghiObj_('NT4', 'chot_ngay_one', CN_COT, Object.keys(co).sort().map(function (d) { return co[d]; }));
  } finally { lock.releaseLock(); }
}
/** Ngày cần đọc lại: chưa có số (lúc nào cũng đọc); ban đêm 1h–5h thêm ngày cũ hơn 8 ngày chưa đọc lại hôm nay. 8 ngày gần nhất do klQuet_ lo. */
function cnCanDoc_() {
  var nay = homNay_(), dau = cnDau_(), gio = Number(Utilities.formatDate(new Date(), ONE_TZ_(), 'H')), dem = gio >= 1 && gio < 6, luc = {}, ds = [], sua = slNgayHang_();
  docBangSheet_('NT4', 'chot_ngay_one').forEach(function (r) { var d = ngayISO_(r.ngay), l = String(r.luc || '1');
    if (klTenKhac_().some(function (x) { return d >= x.tu && d <= x.den && l < x.luc; })) return; // vừa khai tên khác cho ngày này → đọc lại
    if (sua[d] && l < sua[d]) return; // vừa sửa số gói / sổ kho ngày này
    if (/"khoa":/.test(r.kq) && !/"cpt":/.test(r.kq)) return; // bản lưu trước 0.53 chưa có số cái một gói
    luc[d] = l.slice(0, 10); });
  for (var i = 1, d; (d = ngayLui_(i)) >= dau; i++) if (!luc[d] || (dem && i > KL.DEN && luc[d] !== nay)) ds.push(d);
  return ds;
}
/** Gọi từ lượt đồng bộ 10 phút: còn ngày cần đọc thì hẹn 1 lượt chạy riêng. */
function cnHen_() {
  if (!cnCanDoc_().length) return;
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'cnChayHen'; })) ScriptApp.newTrigger('cnChayHen').timeBased().after(60 * 1000).create();
}
function cnChayHen() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cnChayHen') ScriptApp.deleteTrigger(t); });
  var bd = Date.now(), ds = cnCanDoc_(), kq = {}, n = 0, loi = '';
  for (var j = 0; j < ds.length && Date.now() - bd < 200000; j += 2) { // 2 ngày một lượt, dừng sau ~3,5 phút; còn lại để lượt 10 phút sau
    var nhom = ds.slice(j, j + 2), req = [];
    nhom.forEach(function (d) { ['doi_soat_kho', 'kho_data'].forEach(function (l) { req.push({ url: ONE.VDS_WEB + '?loai=' + l + '&ngay=' + d, muteHttpExceptions: true }); }); });
    try {
      var r = UrlFetchApp.fetchAll(req).map(function (x) { try { return JSON.parse(x.getContentText()); } catch (e) { return {}; } });
      nhom.forEach(function (d, k) { var a = r[k * 2], b = r[k * 2 + 1]; if (a.ok && b.ok) { kq[d] = klSoNgay_(d, a.tonKho || [], b.rows || [], 0.01); n++; } });
    } catch (e) { loi = String(e && e.message || e); break; }
  }
  try { cnLuu_(kq); } catch (e) { loi = String(e && e.message || e); }
  tabMoi_('NT8', 'log_dong_bo').appendRow([bayGio_(), 'chot_thang', 'van-don-sale', 'NT4.chot_ngay_one', n, Math.round((Date.now() - bd) / 1000), loi, 'đọc ' + n + '/' + ds.length + ' ngày']);
}
/** Bảng từng ngày trong tháng (tháng này hoặc tháng trước). ds[].r = chi tiết đủ của ngày đó, app bấm vào mở hộp ngay khỏi tải lại. */
function chotThang_(p) {
  var nay = homNay_(), t0 = nay.slice(0, 7), t1 = cnThangTruoc_(), thang = String(p.thang || t0);
  if (thang !== t0 && thang !== t1) return { ok: false, loi: 'Chỉ xem được tháng này và tháng trước.' };
  var k = 'ct|' + thang + '|' + ONE.PHIEN_BAN + '|' + nay + '|' + ['NT3.hoa_don_gan_day', 'NT3.loi_hoa_don', 'NT3.hoa_don_one', 'NT1.cua_hang', 'NT1.bang_gia', 'NT7.giai_trinh_one', 'VDS.LoiDoiChieu', 'NT4.chot_ngay_one', 'NT3.sua_lech_one'].map(demBan_).join('|');
  k = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, k));
  var dem = demLay_(k); if (dem) return dem;
  var S = cnNguon_(), kho = cnDaLuu_(), G = {}, ds = [], T = { tien: 0, giao: 0, doi: 0 };
  slHoaDon_().forEach(function (r) { var d = ngayISO_(r.ngay); if (d.slice(0, 7) === thang) (G[d] = G[d] || []).push(r); });
  for (var i = 1; i <= 31; i++) {
    var d = thang + '-' + ('0' + i).slice(-2); if (d > nay || new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) !== d) break;
    var x = kho[d] || null, r = cnTinh_(d, nay, G[d] || [], d < nay ? x : null, S), h = r.hang, dem1 = function (l) { return h ? h.ds.filter(function (y) { return y.loai === l; }).length : 0; };
    T.tien += r.ban.tien; T.giao += r.doi.giao; T.doi += r.doi.doi;
    if (d < nay && !h) r.cho_kho = true;
    ds.push({ r: r, ngay: d, phieu: r.so_phieu, tien: r.ban.tien, ban: r.ban.gia_lech.length + r.ban.gia_thieu.length + r.ban.sai_thu.length,
      kho: d === nay ? 'dang' : !h ? 'cho' : !h.co_so && r.so_phieu ? 'chua' : h.thieu.length ? 'thieu' : 'du', thieu: h ? h.thieu : [],
      l_giao: dem1('Kho lệch'), l_doi: dem1('Đổi khác kho'), l_thu: dem1('Thu hồi khác kho'), giao: r.doi.giao, doi: r.doi.doi, du: r.du.ok,
      ly: r.du.muc.map(function (m, j) { return m.ok || !j ? '' : ['', 'thiếu ảnh', 'giao chưa có hóa đơn', 'phiếu chưa lên Sheet', 'chờ cập nhật'][j]; }).filter(String) });
  }
  var kq = { ok: true, thang: thang, truoc: thang === t0 ? t1 : '', sau: thang === t0 ? '' : t0, tong: T, ds: ds.reverse() };
  demGhi_(k, kq, 21600); return kq;
}
