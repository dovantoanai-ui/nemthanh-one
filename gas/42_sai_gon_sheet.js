/**
 * SHEET NGƯỜI ĐỌC CỦA SÀI GÒN (V-261225-01, anh OK 25/12/2026), nằm trong NT9:
 *  - "Danh mục cửa hàng": cùng cột với DanhMucSieuThi của van-don-sale. LÀ NGUỒN: anh gõ / dán thẳng, app đọc theo TÊN CỘT (đổi thứ tự cột được).
 *    App chỉ ghi: thêm dòng mới, sửa đúng ô vừa đổi, điền "Mã app" còn trống. Cột có tên trùng tên sản phẩm = giá riêng của cửa hàng.
 *  - "Bán cửa hàng", "Bán khách lẻ" (gồm CTV), "Xuất tặng", "Tồn kho": app tự ghi lại từ chứng từ, chỉ để xem. Mỗi lần có phiếu thì hẹn (SG_BANG_TU = ngày cũ nhất phải ghi lại),
 *    app gọi sg_bang chạy nền; lỡ sót thì chayDongBo 10 phút ghi nốt.
 */
var SGDM = { TAB: 'Danh mục cửa hàng', COT: ['Mã khách hàng', 'Siêu Thị', 'Tình trạng', 'QUẬN', 'Chuỗi', 'Tháng mở', 'SĐT', 'Tên chủ cửa hàng', 'ĐỊA CHỈ', 'NV Quản lý', 'Dùng PO/Không', 'NV Giao Hàng', 'Thanh toán', 'Sale', 'SL giao', 'Xuất VAT', 'CK Thương mại', 'Tên khách hàng'],
  CUOI: ['Tọa độ', 'Bản đồ', 'Người sửa cuối', 'Mã app'], TRA: { ngay: 'TT luôn', sau: 'Công nợ', ct: 'Trả công ty' } };
var SGB = { CH: 'Bán cửa hàng', LE: 'Bán khách lẻ', TANG: 'Xuất tặng', TON: 'Tồn kho', HEN: 'SG_BANG_TU', KHO: '9999-12-31',
  COT_CH: ['Ngày', 'Mã phiếu', 'Siêu Thị', 'Sản phẩm', 'Loại', 'Số gói', 'Đơn giá', 'Tiền hàng', 'Giảm', 'VAT', 'Thành tiền', 'Thu tiền', 'Người nhập', 'Ghi chú', 'Trạng thái'],
  COT_LE: ['Ngày', 'Mã phiếu', 'Tên khách', 'SĐT', 'Địa chỉ', 'Sản phẩm', 'Loại', 'Số gói', 'Đơn giá', 'Tiền hàng', 'Giảm', 'VAT', 'Thành tiền', 'Thu tiền', 'Người nhập', 'Ghi chú', 'Trạng thái', 'Loại khách'],
  COT_TANG: ['Ngày', 'Mã phiếu', 'Đối tác', 'SĐT', 'Địa chỉ', 'Sản phẩm', 'Số gói', 'Lý do tặng', 'Người nhập', 'Trạng thái'],
  THU_LE: { ngay: 'Nhân viên thu', sau: 'Chưa thu', ct: 'Khách chuyển khoản công ty' } };

