/**
 * CHỐT NGÀY (anh OK code 23/12/2026, V-261223-07) — màn Hôm nay: 1 ngày có trọn vẹn không.
 * 1 Doanh số: giá trên phiếu = bảng giá cửa hàng; cửa hàng công nợ / thu luôn = chữ đã thu / chưa thu trên phiếu.
 * 2 Hàng: giao, đổi, thu hồi trên vận đơn = sổ kho Hà Nội, khớp TỪNG GÓI (mục Kho lệch + thông báo vẫn giữ mức đổi từ 3 gói).
 * 3 Tỷ lệ đổi / giao. 4 Đủ số liệu. CHỈ ĐỌC, không ghi gì.
 */
function chotNgay_(p) {
  var nay = homNay_(), gio = Number(Utilities.formatDate(new Date(), ONE_TZ_(), 'H'));
  var ngay = ngayISO_(p.ngay) || (gio >= 17 ? nay : ngayLui_(1)), dau = ngayLui_(55); // sổ gần đây giữ 62 ngày
  if (ngay > nay || ngay < dau) return { ok: false, loi: 'Chỉ xem được từ ' + nhanNgay_(dau) + ' tới hôm nay.' };
  var k = 'cn|' + ngay + '|' + ONE.PHIEN_BAN + '|' + nay + '|' + ['NT3.hoa_don_gan_day', 'NT3.loi_hoa_don', 'NT3.hoa_don_one', 'NT1.cua_hang', 'NT1.bang_gia', 'NT7.kho_lech_one', 'VDS.LoiDoiChieu'].map(demBan_).join('|');
  k = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, k));
  var dem = demLay_(k); if (dem) return dem;
  var kho = ngay < nay ? cnKho_(ngay, p.nhanh) : null;
  var kq = cnTinh_(ngay, nay, docBang_('NT3', 'hoa_don_gan_day'), kho);
  if (ngay < nay && !kho && p.nhanh) kq.cho_kho = true; // app cũ trả sổ kho ~15 giây: hiện trước phần còn lại, app gọi tiếp lượt đủ
  else if (ngay === nay || kho) demGhi_(k, kq, 1800); // sổ kho đọc lỗi thì không nhớ, lần sau đọc lại
  return kq;
}
/** Sổ kho + vận đơn 1 ngày từ app cũ (chỉ đọc); đọc lỗi → null. */
function cnKho_(ngay, nhanh) {
  var dem = demLay_('cnk|' + ngay + '|' + ONE.PHIEN_BAN); if (dem || nhanh) return dem;
  try {
    var r = UrlFetchApp.fetchAll(['doi_soat_kho', 'kho_data'].map(function (l) { return { url: ONE.VDS_WEB + '?loai=' + l + '&ngay=' + ngay, muteHttpExceptions: true }; })).map(function (x) { return JSON.parse(x.getContentText()); });
    if (!r[0].ok || !r[1].ok) return null;
    return cnKhoNho_(ngay, r[0].tonKho || [], r[1].rows || []);
  } catch (e) { return null; }
}
/** So từng gói + nhớ. Lượt so kho 7h / 13h / 19h (klQuet_) cũng gọi vào đây cho 8 ngày gần nhất. 2 ngày gần nhất kho còn nhập → nhớ ngắn. */
function cnKhoNho_(ngay, ton, rows) {
  var kq = klSoNgay_(ngay, ton, rows, 0.01);
  demGhi_('cnk|' + ngay + '|' + ONE.PHIEN_BAN, kq, ngay >= ngayLui_(2) ? 1500 : 21600); return kq;
}
function cnTinh_(ngay, nay, hoaDon, kho) {
  var H = hoaDon.filter(function (r) { return ngayISO_(r.ngay) === ngay; });
  var ch = {}; docBang_('NT1', 'cua_hang').forEach(function (r) { var t = bo_dau_(r.sieu_thi); if (t && !ch[t]) ch[t] = bo_dau_(r.thanh_toan); });
  var tien = 0, dong = 0, giaLech = [], giaThieu = [], phieu = {}, nguoi = {}, giao = 0, doi = 0, thu = 0;
  H.forEach(function (r) {
    var tt = bo_dau_(r.tinh_trang).replace(/\s+/g, ''), q = soTien_(r.so_luong), ten = r.nguoi_giao || '(trống)';
    var ph = phieu[r.inv_id || r.row_id] = phieu[r.inv_id || r.row_id] || { nv: ten, ch: r.cua_hang, tt: '', tien: 0, cuoi: null, giao: 0, anh: 0 };
    if (r.thanh_tien_2 !== '' && r.thanh_tien_2 != null) ph.cuoi = (ph.cuoi || 0) + soTien_(r.thanh_tien_2); // tổng CẢ PHIẾU sau chiết khấu, VAT: app cũ ghi ở dòng đầu
    if (r.link_anh) ph.anh = 1; if (!ph.tt && r.thanh_toan) ph.tt = r.thanh_toan;
    var n = nguoi[ten] = nguoi[ten] || { giao: 0, doi: 0 };
    if (tt === 'doi') { doi += q; n.doi += q; return; }
    if (tt !== 'giao' && tt !== 'thuhoi') return;
    ph.tien += tienHD_(r);
    if (tt === 'thuhoi') { thu += q; return; }
    giao += q; n.giao += q; dong++; ph.giao = 1;
    var g = giaBan_(r.cua_hang, r.san_pham), a = soTien_(r.don_gia) || (q ? soTien_(r.thanh_tien) / q : 0);
    if (!g) giaThieu.push({ nv: ten, ch: r.cua_hang, sp: r.san_pham, gia: a });
    else if (Math.abs(a - g) > 1) giaLech.push({ nv: ten, ch: r.cua_hang, sp: r.san_pham, gia: a, chuan: g, lech: Math.round((a - g) * q) });
  });
  var ds = Object.keys(phieu).map(function (k) { return phieu[k]; }), saiThu = [];
  ds.forEach(function (x) { if (x.cuoi !== null) x.tien = x.cuoi; tien += x.tien; }); // phiếu trống tổng cuối → tiền hàng
  ds.forEach(function (x) {
    if (!x.giao) return;
    var khai = ch[bo_dau_(x.ch)] || '', loai = khai.indexOf('cong no') >= 0 ? 'Công nợ' : khai.indexOf('luon') >= 0 ? 'Thu luôn' : '', ghi = bo_dau_(x.tt);
    var da = ghi.indexOf('da thanh') === 0, phan = ghi.indexOf('mot phan') === 0;
    var ly = !loai ? 'chưa khai công nợ hay thu luôn' : loai === 'Thu luôn' && !da ? 'thu luôn, phiếu ghi ' + (phan ? 'thu một phần' : 'chưa thu') : loai === 'Công nợ' && (da || phan) ? 'công nợ, phiếu ghi ' + (phan ? 'thu một phần' : 'đã thu') : '';
    if (ly) saiThu.push({ nv: x.nv, ch: x.ch, ly: ly, tien: Math.round(x.tien) });
  });
  // hàng: dòng quản lý đã đóng "Không phải lỗi" thì không tính lệch nữa
  var hang = null;
  if (kho) {
    var bo = {}, gt = {}; klTatCa_().forEach(function (x) { if (x.ngay === ngay) { if (x.tt === 'Không phải lỗi') bo[x.khoa] = 1; if (x.giai_trinh) gt[x.khoa] = x.giai_trinh; } });
    var con = kho.ds.filter(function (x) { return !bo[x.khoa]; }).map(function (x) {
      var m = {}; H.forEach(function (r) { if (x.loai !== 'Kho lệch' && bo_dau_(r.tinh_trang).replace(/\s+/g, '') === (x.loai === 'Đổi khác kho' ? 'doi' : 'thuhoi') && bo_dau_(r.nguoi_giao) === bo_dau_(x.nv) && bo_dau_(r.san_pham) === bo_dau_(x.sp)) cong_(m, r.cua_hang, soTien_(r.so_luong)); });
      return { loai: x.loai, nv: x.nv, sp: x.sp, vd: x.vd, kho: x.kho, chenh: x.chenh, gc: x.ghi_chu, gt: gt[x.khoa] || '', ch: sapGiam_(m) };
    });
    hang = { co_so: kho.co_so, thieu: kho.thieu, ds: con, bo_qua: kho.ds.length - con.length };
  }
  // đủ số liệu
  var ten = function (a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }).join(', '); };
  var loi = docBang_('NT3', 'loi_hoa_don').filter(function (r) { return ngayISO_(r.ngay) === ngay && r.loai === 'THIEU_HD' && !/da sua|xong/.test(bo_dau_(r.trang_thai)); });
  var khongAnh = ds.filter(function (x) { return !x.anh; }), cho = {};
  docBang_('NT3', 'hoa_don_one').forEach(function (r) { if (ngayISO_(r.ngay) === ngay && r.cu_tt && r.cu_tt !== HDC.XONG) cho[r.ma] = r.nguoi_tao; });
  var maCho = Object.keys(cho), dbLuc = Number(demBan_('NT3.hoa_don_gan_day')) || 0, dbNgay = dbLuc ? Utilities.formatDate(new Date(dbLuc), ONE_TZ_(), 'yyyy-MM-dd') : '';
  var muc = [
    { n: 'Sổ kho đủ người giao', ok: !!hang && !hang.thieu.length && (hang.co_so || !ds.length), ct: !hang ? (ngay === nay ? 'kho ghi sổ sau khi hết ngày' : 'chưa đọc được sổ kho, mở lại sau ít phút') : hang.thieu.length ? 'thiếu của ' + hang.thieu.join(', ') : '' },
    { n: 'Phiếu nào cũng có ảnh hoặc lý do', ok: !khongAnh.length, ct: khongAnh.length ? khongAnh.length + ' phiếu thiếu: ' + ten(khongAnh.map(function (x) { return x.nv; })) : '' },
    { n: 'Đã giao thì đều có hóa đơn', ok: !loi.length, ct: loi.map(function (r) { return r.cua_hang + ' (' + r.nv + ')'; }).join(', ') },
    { n: 'Phiếu nhập trên One đã lên Sheet cũ', ok: !maCho.length, ct: maCho.length ? maCho.length + ' phiếu chưa lên: ' + ten(maCho.map(function (m) { return cho[m]; })) : '' },
    { n: 'Số đã cập nhật sau khi hết ngày', ok: dbNgay > ngay, ct: dbNgay > ngay ? '' : 'chờ lượt cập nhật kế tiếp' }
  ];
  return { ok: true, ngay: ngay, nay: nay, dau: ngayLui_(55), dang_chay: ngay === nay, so_phieu: ds.length,
    ban: { tien: Math.round(tien), dong: dong, gia_lech: giaLech, gia_thieu: giaThieu, sai_thu: saiThu },
    hang: hang, doi: { giao: giao, doi: doi, thu: thu, nv: Object.keys(nguoi).map(function (k) { return { nv: k, giao: nguoi[k].giao, doi: nguoi[k].doi }; }).filter(function (x) { return x.giao || x.doi; }).sort(function (a, b) { return (b.giao ? b.doi / b.giao : 9) - (a.giao ? a.doi / a.giao : 9); }) },
    du: { ok: muc.every(function (m) { return m.ok; }), muc: muc } };
}
