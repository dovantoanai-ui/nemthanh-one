/**
 * PHÒNG KẾ TOÁN (V-261226-24, anh 26/12/2026: "làm hết đi, lưu ý trải nghiệm người dùng"). Chỉ phòng Kế toán + Giám đốc.
 *  - Xuất hóa đơn chiều + danh bạ thuế, soát bán hàng: đi qua ĐÚNG cửa app kế toán cũ đang dùng (API-XuatHoaDon, ketoan-hn), không ghi thẳng Sheet, không sửa code hệ cũ.
 *    Địa chỉ 2 web app: ONE.HD_WEB, ONE.KT_WEB ở gas/zz_rieng.js (không trong git). Mã kết nối: Giám đốc nhập 1 lần trên app, nằm ở Script Properties, không bao giờ trả về app.
 *  - MISA: One chỉ soát rồi tạo file Excel, kế toán tự nhập vào MISA. NT5.kt_misa_one ghi phiếu nào đã vào file để không nhập 2 lần.
 *  - Công nợ: kế toán nạp file "Chi tiết công nợ phải thu khách hàng" xuất từ MISA. NT5.kt_cong_no_one: mỗi lần nạp 1 đợt, chỉ đọc đợt mới nhất, không xóa đợt cũ.
 */
var KT = { MA: 'ONE_KT_MA', MISA: 'kt_misa_one', CN: 'kt_cong_no_one', GIAY: 'kt_hd_giay_one',
  COT_MISA: ['ngay', 'inv', 'so_ct', 'cua_hang', 'tien', 'nguoi', 'luc', 'trang_thai', 'lan'],
  COT_CN: ['dot', 'den_ngay', 'nap_luc', 'nap_boi', 'ma', 'ten', 'du', 'tu_ngay', 'truoc', 'tra_cuoi'],
  COT_GIAY: ['ngay', 'cua_hang', 'co', 'nguoi', 'luc'],
  DB: ['sieuThi', 'nguoiMua', 'tenKH', 'donVi', 'mst', 'diaChiPhapNhan', 'email', 'cachXuat', 'khongXuatNgay', 'ck', 'grossUp', 'rule', 'khongGopMa'] };

function ktQuyen_(nv) { return coQuyenPB_(nv, 'ke-toan'); }
function ktMa_() { return PropertiesService.getScriptProperties().getProperty(KT.MA) || ''; }
function ktChu_(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 200); }
function ktVN_(iso) { var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) throw slLoi_('Ngày chưa đúng.'); return m[3] + '/' + m[2] + '/' + m[1]; }
function ktISO_(vn) { var m = String(vn || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ngayISO_(vn) || ''; }

/** Gọi 1 hoặc nhiều lệnh sang app kế toán cũ. ds: [{web:'HD'|'KT', q:{}} đọc | {web, post:{}} ghi] → mảng kết quả. Lỗi thì ném, không trả dở. */
function ktGoi_(ds, ma) {
  ma = ma || ktMa_(); if (!ma) { var e0 = slLoi_('Chưa có mã kết nối app kế toán. Giám đốc nhập 1 lần ở phòng Kế toán.'); e0.canMa = 1; throw e0; }
  var url = { HD: ONE.HD_WEB, KT: ONE.KT_WEB };
  var req = ds.map(function (x) {
    if (!url[x.web]) throw slLoi_('Máy chủ One chưa có địa chỉ app kế toán.');
    if (x.post) return { url: url[x.web], method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify(Object.assign({ token: ma }, x.post)), muteHttpExceptions: true, followRedirects: true };
    var q = Object.assign({ token: ma }, x.q);
    return { url: url[x.web] + '?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&'), muteHttpExceptions: true, followRedirects: true };
  });
  var tra; try { tra = UrlFetchApp.fetchAll(req); } catch (e) { throw slLoi_('Không gọi được app kế toán cũ. Thử lại sau ít phút.'); } // không kèm lỗi gốc: trong đó có địa chỉ + mã
  return tra.map(function (r) {
    var j; try { j = JSON.parse(r.getContentText()); } catch (e) { throw slLoi_('App kế toán cũ đang bận (mã ' + r.getResponseCode() + '). Thử lại sau ít phút.'); }
    var loi = j.error || (j.ok === false && !(j.loi && j.loi.length) ? j.msg || 'lỗi' : '');
    if (loi) { if (/token/i.test(loi)) { var e1 = slLoi_('Mã kết nối app kế toán không đúng.'); e1.canMa = 1; throw e1; } throw slLoi_(/dang co nguoi khac/i.test(loi) ? 'Có người đang kéo hóa đơn. Đợi 30 giây rồi bấm lại.' : 'App kế toán cũ báo: ' + ktChu_(loi, 160)); }
    return j;
  });
}