/* ---------- DANH MỤC CỬA HÀNG ---------- */
function sgDMTab_() {
  var sh = tabMoi_('NT9', SGDM.TAB); if (sh.getLastRow() > 0) return sh;
  var cot = SGDM.COT.concat(dsSanPham_().filter(function (s) { return /^nem\b/.test(bo_dau_(s)); }), SGDM.CUOI); // sản phẩm khác: có giá thì app tự thêm cột
  sh.getRange(1, 1, sh.getMaxRows(), cot.length).setNumberFormat('@'); sh.appendRow(cot); return sh;
}
/** Vị trí cột theo tên, cột giá theo sản phẩm. */
function sgDMCot_(h) {
  var o = { c: {}, sp: {} }, ds = {}; dsSanPham_().forEach(function (s) { ds[slug_(s)] = s; });
  h.forEach(function (x, i) { var k = slug_(x); if (!k) return; if (ds[k]) { if (o.sp[ds[k]] == null) o.sp[ds[k]] = i; } else if (o.c[k] == null) o.c[k] = i; }); return o;
}
/** Cửa hàng đọc từ Sheet. moi = đang giữ khóa, đọc thẳng. Dòng có .loi là cảnh báo cho quản lý (không có ma thì chưa dùng được). */
function sgDM_(moi) {
  var k = 'sgdm|' + demBan_('NT9'), dem = moi ? null : demLay_(k); if (dem) return dem;
  var sh = sgDMTab_(), v = sh.getDataRange().getValues(), H = sgDMCot_(v[0]), c = H.c, g = function (r, t) { return c[t] == null || r[c[t]] == null ? '' : giaTri_(r[c[t]]); };
  if (c.sieu_thi == null || c.ma_app == null) return [{ ma: '', ten: '', loi: 'Tab "' + SGDM.TAB + '" thiếu cột "Siêu Thị" hoặc "Mã app". Trả lại đúng tên cột thì app mới đọc được.' }];
  var maDung = {}, tenDung = {}, so = 0, thieu = [], ra = [];
  v.forEach(function (r, i) { if (i) so = Math.max(so, Number((String(g(r, 'ma_app')).match(/^CH-(\d+)$/) || [])[1]) || 0); });
  v.forEach(function (r, i) {
    var ten = String(g(r, 'sieu_thi')).replace(/\s+/g, ' ').trim(), b = bo_dau_(ten), ma = String(g(r, 'ma_app')).trim(); if (!i || !ten) return;
    if (tenDung[b]) return ra.push({ ma: '', ten: '', loi: 'Dòng ' + (i + 1) + ': "' + ten + '" trùng tên với dòng ' + tenDung[b] + ', app chỉ dùng dòng ' + tenDung[b] + '.' }); tenDung[b] = i + 1;
    if (!ma || maDung[ma]) thieu.push({ h: i + 1, i: ra.length }); else maDung[ma] = 1;
    var gia = {}, la = [], tt = bo_dau_(g(r, 'tinh_trang')), tra = bo_dau_(g(r, 'thanh_toan')), ck = g(r, 'ck_thuong_mai'), pt = typeof ck === 'number' ? (ck > 0 && ck < 1 ? Math.round(ck * 10000) / 100 : ck) : ck === '' ? '' : Number(String(ck).replace('%', '').replace(',', '.').trim());
    Object.keys(H.sp).forEach(function (s) { var x = r[H.sp[s]], n; if (x === '' || x == null) return; n = soTien_(x); if (n >= 1000 && n <= 5000000 && n === Math.floor(n)) gia[s] = n; else la.push('giá ' + s + ' "' + x + '"'); });
    if (pt !== '' && !(pt >= 0 && pt <= 100)) { la.push('CK "' + ck + '"'); pt = ''; }
    ra.push({ ma: ma, ten: ten, dia_chi: String(g(r, 'dia_chi')), sdt: String(g(r, 'sdt')), chu: String(g(r, 'ten_chu_cua_hang')), tra: /^tt|ngay/.test(tra) ? 'ngay' : /cong ty/.test(tra) ? 'ct' : 'sau', giam_pt: pt, vat: /^xuat/.test(bo_dau_(g(r, 'xuat_vat'))),
      gia: JSON.stringify(gia), trang_thai: !tt || tt === 'dang ban' ? 'ok' : 'nghi', h: i + 1, loi: la.length ? ten + ': ' + la.join(', ') + ' chưa đọc được.' : '' });
  });
  if (thieu.length) {
    if (!moi) { var kq = dlKhoa_(function () { return { ok: true, ds: sgDM_(true) }; }); if (!kq.ok) return ra.map(function (r, i) { return thieu.some(function (t) { return t.i === i; }) ? Object.assign(r, { ma: '' }) : r; }); ra = kq.ds; } // đang có người ghi: lần sau cấp mã
    else { thieu.forEach(function (t) { var ma = String(++so); while (ma.length < 2) ma = '0' + ma; ra[t.i].ma = 'CH-' + ma; sh.getRange(t.h, c.ma_app + 1, 1, 1).setNumberFormat('@').setValues([['CH-' + ma]]); }); SpreadsheetApp.flush(); }
  }
  if (!moi) demGhi_(k, ra, 60); return ra;
}
/** Sản phẩm chưa có cột giá → chèn trước Tọa độ. Trả { v: dữ liệu, H: vị trí cột }. */
function sgDMCotGia_(sh, ds) {
  var v = sh.getDataRange().getValues(), H = sgDMCot_(v[0]);
  ds.forEach(function (s) {
    if (H.sp[s] != null) return; var k = H.c.toa_do == null ? v[0].length : H.c.toa_do; if (H.c.toa_do != null) sh.insertColumnBefore(k + 1);
    sh.getRange(1, k + 1, 1, 1).setNumberFormat('@').setValues([[s]]); v = sh.getDataRange().getValues(); H = sgDMCot_(v[0]);
  }); return { v: v, H: H };
}
/** Ghi 1 cửa hàng. h = 0: thêm dòng. o: { slug cột: giá trị }, gia: { sp: số } (sp có trong bảng cũ mà không gửi = xóa ô). */
function sgDMGhi_(h, o, gia) {
  var sh = sgDMTab_(), x0 = sgDMCotGia_(sh, Object.keys(gia)), v = x0.v, H = x0.H;
  var W = {}; Object.keys(o).forEach(function (t) { if (H.c[t] != null) W[H.c[t]] = String(o[t]); }); Object.keys(H.sp).forEach(function (s) { W[H.sp[s]] = gia[s] ? String(gia[s]) : ''; });
  if (!h) { h = 1; v.forEach(function (r, i) { if (String(r[H.c.sieu_thi] || '').trim()) h = i + 1; }); h++; if (h > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200); }
  var cu = v[h - 1] || []; Object.keys(W).forEach(function (i) { var x = cu[i] == null ? '' : cu[i]; if (String(x) !== W[i] && !(typeof x === 'number' && W[i] !== '' && x === Number(W[i]))) sh.getRange(h, Number(i) + 1, 1, 1).setNumberFormat('@').setValues([[W[i]]]); });
  SpreadsheetApp.flush(); demMoi_('NT9');
}
/** Mở mới: nhân viên cũng ghi được, chỉ gồm ten, dia_chi, sdt, chu, gia. Sửa (p.ma): quản lý, thêm tra, giam_pt, vat, nghi. */
function sgCuaHang_(nv, p) {
  var q = sgCan_(nv, p.ma ? 'ql' : 'ban');
  var kq = dlKhoa_(function () {
    var D = sgDoc_(true), cu = p.ma ? sgLay_(D, 'cua_hang', p.ma) : null, ten = ntChu_(p.ten, 120), dc = ntChu_(p.dia_chi, 200), sdt = ntChu_(p.sdt, 30), gia = sgGia_(p.gia), luc = bayGio_(), ai = vcTen_(nv) + ' ' + luc.slice(8, 10) + '/' + luc.slice(5, 7) + ' ' + luc.slice(11, 16);
    if (ten.length < 2) throw slLoi_('Nhập tên cửa hàng.'); if (!cu && dc.length < 5) throw slLoi_('Nhập địa chỉ cửa hàng.'); if (sdt && !/^[\d\s.+\-\/]{8,30}$/.test(sdt)) throw slLoi_('SĐT chưa đúng.');
    Object.keys(gia).forEach(function (s) { if (gia[s] < 1000) throw slLoi_('Giá ' + s + ' thấp quá, gõ đủ số (ví dụ 52.000).'); });
    var tr = D.cua_hang.filter(function (r) { return r.ten && bo_dau_(r.ten) === bo_dau_(ten) && (!cu || r.ma !== cu.ma); })[0];
    if (tr) { if (!cu && tr.dia_chi === dc && tr.gia === JSON.stringify(gia)) return { ok: true, ma: tr.ma, lap_lai: true }; throw slLoi_('Đã có cửa hàng "' + tr.ten + '".'); }
    var o = { sieu_thi: ten, dia_chi: dc, sdt: sdt, ten_chu_cua_hang: ntChu_(p.chu, 80), nguoi_sua_cuoi: ai }, ma = cu ? cu.ma : sgMa_(D, 'cua_hang', 'CH-');
    if (cu) {
      if (!SGDM.TRA[p.tra]) throw slLoi_('Chọn cách thu tiền.'); var pt = p.giam_pt === '' || p.giam_pt == null ? '' : sgPt_(p.giam_pt);
      if (p.tra !== cu.tra) o.thanh_toan = SGDM.TRA[p.tra]; if (pt !== cu.giam_pt) o.ck_thuong_mai = pt === '' ? '' : String(pt).replace('.', ',') + '%'; if (!!p.vat !== !!cu.vat) o.xuat_vat = p.vat ? 'Xuất Vat' : 'Không'; if (!!p.nghi !== (cu.trang_thai === 'nghi')) o.tinh_trang = p.nghi ? 'Dừng bán' : 'Đang bán';
    } else Object.assign(o, { ma_khach_hang: ma, tinh_trang: 'Đang bán', thang_mo: 'T' + Number(luc.slice(5, 7)) + '/' + luc.slice(0, 4), nv_quan_ly: 'Sài Gòn', thanh_toan: SGDM.TRA.sau, ban_do: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.toa_do || dc), ma_app: ma }, p.toa_do ? { toa_do: ntChu_(p.toa_do, 60) } : {});
    sgDMGhi_(cu ? cu.h : 0, o, gia); nhatKy_(nv.id, cu ? 'sg_sửa cửa hàng' : 'sg_thêm cửa hàng', 'NT9.' + SGDM.TAB, ma, cu || null, Object.assign({ gia: gia }, o)); return { ok: true, ma: ma, ten: ten, dc: dc };
  });
  if (kq.ok && !p.ma && !kq.lap_lai && !q.ql) sgBao_(nv, function (n, q2) { return n.vai === 'chu' || (q2 && q2.ql && q2.ban); }, 'Sài Gòn mở cửa hàng mới: ' + kq.ten, vcTen_(nv) + ' thêm. ' + kq.dc, 'sg_ch');
  return kq;
}

