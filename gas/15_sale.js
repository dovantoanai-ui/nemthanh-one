/**
 * APP SALE trên One (anh giao 09/12/2026): lên đơn nhanh + bản đồ cửa hàng (+ doanh số mở mới lọc theo sale ở 10_doanh_so).
 * Chỉ đọc bảng chép từ hệ cũ; ghi vào bảng _one (đơn → NT2.don_dat_one qua GHI chung; tọa độ ghim → NT1.toa_do_ch_one).
 */
function laCuaToi_(nv, ten) { var a = bo_dau_(ten); return !!a && (a === bo_dau_(nv.ten_goi) || a === bo_dau_(nv.ten)); }

/** Gợi ý lên đơn cho 1 cửa hàng: lần giao gần nhất (SP + SL) + đơn One gần nhất + giá. */
function ldGoiY_(nv, p) {
  if (!coQuyenPB_(nv, 'kinh-doanh') && !coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var ch = String(p.cua_hang || '').trim(), k = bo_dau_(ch); if (!k) return { ok: false, loi: 'Chọn cửa hàng.' };
  var theoNgay = {};
  docBang_('NT3', 'hoa_don_gan_day').forEach(function (r) {
    if (bo_dau_(r.cua_hang) !== k || !/giao/.test(bo_dau_(r.tinh_trang))) return;
    var d = ngayISO_(r.ngay); var o = theoNgay[d] = theoNgay[d] || {}; o[r.san_pham] = (o[r.san_pham] || 0) + soTien_(r.so_luong);
  });
  var ngays = Object.keys(theoNgay).sort().reverse();
  var info = docBang_('NT1', 'cua_hang').filter(function (r) { return bo_dau_(r.sieu_thi) === k; })[0] || {};
  var donOne = docBangSheet_('NT2', 'don_dat_one').filter(function (r) { return bo_dau_(r.cua_hang) === k; }).slice(-12);
  // Kiểm tồn "Check đơn" (V-261219-07): mỗi mã SP → lần giao gần nhất trong hoa_don_gan_day (62 ngày) + SL lần đó
  var daCo = {}, maGanNhat = [];
  ngays.forEach(function (d) { Object.keys(theoNgay[d]).forEach(function (s) { if (!daCo[s]) { daCo[s] = 1; maGanNhat.push({ sp: s, ngay: d, sl: theoNgay[d][s] }); } }); });
  var lan = ngays.slice(0, 3).map(function (d) { return { ngay: d, sp: Object.keys(theoNgay[d]).map(function (s) { return { sp: s, sl: theoNgay[d][s], gia: giaBan_(ch, s) }; }) }; });
  return { ok: true, cua_hang: ch, info: { quan: info.quan, dia_chi: info.dia_chi, tinh_trang: info.tinh_trang, nv_quan_ly: info.nv_quan_ly, nv_giao: info.nv_giao_hang, sl_giao: info.sl_giao, thanh_toan: info.thanh_toan },
    lan_giao: lan, ma_gan_nhat: maGanNhat, don_one: donOne.map(function (r) { return { ma: r.ma, ngay_giao: ngayISO_(r.ngay_giao), sp: r.san_pham, sl: r.so_luong, tt: r.trang_thai }; }) };
}

/** Bản đồ: cửa hàng có tọa độ (Sheet cũ + ghim trên One) + giao cuối + ghé cuối. */
function banDoCH_(nv) {
  if (!coQuyenPB_(nv, 'kinh-doanh') && !coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var khoa = 'bando|' + ['NT1.cua_hang', 'NT1.toa_do_ch_one', 'NT3.hoa_don_gan_day', 'NT2.ghe_tham', 'NT2.ghe_tham_one'].map(demBan_).join('.');
  var dem = demLay_(khoa), kq = dem;
  if (!kq) {
    var ghim = {}; docBangSheet_('NT1', 'toa_do_ch_one').forEach(function (r) { if (r.toa_do) ghim[r.cua_hang_id] = r; });
    var giao = {}, ghe = {};
    docBang_('NT3', 'hoa_don_gan_day').forEach(function (r) { if (!/giao/.test(bo_dau_(r.tinh_trang))) return; var k = bo_dau_(r.cua_hang), d = ngayISO_(r.ngay); if (!giao[k] || d > giao[k]) giao[k] = d; });
    docBang_('NT2', 'ghe_tham').concat(docBangSheet_('NT2', 'ghe_tham_one')).forEach(function (r) { var k = bo_dau_(r.cua_hang), d = ngayISO_(r.ngay); if (d && (!ghe[k] || d > ghe[k])) ghe[k] = d; });
    var ds = [], thieu = 0;
    docBang_('NT1', 'cua_hang').forEach(function (r) {
      if (!r.sieu_thi) return;
      var g = ghim[r.id], td = g ? g.toa_do : r.toa_do, m = String(td || '').match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/), k = bo_dau_(r.sieu_thi);
      var x = { id: r.id, ten: r.sieu_thi, quan: r.quan, dia_chi: r.dia_chi, tt: r.tinh_trang, ql: r.nv_quan_ly, sale: r.sale, giao: r.nv_giao_hang, giao_cuoi: giao[k] || '', ghe_cuoi: ghe[k] || '', ghim_one: !!g };
      if (m) { x.lat = +m[1]; x.lng = +m[2]; } else thieu++;
      ds.push(x);
    });
    kq = { ok: true, ds: ds, thieu: thieu, hom_nay: homNay_() };
    demGhi_(khoa, kq, 600);
  }
  return kq;
}

/** Ghim tọa độ cửa hàng (đứng tại CH bấm "Ghim vị trí") → NT1.toa_do_ch_one. Không ghi Sheet cũ. */
function toaDoTuLink_(s) {
  s = String(s || '').trim();
  if (/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(s)) { // link rút gọn: chỉ theo đúng tên miền Google Maps
    try { var h = UrlFetchApp.fetch(s, { followRedirects: false, muteHttpExceptions: true }).getAllHeaders(); s = String(h.Location || h.location || ''); } catch (e) { return null; }
  }
  try { s = decodeURIComponent(s); } catch (e) {}
  var so = '(-?\\d{1,3}\\.\\d{3,})';
  var m = s.match(new RegExp('!3d' + so + '!4d' + so)) || s.match(new RegExp('(?:[?&](?:q|ll|query|destination)=|/search/|/place/)' + so + ',\\s*\\+?' + so))
    || s.match(new RegExp('@' + so + ',' + so)) || s.match(new RegExp('^' + so + '[,\\s]+' + so + '$'));
  if (!m) return null;
  var lat = Number(m[1]), lng = Number(m[2]);
  return lat >= 8 && lat <= 24 && lng >= 102 && lng <= 110 ? { lat: lat, lng: lng } : null;
}
function ghimToaDo_(nv, p) {
  if (!coQuyenPB_(nv, 'kinh-doanh') && !coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var lat = Number(p.lat), lng = Number(p.lng), ss = Math.round(Number(p.sai_so) || 0);
  if (p.link) { var tl = toaDoTuLink_(p.link); if (!tl) return { ok: false, loi: 'Không đọc được toạ độ từ link. Mở Google Maps, nhấn giữ đúng cửa hàng rồi dán dãy số toạ độ.' }; lat = tl.lat; lng = tl.lng; ss = 'link'; }
  if (!isFinite(lat) || !isFinite(lng) || !lat) return { ok: false, loi: 'Thiếu vị trí.' };
  if (ss > 100) return { ok: false, loi: 'GPS còn sai số ±' + ss + ' m — ra chỗ thoáng, đợi GPS ổn rồi ghim lại.' };
  var ch = docBang_('NT1', 'cua_hang').filter(function (r) { return r.id === p.cua_hang_id; })[0]; if (!ch) return { ok: false, loi: 'Không thấy cửa hàng.' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = tabMoi_('NT1', 'toa_do_ch_one'); if (sh.getLastRow() === 0) { sh.appendRow(['cua_hang_id', 'cua_hang', 'toa_do', 'sai_so_m', 'nguoi_ghim', 'luc']); sh.getRange(1, 1, sh.getMaxRows(), 6).setNumberFormat('@'); }
    sh.appendRow([ch.id, ch.sieu_thi, lat.toFixed(6) + ',' + lng.toFixed(6), ss, nv.ten_goi || nv.ten, bayGio_()]);
    demMoi_('NT1.toa_do_ch_one');
  } finally { lock.releaseLock(); }
  var td = lat.toFixed(6) + ',' + lng.toFixed(6);
  return { ok: true, toa_do: td, loi_cu: vcGhimCu_(nv, ch.sieu_thi, td, p.link ? 'dan_link' : 'gps', ss) };
}