function ktDinhTuyen_(nv, p) {
  if (!ktQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var f = { kt_nay: ktNay_, kt_ma: ktDatMa_, kt_hd_xem: ktHdXem_, kt_hd_keo: ktHdKeo_, kt_hd_luu: ktHdLuu_, kt_hd_bo: ktHdBo_, kt_hd_giay: ktHdGiay_, kt_db_luu: ktDbLuu_,
    kt_soat: ktSoat_, kt_soat_luu: ktSoatLuu_, kt_misa_ghi: ktMisaGhi_, kt_misa_bo: ktMisaBo_, kt_cn: ktCn_, kt_cn_nap: ktCnNap_, kt_mo_quy: ktMoQuy_ }[p.loai];
  if (!f) return { ok: false, loi: 'loai không hỗ trợ: ' + p.loai };
  try { return f(nv, p); } catch (e) { if (e && e.sl) return { ok: false, loi: e.message, can_ma: e.canMa ? (nv.vai === 'chu' ? 'nhap' : 'cho') : undefined }; throw e; }
}

/** Giám đốc nhập mã kết nối: thử cả 2 app cũ đúng rồi mới lưu. */
function ktDatMa_(nv, p) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Giám đốc nhập được mã kết nối.' };
  var ma = String(p.ma || '').trim(); if (!ma || ma.length > 200) throw slLoi_('Nhập mã kết nối.');
  ktGoi_([{ web: 'HD', q: { action: 'docChieu' } }, { web: 'KT', q: { action: 'mapCH' } }], ma);
  PropertiesService.getScriptProperties().setProperty(KT.MA, ma); nhatKy_(nv.id, 'dat_ma_ke_toan', '', '');
  return { ok: true };
}