/** Dán cả danh sách trên app (anh yêu cầu 25/12). p.bang = [[ô]], dòng đầu là tên cột thì đọc theo tên, không có thì hiểu là Tên | Địa chỉ | SĐT | Tên chủ.
 *  p.ghi trống = chỉ xem trước; có = thêm các dòng đọc được (dòng trùng tên / sai thì bỏ qua và báo). Không sửa cửa hàng đã có. */
var SGDS = { MAX: 500, TEN: { ten_cua_hang: 'sieu_thi', cua_hang: 'sieu_thi', ten: 'sieu_thi', ten_sieu_thi: 'sieu_thi', dia_chi_cua_hang: 'dia_chi', dien_thoai: 'sdt', so_dien_thoai: 'sdt', ten_chu: 'ten_chu_cua_hang', chu: 'ten_chu_cua_hang', chu_cua_hang: 'ten_chu_cua_hang', chiet_khau: 'ck_thuong_mai', vat: 'xuat_vat' },
  NHAN: ['ma_khach_hang', 'sieu_thi', 'tinh_trang', 'quan', 'chuoi', 'thang_mo', 'sdt', 'ten_chu_cua_hang', 'dia_chi', 'dung_po_khong', 'nv_giao_hang', 'thanh_toan', 'sale', 'sl_giao', 'xuat_vat', 'ck_thuong_mai', 'ten_khach_hang', 'toa_do', 'ban_do'] };
function sgCuaHangDS_(nv, p) {
  sgCan_(nv, 'ql');
  var B = (Array.isArray(p.bang) ? p.bang : []).map(function (r) { return (Array.isArray(r) ? r : []).slice(0, 120).map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); }); }).filter(function (r) { return r.some(String); });
  if (!B.length) throw slLoi_('Chưa có dòng nào.'); if (B.length > SGDS.MAX + 1) throw slLoi_('Mỗi lần dán tối đa ' + SGDS.MAX + ' cửa hàng.');
  var lam = function (D, ghi) {
    var ten = {}, spMap = {}, bo = [], cot; dsSanPham_().forEach(function (s) { spMap[slug_(s)] = s; });
    var dau = B[0].map(function (x) { var k = slug_(x); return SGDS.TEN[k] || k; }), coDau = dau.indexOf('sieu_thi') >= 0;
    if (coDau) cot = dau.map(function (k, i) { if (spMap[k]) return { sp: spMap[k] }; if (SGDS.NHAN.indexOf(k) >= 0 && dau.indexOf(k) === i) return { c: k }; if (B[0][i] && !/^(nv_quan_ly|ma_app|nguoi_sua_cuoi|stt)$/.test(k)) bo.push(B[0][i]); return {}; });
    else { if (B.some(function (r) { return r.slice(4).some(String); })) throw slLoi_('Danh sách có hơn 4 cột thì dòng đầu phải là tên cột (Siêu Thị, Địa chỉ, SĐT, tên các mã…).'); cot = ['sieu_thi', 'dia_chi', 'sdt', 'ten_chu_cua_hang'].map(function (k) { return { c: k }; }); }
    D.cua_hang.forEach(function (r) { if (r.ten) ten[bo_dau_(r.ten)] = 'Đã có trong danh mục'; });
    var luc = bayGio_(), so = Number(sgMa_(D, 'cua_hang', 'CH-').slice(3)), them = [], ds = [];
    B.slice(coDau ? 1 : 0).forEach(function (r) {
      var o = {}, gia = {}, loi = [], b; cot.forEach(function (k, i) {
        var x = r[i] || ''; if (!x) return; if (k.c) { o[k.c] = ntChu_(x, 200); return; } if (!k.sp) return;
        var n = soTien_(x.replace(/ ?(vnđ|vnd|đ)$/i, '')); if (n >= 1000 && n <= 5000000 && n === Math.floor(n)) gia[k.sp] = n; else loi.push('giá ' + k.sp + ' "' + x + '" chưa đúng');
      });
      o.sieu_thi = (o.sieu_thi || '').slice(0, 120); b = bo_dau_(o.sieu_thi); if (o.sieu_thi.length < 2) loi.unshift('thiếu tên cửa hàng');
      if (o.sdt) { var t = String(r[cot.map(function (k) { return k.c; }).indexOf('sdt')]).replace(/^\+?84(?=\d{9}$)/, '0'); if (/^[1-9]\d{8}$/.test(t)) t = '0' + t; if (/^[\d\s.+\-\/]{8,30}$/.test(t)) o.sdt = ntChu_(t, 30); else loi.push('SĐT "' + t + '" chưa đúng'); } // Excel hay làm mất số 0 đầu
      if (o.ck_thuong_mai) { var ck = o.ck_thuong_mai, n = Number(ck.replace('%', '').replace(',', '.').trim()); if (!(n >= 0 && n <= 100)) loi.push('CK "' + ck + '" chưa đúng'); else o.ck_thuong_mai = String(ck.indexOf('%') < 0 && n < 1 ? Math.round(n * 10000) / 100 : n).replace('.', ',') + '%'; }
      if (!loi.length && ten[b]) return ds.push({ ten: o.sieu_thi, tt: 'trung', ghi: ten[b] }); if (loi.length) return ds.push({ ten: o.sieu_thi, tt: 'loi', ghi: loi.join(', ') });
      ten[b] = 'Trùng dòng khác trong danh sách dán'; var ma = String(so++); while (ma.length < 2) ma = '0' + ma; ma = 'CH-' + ma;
      ds.push({ ten: o.sieu_thi, tt: 'moi', dc: o.dia_chi || '', gia: Object.keys(gia).length });
      them.push({ o: Object.assign({ ma_khach_hang: ma, tinh_trang: 'Đang bán', thang_mo: 'T' + Number(luc.slice(5, 7)) + '/' + luc.slice(0, 4), thanh_toan: SGDM.TRA.sau }, o.dia_chi ? { ban_do: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.dia_chi) } : {}, o, { nv_quan_ly: 'Sài Gòn', nguoi_sua_cuoi: vcTen_(nv) + ' ' + luc.slice(8, 10) + '/' + luc.slice(5, 7) + ' ' + luc.slice(11, 16), ma_app: ma }), gia: gia });
    });
    var kq = { ok: true, ds: ds, moi: them.length, bo: bo }; if (!ghi) return kq; if (!them.length) throw slLoi_('Không còn dòng nào để thêm, các cửa hàng này đã có hoặc bị lỗi.');
    var co = {}; them.forEach(function (x) { Object.keys(x.gia).forEach(function (s) { co[s] = 1; }); });
    var sh = sgDMTab_(), x0 = sgDMCotGia_(sh, Object.keys(co)), H = x0.H, w = x0.v[0].length, h = sh.getLastRow() + 1;
    var M = them.map(function (x) { var a = []; for (var i = 0; i < w; i++) a.push(''); Object.keys(x.o).forEach(function (k) { if (H.c[k] != null) a[H.c[k]] = String(x.o[k]); }); Object.keys(x.gia).forEach(function (s) { a[H.sp[s]] = String(x.gia[s]); }); return a; });
    if (h + M.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), h + M.length - sh.getMaxRows() + 200);
    sh.getRange(h, 1, M.length, w).setNumberFormat('@').setValues(M); SpreadsheetApp.flush(); demMoi_('NT9');
    nhatKy_(nv.id, 'sg_dán danh sách cửa hàng', 'NT9.' + SGDM.TAB, them[0].o.ma_app + '..' + them[them.length - 1].o.ma_app, null, { so: them.length, ten: them.map(function (x) { return x.o.sieu_thi; }).join(' | ').slice(0, 5000) }); return kq;
  };
  if (!p.ghi) return lam(sgDoc_(), false);
  return dlKhoa_(function () { return lam(sgDoc_(true), true); });
}