/* ---------- XUẤT HÓA ĐƠN ---------- */
function ktDb_(m) { var o = {}; KT.DB.forEach(function (k) { o[k] = typeof m[k] === 'boolean' ? m[k] : ktChu_(m[k], 300); }); if (typeof m.mst === 'number' && o.mst.length === 9) o.mst = '0' + o.mst; ['khongXuatNgay', 'khongGopMa'].forEach(function (k) { o[k] = o[k] === true || /^(true|x|1|co|có|yes)$/i.test(o[k]); }); o.sua = ktChu_([m._suaBoi, m._suaLuc].filter(String).join(' · '), 60); return o; }
function ktHdXem_(nv) {
  var k = ktGoi_([{ web: 'HD', q: { action: 'docChieu' } }, { web: 'HD', q: { action: 'docMasterCuaHang' } }]), ngay = ktISO_(k[0].ngay), giay = {};
  docBangSheet_('NT5', KT.GIAY).forEach(function (r) { if (ngayISO_(r.ngay) === ngay) giay[r.cua_hang] = String(r.co) === '1'; });
  return { ok: true, nay: homNay_(), ngay: ngay, dong: (k[0].rows || []).map(function (r) { return { h: r.rowSheet, stt: String(r.stt), ch: ktChu_(r.cuaHang, 600), sp: ktChu_(r.sp), dvt: ktChu_(r.dvt), sl: so_(r.sl), dg: so_(r.dg), donVi: ktChu_(r.donVi, 300), mst: ktChu_(r.mst), diaChi: ktChu_(r.diaChi, 400), email: ktChu_(r.email, 300), nguoiMua: ktChu_(r.nguoiMua, 300) }; }),
    danh_ba: (k[1].master || []).map(ktDb_), giay: Object.keys(giay).filter(function (c) { return giay[c]; }) };
}
function ktHdKeo_(nv, p) {
  var ngay = p.ngay ? ngayISO_(p.ngay) : homNay_(); if (!ngay || ngay > homNay_()) throw slLoi_('Ngày chưa đúng.');
  var k = ktGoi_([{ web: 'HD', q: { action: 'keoChieu', ngay: ktVN_(ngay) } }])[0]; nhatKy_(nv.id, 'kt_keo_hoa_don', '', ngay);
  var r = ktHdXem_(nv); r.vua_keo = { hd: Number(k.soHoaDon) || 0, thang: Number(k.congNoThang) || 0 }; return r;
}
/** Danh sách trên Sheet có thể vừa bị kéo lại ở máy khác: hàng nào không còn đúng cửa hàng + ngày thì không ghi. */
function ktHdKhop_(ngay, dong) {
  var k = ktGoi_([{ web: 'HD', q: { action: 'docChieu' } }])[0], m = {}; (k.rows || []).forEach(function (r) { m[r.rowSheet] = r; });
  if (ktISO_(k.ngay) !== ngay || !dong.length || !dong.every(function (d) { var r = m[Number(d.h)]; return r && String(r.stt) === String(d.stt) && ktChu_(r.cuaHang, 600) === d.ch && ktChu_(r.sp) === (d.sp0 === undefined ? d.sp : d.sp0); }))
    throw slLoi_('Danh sách vừa được kéo lại hoặc sửa ở máy khác. Bấm Tải lại rồi sửa tiếp.');
}
function ktHdLuu_(nv, p) {
  var ds = (p.dong || []).slice(0, 60), g = p.chung || {}, ngay = String(p.ngay || ''), mst = String(g.mst || '').replace(/\s/g, '');
  if (mst && !/^\d{10}(-?\d{3})?$|^\d{12}$/.test(mst)) throw slLoi_('Mã số thuế phải có 10, 12 hoặc 13 số.');
  if (ds.some(function (d) { return !ktChu_(d.sp) || !(Number(d.sl) > 0) || !(Number(d.dg) >= 0); })) throw slLoi_('Có dòng thiếu tên hàng, số lượng hoặc đơn giá.');
  return dlKhoa_(function () {
    ktHdKhop_(ngay, ds);
    var c = { donVi: ktChu_(g.donVi, 300), mst: mst, diaChi: ktChu_(g.diaChi, 400), email: ktChu_(g.email, 300), nguoiMua: ktChu_(g.nguoiMua, 300) };
    ktGoi_([{ web: 'HD', post: { action: 'suaChieu', rows: ds.map(function (d) { return Object.assign({ rowSheet: Number(d.h), sp: ktChu_(d.sp), dvt: ktChu_(d.dvt, 20), sl: Number(d.sl), dg: Number(d.dg) }, c); }) } }]);
    var db = null, ch = ktChu_(ds[0].ch, 300);
    if (p.danh_ba && ch.indexOf('(GỘP)') < 0) try { ktLuuDb_(nv, ch, { donVi: c.donVi, mst: c.mst, diaChiPhapNhan: c.diaChi, email: c.email, nguoiMua: c.nguoiMua }); db = true; } catch (e) { if (!e.sl) throw e; db = e.message; }
    nhatKy_(nv.id, 'kt_sua_hoa_don', ngay, ch); return { ok: true, danh_ba: db };
  });
}
function ktHdBo_(nv, p) {
  var ds = (p.dong || []).slice(0, 60);
  return dlKhoa_(function () { ktHdKhop_(String(p.ngay || ''), ds); ktGoi_([{ web: 'HD', post: { action: 'xoaChieu', rowSheets: ds.map(function (d) { return Number(d.h); }) } }]); nhatKy_(nv.id, 'kt_bo_hoa_don', p.ngay, ktChu_(ds[0].ch)); return { ok: true }; });
}
function ktThem_(ten, cot, ds) {
  if (!ds.length) return; var sh = ntTab_(ten, cot), dau = sh.getLastRow() + 1; if (sh.getMaxRows() < dau + ds.length) sh.insertRowsAfter(sh.getMaxRows(), ds.length + 200);
  sh.getRange(dau, 1, ds.length, cot.length).setNumberFormat('@').setValues(ds.map(function (o) { return cot.map(function (c) { return o[c] == null ? '' : String(o[c]); }); })); SpreadsheetApp.flush();
}
function ktHdGiay_(nv, p) {
  var ngay = ngayISO_(p.ngay), ch = ktChu_(p.ch, 600); if (!ngay || !ch) throw slLoi_('Thiếu cửa hàng.');
  return dlKhoa_(function () { ktThem_(KT.GIAY, KT.COT_GIAY, [{ ngay: ngay, cua_hang: ch, co: p.co ? '1' : '0', nguoi: vcTen_(nv), luc: bayGio_() }]); return { ok: true }; }); // đọc: dòng sau cùng thắng
}
function ktLuuDb_(nv, keyCu, rec) {
  var k = ktGoi_([{ web: 'HD', post: { action: 'luuCuaHang', may: 'One ' + vcTen_(nv), rows: [{ keyCu: keyCu, rec: rec }] } }])[0];
  if (k.loi && k.loi.length) throw slLoi_('Danh bạ chưa lưu: ' + k.loi.map(function (x) { return String(x).replace(/ da co trong danh ba.*/, ' đã có trong danh bạ, sửa dòng cũ').replace(/ da ton tai/, ' đã có trong danh bạ'); }).join('; '));
  nhatKy_(nv.id, 'kt_danh_ba', '', keyCu || rec.sieuThi, null, rec);
}
function ktDbLuu_(nv, p) {
  var r = p.rec || {}, rec = {}; KT.DB.forEach(function (k) { if (k in r) rec[k] = typeof r[k] === 'boolean' ? r[k] : ktChu_(r[k], 400); });
  if (!rec.sieuThi) throw slLoi_('Nhập tên cửa hàng.');
  if (rec.mst) { rec.mst = rec.mst.replace(/\s/g, ''); if (!/^\d{10}(-?\d{3})?$|^\d{12}$/.test(rec.mst)) throw slLoi_('Mã số thuế phải có 10, 12 hoặc 13 số.'); }
  ['ck', 'grossUp'].forEach(function (k) { if (rec[k] && !(parseFloat(rec[k].replace(',', '.')) >= 0 && parseFloat(rec[k].replace(',', '.')) < 100)) throw slLoi_('Phần trăm phải từ 0 đến dưới 100.'); if (rec[k]) rec[k] = rec[k].replace(',', '.'); });
  ktLuuDb_(nv, ktChu_(p.cu, 300), rec); return { ok: true };
}

/* ---------- SOÁT BÁN HÀNG → FILE MISA ---------- */
function ktCsv_(s) {
  var ra = [], d = [], o = '', q = false; s = String(s || '');
  for (var i = 0; i < s.length; i++) { var c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { o += '"'; i++; } else q = false; } else o += c; }
    else if (c === '"') q = true; else if (c === ',') { d.push(o); o = ''; } else if (c === '\n') { d.push(o); ra.push(d); d = []; o = ''; } else if (c !== '\r') o += c; }
  if (o || d.length) { d.push(o); ra.push(d); } return ra;
}
function ktMisaCo_(ngay) { var m = {}; docBangSheet_('NT5', KT.MISA).forEach(function (r) { if (ngayISO_(r.ngay) === ngay) { if (r.trang_thai === 'huy') delete m[r.inv]; else m[r.inv] = { ct: r.so_ct, luc: String(r.luc).slice(0, 16), ai: r.nguoi, lan: r.lan }; } }); return m; }
function ktSoat_(nv, p) {
  var ngay = ngayISO_(p.ngay) || homNay_(), k = ktGoi_([{ web: 'KT', q: { action: 'hoaDonCsv', ngay: ktVN_(ngay) } }, { web: 'KT', q: { action: 'mapCH' } }, { web: 'KT', q: { action: 'mapSP' } }]);
  if (!k[1].map || !Object.keys(k[1].map).length) throw slLoi_('Chưa đọc được mã cửa hàng. Thử lại sau ít phút.');
  var ma = {}; Object.keys(k[1].map).forEach(function (c) { if (k[1].map[c]) ma[ktK_(c)] = k[1].map[c]; });
  var sp = {}; (k[2].sp || []).forEach(function (e) { (e.aliases || []).forEach(function (a) { sp[ktK_(a)] = e; }); });
  var nvM = {}; Object.keys(k[2].nv || {}).forEach(function (a) { nvM[ktK_(a)] = k[2].nv[a]; });
  var gia = k[2].gia || {}, giaB = function (ch, e) { return e ? Number(gia[ktK_(ch) + '||' + ktK_(e.tenMisa)] || (e.tenApp && gia[ktK_(ch) + '||' + ktK_(e.tenApp)])) || 0 : 0; };
  var thu = {}, v = ktCsv_(k[0].csv), h = v.shift() || [], o = {}, ds = [], da = ktMisaCo_(ngay), i = function (t) { return h.indexOf(t); };
  v.forEach(function (r) {
    var inv = ktChu_(r[i('inv_id')]), tt = bo_dau_(r[i('Tinh trang')]).replace(/\s+/g, ''); if (tt === 'thuhoi') thu[inv] = 1; if (!inv || tt !== 'giao') return;
    var x = o[inv]; if (!x) { x = o[inv] = { inv: inv, ch: ktChu_(r[i('Cua hang')]), nv: ktChu_(r[i('Nguoi giao')]), tt: ktChu_(r[i('Thanh toan')]), dong: [] }; x.kh = ma[ktK_(x.ch)] || ''; x.ma_nv = nvM[ktK_(x.nv)] || ''; if (da[inv]) x.da = da[inv]; ds.push(x); }
    var e = sp[ktK_(r[i('San pham')])], sai = !e ? ['mã MISA'] : [['ma', 'mã MISA'], ['tenMisa', 'tên MISA'], ['dvt', 'đơn vị'], ['kho', 'kho'], ['tkDT', 'tài khoản doanh thu'], ['tkGV', 'tài khoản giá vốn'], ['tkKho', 'tài khoản kho']].filter(function (c) { return !e[c[0]]; }).map(function (c) { return c[1]; });
    x.dong.push({ id: ktChu_(r[i('row_id')]), sp: ktChu_(r[i('San pham')]), sl: ktSo_(r[i('So luong')]), dg: ktSo_(r[i('Don gia')]), tien: ktSo_(r[i('Thanh tien')]), gb: giaB(x.ch, e) * (e ? Number(e.heso) || 1 : 1), e: e ? { ma: e.ma, ten: e.tenMisa, dvt: e.dvt, kho: e.kho, dt: e.tkDT, gv: e.tkGV, tk: e.tkKho, hs: Number(e.heso) || 1 } : null, thieu: sai });
  });
  ds.forEach(function (x) { if (thu[x.inv]) x.thu = 1; });
  return { ok: true, ngay: ngay, nay: homNay_(), ds: ds, so_tiep: ktSoTiep_(ngay) };
}
function ktK_(s) { return bo_dau_(s).replace(/\s+/g, ' '); }
function ktSo_(v) { return Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')) || 0; }
function ktDau_(ngay) { return ngay.slice(8) + ngay.slice(5, 7) + ngay.slice(2, 4); }
/** Số chứng từ kế tiếp của ngày: sau số lớn nhất từng cấp (kể cả file đã bỏ, vì có thể đã lỡ nhập). */
function ktSoTiep_(ngay) { var n = 0; docBangSheet_('NT5', KT.MISA).forEach(function (r) { if (ngayISO_(r.ngay) === ngay) n = Math.max(n, Number(String(r.so_ct).split('-').pop()) || 0); }); return n + 1; }
function ktSoatLuu_(nv, p) {
  var dong = (p.dong || []).slice(0, 200).map(function (d) { var sl = Number(d.sl), dg = Number(d.dg); if (!d.id || !(sl > 0) || !(dg > 0)) throw slLoi_('Số lượng và đơn giá phải lớn hơn 0.'); return { row_id: String(d.id), sl: sl, dongia: dg, thanhtien: Math.round(sl * dg) }; });
  var kh = (p.kh || []).slice(0, 100).map(function (x) { var m = ktChu_(x.ma, 20).toUpperCase(); if (!/^[A-Z]{2}\d{3,8}$/.test(m)) throw slLoi_('Mã khách hàng dạng KH00001.'); return { store: ktChu_(x.ch), ma: m }; });
  if (!dong.length && !kh.length) throw slLoi_('Chưa sửa gì.');
  return dlKhoa_(function () {
    var thieu = [];
    if (dong.length) thieu = thieu.concat(ktGoi_([{ web: 'KT', post: { action: 'suaHoaDon', edits: dong, nguoiSua: vcTen_(nv), may: 'NemThanh One' } }])[0].miss || []);
    if (kh.length) thieu = thieu.concat(ktGoi_([{ web: 'KT', post: { action: 'suaMaKH', edits: kh } }])[0].miss || []);
    nhatKy_(nv.id, 'kt_soat_sua', '', '', null, { dong: dong, kh: kh });
    if (thieu.length) throw slLoi_('Có chỗ chưa ghi được: ' + thieu.slice(0, 5).join(', ') + '. Tải lại rồi kiểm tra.');
    return { ok: true };
  });
}
/** Giữ chỗ số chứng từ cho các phiếu sắp vào file. Phiếu đã có trong file khác thì từ chối. */
function ktMisaGhi_(nv, p) {
  var ngay = ngayISO_(p.ngay), ds = (p.ds || []).slice(0, 500), bd = Math.floor(Number(p.so)) || 0; if (!ngay || !ds.length) throw slLoi_('Chưa chọn phiếu.'); if (bd < 1 || bd > 9000) throw slLoi_('Số chứng từ bắt đầu chưa đúng.');
  return dlKhoa_(function () {
    var da = ktMisaCo_(ngay), trung = ds.filter(function (x) { return da[x.inv]; }); if (trung.length) throw slLoi_(trung.length + ' phiếu đã có trong file tải trước (' + trung.slice(0, 3).map(function (x) { return ktChu_(x.ch, 40); }).join(', ') + '). Tải lại màn hình.');
    if (bd < ktSoTiep_(ngay)) throw slLoi_('Số chứng từ này đã cấp. Bắt đầu từ ' + ktSoTiep_(ngay) + '.');
    var luc = bayGio_(), lan = 'F' + luc.replace(/\D/g, ''), so = {}; ds.forEach(function (x, i) { var n = bd + i; so[x.inv] = 'BH' + ktDau_(ngay) + '-' + (n < 10 ? '0' + n : n); });
    ktThem_(KT.MISA, KT.COT_MISA, ds.map(function (x) { return { ngay: ngay, inv: x.inv, so_ct: so[x.inv], cua_hang: ktChu_(x.ch), tien: Number(x.tien) || 0, nguoi: vcTen_(nv), luc: luc, trang_thai: 'da_tai', lan: lan }; }));
    return { ok: true, so: so, lan: lan, luc: luc };
  });
}
/** Bỏ đánh dấu cả 1 file (tải nhầm, chưa nhập MISA) để tải lại. */
function ktMisaBo_(nv, p) {
  var ngay = ngayISO_(p.ngay), lan = String(p.lan || '');
  return dlKhoa_(function () {
    var da = ktMisaCo_(ngay), ds = docBangSheet_('NT5', KT.MISA).filter(function (r) { return lan && r.lan === lan && r.trang_thai === 'da_tai' && da[r.inv] && da[r.inv].lan === lan; }); if (!ds.length) throw slLoi_('Không thấy file này.');
    ktThem_(KT.MISA, KT.COT_MISA, ds.map(function (r) { return Object.assign({}, r, { ngay: ngay, nguoi: vcTen_(nv), luc: bayGio_(), trang_thai: 'huy' }); })); return { ok: true, so: ds.length };
  });
}

/* ---------- CÔNG NỢ TỪNG KHÁCH ---------- */
function ktCnDot_() { var ds = docBangSheet_('NT5', KT.CN), c = ds.length ? ds[ds.length - 1].dot : ''; return c ? ds.filter(function (r) { return r.dot === c; }) : []; }
function ktCn_() {
  var ds = ktCnDot_(); if (!ds.length) return { ok: true, nay: homNay_(), ds: [] };
  var den = ngayISO_(ds[0].den_ngay), kh = {}, chMa = {}, them = {};
  docBang_('NT1', 'cua_hang').forEach(function (r) { var m = ktChu_(r.ma_khach_hang), c = ktChu_(r.sieu_thi); if (!m || !c) return; chMa[ktK_(c)] = m; var k = kh[m] = kh[m] || { ch: [], sale: {} }; k.ch.push(c); if (r.nv_quan_ly) k.sale[ktChu_(r.nv_quan_ly)] = 1; });
  // Đơn công nợ giao SAU ngày chốt: cộng tham khảo, tổng phiếu lấy số cuối ở dòng đầu phiếu
  var ph = {}; slHoaDon_().forEach(function (r) { var d = ngayISO_(r.ngay); if (!d || d <= den) return; var k = String(r.inv_id || r.row_id), x = ph[k] = ph[k] || { ch: r.cua_hang, tt: '', cuoi: null, tien: 0 }, tt = bo_dau_(r.tinh_trang).replace(/\s+/g, '');
    if (!x.tt && r.thanh_toan) x.tt = bo_dau_(r.thanh_toan); if (r.thanh_tien_2 !== '' && r.thanh_tien_2 != null) x.cuoi = (x.cuoi || 0) + soTien_(r.thanh_tien_2); if (tt === 'giao' || tt === 'thuhoi') x.tien += tienHD_(r); });
  Object.keys(ph).forEach(function (k) { var x = ph[k], m = chMa[ktK_(x.ch)]; if (x.tt.indexOf('da thanh') === 0 || !m) return; them[m] = (them[m] || 0) + Math.round(x.cuoi !== null ? x.cuoi : x.tien); });
  return { ok: true, nay: homNay_(), den: den, luc: ds[0].nap_luc, boi: ds[0].nap_boi, ds: ds.map(function (r) { var k = kh[r.ma] || { ch: [], sale: {} };
    return { ma: r.ma, ten: r.ten, du: ktSo_(r.du), tu: r.tu_ngay, truoc: String(r.truoc) === '1', tra: r.tra_cuoi, them: them[r.ma] || 0, ch: k.ch.length > 12 ? k.ch.slice(0, 12).concat('và ' + (k.ch.length - 12) + ' cửa hàng khác') : k.ch, sale: Object.keys(k.sale).slice(0, 4).join(', ') }; }) };
}
function ktCnNap_(nv, p) {
  var den = ngayISO_(p.den), ds = (p.ds || []).slice(0, 5000), tong = Number(p.tong), iso = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? s : ''; };
  if (!den || den > homNay_()) throw slLoi_('Ngày chốt của file chưa đúng.'); if (ds.length < 5) throw slLoi_('File có quá ít khách. Kiểm tra lại file.');
  if (ds.some(function (r) { return !/^\S.{0,39}$/.test(String(r.ma)) || !isFinite(Number(r.du)); })) throw slLoi_('File có mã khách hoặc số dư lạ. Chưa lưu gì.');
  if (ds.reduce(function (s, r) { return s + Math.round(Number(r.du)); }, 0) !== Math.round(tong)) throw slLoi_('Tổng số dư không khớp. Chọn lại file.');
  return dlKhoa_(function () {
    var cu = ktCnDot_(); if (cu.length && ngayISO_(cu[0].den_ngay) > den && !p.van_luu) return { ok: false, cu_hon: true, loi: 'Số đang dùng chốt đến ' + ktVN_(ngayISO_(cu[0].den_ngay)) + ', mới hơn file này.' };
    var luc = bayGio_(), dot = 'CN' + luc.replace(/\D/g, '');
    ktThem_(KT.CN, KT.COT_CN, ds.map(function (r) { return { dot: dot, den_ngay: den, nap_luc: luc.slice(0, 16), nap_boi: vcTen_(nv), ma: r.ma, ten: ktChu_(r.ten), du: Math.round(Number(r.du)), tu_ngay: iso(r.tu), truoc: r.truoc ? '1' : '', tra_cuoi: iso(r.tra) }; }));
    nhatKy_(nv.id, 'kt_nap_cong_no', KT.CN, dot, null, { den: den, khach: ds.length }); return ktCn_();
  });
}