/* ---------- 4 TAB THEO DÕI ---------- */
function sgBangHen_(ngay) { var p = PropertiesService.getScriptProperties(), ds = ngay.concat(p.getProperty(SGB.HEN) || SGB.KHO).filter(String).filter(Boolean).sort(); p.setProperty(SGB.HEN, ds[0]); }
/** 1 phiếu → các dòng sản phẩm; giảm và VAT chia theo tiền từng dòng, dòng tiền cuối nhận phần lẻ nên cộng lại đúng bằng phiếu. */
function sgBangDong_(r) {
  var ct = sgJ_(r.chi_tiet, []), kx = sgKieu_(r), le = kx !== 'ch', huy = r.trang_thai === 'huy', hang = Number(r.tien_hang), con = { g: Number(r.giam), v: Number(r.vat) };
  if (kx === 'tang') return ct.map(function (x) { return [r.ngay, r.ma, r.khach, r.sdt, r.dia_chi, x.sp, huy ? '' : x.sl, (huy ? 'Tặng ' + x.sl + ' gói. ' : '') + r.ghi_chu, r.nguoi, huy ? 'Đã hủy' : '']; });
  var tien = ct.map(function (x) { return x.tt === 'Giao' ? x.sl * x.gia : x.tt === 'Thu hồi' ? -x.sl * x.gia : 0; }), cuoi = -1; tien.forEach(function (t, i) { if (t) cuoi = i; });
  return ct.map(function (x, i) {
    var t = tien[i], g = i === cuoi ? con.g : hang ? Math.round(Number(r.giam) * t / hang) : 0, v = i === cuoi ? con.v : hang ? Math.round(Number(r.vat) * t / hang) : 0; con.g -= g; con.v -= v;
    var so = huy ? ['', '', '', '', '', ''] : [x.sl, x.gia || 0, t, g, v, t - g + v];
    return [r.ngay, r.ma].concat(le ? [r.khach, r.sdt, r.dia_chi] : [r.cua_hang], [x.sp, x.tt], so, [le ? SGB.THU_LE[r.tra] : SG.MO[r.tra], r.nguoi, (huy ? x.tt + ' ' + x.sl + ' gói. ' : '') + (r.ghi_chu || ''), huy ? 'Đã hủy' : ''], le ? [kx === 'ctv' ? 'CTV' : 'Khách lẻ'] : []);
  });
}
function sgBangGhi_(tab, cot, phieu, tu) {
  var sh = tabMoi_('NT9', tab), n = sh.getLastRow(), k = 0, cu; if (!n) { sh.appendRow(cot); n = 1; } else if (String(sh.getRange(1, cot.length).getValues()[0][0]) !== cot[cot.length - 1]) { sh.getRange(1, 1, 1, cot.length).setValues([cot]); tu = ''; } // thêm cột: ghi lại cả tab
  cu = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (r) { return ngayISO_(r[0]); }) : [];
  if (cu.some(function (d, i) { return !d || (i && d < cu[i - 1]); })) tu = ''; // có người xếp lại hay sửa tay: ghi lại cả tab
  while (tu && k < cu.length && cu[k] < tu) k++;
  var ds = []; phieu.filter(function (r) { return r.ngay >= tu; }).sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : a.luc < b.luc ? -1 : 1; }).forEach(function (r) { ds = ds.concat(sgBangDong_(r)); });
  if (ds.length) {
    if (k + 1 + ds.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), k + 1 + ds.length - sh.getMaxRows() + 200);
    var dg = cot.map(function (c) { return c === 'Ngày' ? 'dd/MM/yyyy' : /^(Số gói|Đơn giá|Tiền hàng|Giảm|VAT|Thành tiền)$/.test(c) ? '#,##0' : '@'; });
    sh.getRange(k + 2, 1, ds.length, cot.length).setNumberFormats(ds.map(function () { return dg; })).setValues(ds);
  }
  var du = cu.length - k - ds.length; if (du > 0) sh.getRange(k + 2 + ds.length, 1, du, cot.length).clearContent();
}
/** Ghi lại phần đã hẹn. Lỗi thì giữ hẹn cho lần sau. */
function sgBangLam_() {
  var p = PropertiesService.getScriptProperties(); if (!p.getProperty(SGB.HEN)) return { ok: true };
  return dlKhoa_(function () {
    var tu = p.getProperty(SGB.HEN); if (!tu) return { ok: true }; var D = sgDoc_(true);
    if (tu < SGB.KHO) { sgBangGhi_(SGB.CH, SGB.COT_CH, D.phieu.filter(function (r) { return sgKieu_(r) === 'ch'; }), tu); sgBangGhi_(SGB.LE, SGB.COT_LE, D.phieu.filter(sgLe_), tu); sgBangGhi_(SGB.TANG, SGB.COT_TANG, D.phieu.filter(function (r) { return sgKieu_(r) === 'tang'; }), tu); }
    var sh = tabMoi_('NT9', SGB.TON), n = sh.getLastRow(), luc = bayGio_(), ds = [['Sản phẩm', 'Tồn (gói)', 'Ngày sản xuất cũ nhất', 'Cập nhật lúc']].concat(sgKho_(D, '9999').map(function (x) { return [x.sp, String(x.ton), x.lo.length && x.lo[0].nsx ? nhanNgay_(x.lo[0].nsx) : '', luc.slice(8, 10) + '/' + luc.slice(5, 7) + ' ' + luc.slice(11, 16)]; }));
    sh.getRange(1, 1, ds.length, 4).setNumberFormats(ds.map(function () { return ['@', '#,##0', '@', '@']; })).setValues(ds.map(function (r, i) { return i ? [r[0], Number(r[1]), r[2], r[3]] : r; })); if (n > ds.length) sh.getRange(ds.length + 1, 1, n - ds.length, 4).clearContent();
    SpreadsheetApp.flush(); p.setProperty(SGB.HEN, ''); return { ok: true, ghi: 1 };
  });
}
function sgBangGoi_(nv) { return sgBangLam_(); }