/* ---------- MỞ QUỸ CHO AI ---------- */
function ktMoQuy_(nv, p) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Giám đốc chọn được.' };
  var m = String(p.mo || ''); if (['', 'kt', 'het'].indexOf(m) < 0) throw slLoi_('Lựa chọn chưa đúng.');
  PropertiesService.getScriptProperties().setProperty('ONE_NOP_MO', m); _ntMo = null; nhatKy_(nv.id, 'mo_quy', '', '', null, m || 'chi_giam_doc'); return { ok: true, mo: m };
}

/* ---------- VIỆC HÔM NAY ---------- */
function ktNay_(nv) {
  var nay = homNay_(), cho = function (b, tt) { return docBangSheet_('NT5', b).filter(function (r) { return r.trang_thai === tt; }); }, tong = function (ds) { return ds.reduce(function (s, r) { return s + so_(r.so_tien); }, 0); };
  var thu = cho('thu_tien_ch_one', 'Chờ kế toán xác nhận'), chi = cho('de_xuat_chi_one', 'Chờ duyệt'), tra = cho('de_xuat_chi_one', 'Duyệt');
  var anh = null; if (gtrNhom_(nv).indexOf('anh') >= 0) try { anh = gtrLoc_(nv, gtrDong_(['anh'])).filter(function (x) { return x.tt !== 'xong'; }).length; } catch (e) { anh = null; }
  // Bán hàng → MISA: chỉ nhắc từ ngày đầu tiên dùng trên One; 7 ngày gần nhất
  var m = docBangSheet_('NT5', KT.MISA), dau = '', co = {}; m.forEach(function (r) { var d = ngayISO_(r.ngay); if (!dau || d < dau) dau = d; if (r.trang_thai === 'huy') delete co[r.inv]; else co[r.inv] = 1; });
  var misa = [], tu = ngayCong_(nay, -7); if (dau) { var o = {}; slHoaDon_().forEach(function (r) { var d = ngayISO_(r.ngay), k = String(r.inv_id || '').trim(); if (!k || d < dau || d < tu || d > nay || bo_dau_(r.tinh_trang).replace(/\s+/g, '') !== 'giao') return; (o[d] = o[d] || {})[k] = co[k] ? 1 : 0; });
    misa = Object.keys(o).sort().reverse().map(function (d) { var k = Object.keys(o[d]); return { ngay: d, con: k.filter(function (i) { return !o[d][i]; }).length, tong: k.length }; }).filter(function (x) { return x.con; }); }
  var cn = ktCnDot_(), du = 0; cn.forEach(function (r) { var v = ktSo_(r.du); if (v > 0) du += v; });
  return { ok: true, nay: nay, co_ma: !!ktMa_(), thu: { n: thu.length, tien: tong(thu) }, chi: { n: chi.length, tien: tong(chi) }, tra: { n: tra.length, tien: tong(tra) }, anh: anh, misa: misa, misa_dung: !!dau, cn: cn.length ? { du: du, den: ngayISO_(cn[0].den_ngay) } : null };
}
