/**
 * CỬA HÀNG MỚI (V-261225-29; anh 26/12/2026, V-261226-26: trưởng phòng sale duyệt, kế toán tạo mã, báo quản lý vận hành).
 * Sale, giao hàng, quản lý nhập + ghim điểm → chống trùng → CHỜ DUYỆT → trưởng phòng sale (hoặc Giám đốc) duyệt → app điền vào DÒNG TRỐNG KẾ TIẾP của DanhMucSieuThi
 * → báo kế toán tạo mã MISA + quản lý vận hành + người nhập. Người duyệt tự nhập thì vào thẳng. Trả lại kèm lý do thì người nhập sửa rồi gửi lại.
 *  - Trùng tên (bỏ dấu, cách, viết hoa): chặn. Trùng SĐT / địa chỉ / vị trí / gần giống tên: phải xác nhận là cửa hàng khác + lý do.
 *  - Dòng trống trên Sheet đã có sẵn giá chuẩn: chỉ ghi ô khác giá chuẩn. Không ghi cột "Ban do" (công thức mảng), không chèn, không xóa dòng.
 *  - Khu vực lấy từ tab KhuVuc: 1 khu = 1 sale + 1 người giao. Khu chưa có người giao thì app cũ từ chối đơn nên không cho chọn.
 *  - Kế toán tạo khách trên MISA rồi nhập mã: ghi ô "Mã khách hàng" của đúng cửa hàng. Không tự ghi gì vào MISA.
 *  - Không sửa CH_TiemNang: đọc để điền sẵn tên, SĐT, tọa độ.
 */
var CD = { TAB: 'ch_danh_muc_one', COT: ['ma', 'luc', 'nv_id', 'nguoi', 'ten', 'chuoi', 'quan', 'dia_chi', 'sdt', 'thanh_toan', 'vat', 'kv', 'toa_do', 'gia', 'ghi_chu', 'trang_thai', 'xl_nguoi', 'xl_luc', 'ly_do', 'dong', 'msk', 'nhat_ky', 'chu', 'ly_sdt', 'cty', 'mst', 'email', 'khac', 'ma_misa', 'misa_nguoi', 'misa_luc'],
  GAN: 60, CHO: 'Chờ duyệt', GHI: 'Đang ghi', XONG: 'Đã vào danh mục', TRA: 'Trả lại', HUY: 'Đã hủy',
  THU: ['Công nợ', 'TT luôn', 'Gối đơn'], VAT: ['Không VAT', 'Xuất Vat', 'Xuất Vat trong ngày', 'Xuất Vat trước khi giao', 'Xuất hóa đơn tháng'] };
function cdDuyet_(nv) { return nv.vai === 'chu' || ldTP_(nv); }
function cdNV_(f) { return docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && f(x); }); }
/** Người nhận phiếu chờ duyệt: trưởng phòng sale; chưa có ai thì Giám đốc. */
function cdNguoiDuyet_() { var t = cdNV_(ldTP_); return t.length ? t : cdNV_(function (x) { return x.vai === 'chu'; }); }
function cdBan_(r) { return tbBam_([r.trang_thai, r.nhat_ky].join('|')); } // phiếu đổi sau khi mở ra thì không cho duyệt nhầm bản cũ
function cdTen_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function cdKhoa_(s) { return bo_dau_(cdTen_(s)); }
function cdDs_() { return docBangSheet_('NT2', CD.TAB); }
function cdDuoc_(nv) { return coSale_(nv) || (nv.vai === 'ql' && coQuyenPB_(nv, 'dieu-hanh')); }
/** Bảng phiếu, tự thêm cột mới ở cuối. */
function cdTab_() {
  var sh = tabMoi_('NT2', CD.TAB), n = sh.getLastRow() ? sh.getLastColumn() : 0;
  if (n < CD.COT.length) { var them = CD.COT.length - sh.getMaxColumns(); if (them > 0) sh.insertColumnsAfter(sh.getMaxColumns(), them); sh.getRange(1, 1, 1, CD.COT.length).setValues([CD.COT]); if (!n) sh.setFrozenRows(1); }
  return sh;
}

/* ---------- CHỐNG TRÙNG ---------- */
/** Tên gọn để so: bỏ dấu, cách, ký hiệu; "Winmart+", "WM +" như nhau. */
function cdGon_(s) { return cdKhoa_(s).replace(/(winmart|wm) ?\+/g, 'wm').replace(/[^a-z0-9]/g, ''); }
function cdSdt_(s) { var x = String(s == null ? '' : s).replace(/\D/g, '').replace(/^(84|0)/, ''); return x.length > 7 ? x : ''; }
function cdDiem_(s) { var m = String(s || '').match(/^\s*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/); return m ? [Number(m[1]), Number(m[2])] : null; }
function cdMet_(a, b) { var r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.round(Math.sqrt(x * x + y * y) * 6371000); }
function cdTu_(s) { return cdKhoa_(s).replace(/(winmart|wm) ?\+/g, 'wm ').split(/[^a-z0-9]+/).filter(String); }
/** Hai tên gần giống: tên này nằm trọn trong tên kia, hoặc ≥ 3/4 số chữ giống nhau và số nhà / số hiệu không khác nhau. */
function cdGiongTen_(a, b) {
  var x = cdGon_(a), y = cdGon_(b); if (Math.min(x.length, y.length) > 5 && (x.indexOf(y) >= 0 || y.indexOf(x) >= 0)) return true;
  var m = cdTu_(a), n = cdTu_(b), so = function (d) { return d.filter(function (t) { return /\d/.test(t); }).sort().join(' '); }, chung = m.filter(function (t) { return n.indexOf(t) >= 0; }).length;
  return so(m) === so(n) && chung >= 2 && chung * 4 >= 3 * (m.length + n.length - chung);
}
/** Cửa hàng trong danh mục (kể cả đã nghỉ bán) + phiếu của One có thể là cùng một chỗ với d. Trùng tên đứng đầu, chan = 1. */
function cdTrung_(d, all) {
  var g = cdGon_(d.ten), s = cdSdt_(d.sdt), dc = cdGon_(d.dia_chi), o = cdDiem_(d.toa_do), co = {}, kq = [];
  var ds = docBang_('NT1', 'cua_hang').map(function (r) { return { ten: cdTen_(r.sieu_thi), dc: cdTen_(r.dia_chi), sdt: r.sdt, td: r.toa_do, tt: cdTen_(r.tinh_trang) }; }); ds.forEach(function (r) { co[cdKhoa_(r.ten)] = 1; });
  all.forEach(function (r) { if (r.ma !== d.ma && r.trang_thai !== CD.HUY && !co[cdKhoa_(r.ten)]) ds.push({ ten: cdTen_(r.ten), dc: cdTen_(r.dia_chi), sdt: r.sdt, td: r.toa_do, tt: r.trang_thai === CD.XONG ? 'Đang bán' : cdTen_(r.nguoi) + ' đã nhập, chờ duyệt' }); });
  ds.forEach(function (r) {
    if (!r.ten) return; var ly = [], chan = cdGon_(r.ten) === g, p = o && cdDiem_(r.td), m = p ? cdMet_(o, p) : 1e9, e = cdGon_(r.dc);
    if (chan) ly.push('trùng tên'); if (s && cdSdt_(r.sdt) === s) ly.push('trùng số điện thoại'); if (dc.length > 7 && e.length > 7 && (e === dc || (Math.min(e.length, dc.length) > 11 && /^\d/.test(e) && /^\d/.test(dc) && (e.indexOf(dc) === 0 || dc.indexOf(e) === 0)))) ly.push('trùng địa chỉ'); if (m <= CD.GAN) ly.push('cách ' + m + ' m'); if (!chan && cdGiongTen_(d.ten, r.ten)) ly.push('tên gần giống');
    if (ly.length) kq.push({ ten: r.ten, dc: r.dc, tt: r.tt, ly: ly.join(', '), chan: chan ? 1 : 0, n: ly.length, m: m });
  });
  return kq.sort(function (a, b) { return b.chan - a.chan || b.n - a.n || a.m - b.m; }).slice(0, 6).map(function (x) { return { ten: x.ten, dc: x.dc, tt: x.tt, ly: x.ly, chan: x.chan }; });
}

/* ---------- ĐỌC SHEET ---------- */
function cdSheet_() {
  var sh = soCu_('VDS').getSheetByName('DanhMucSieuThi'); if (!sh) throw slLoi_('Không thấy tab DanhMucSieuThi.');
  var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], ten = chuanTieuDe_(h), cot = {}; ten.forEach(function (t, i) { if (t && !cot[t]) cot[t] = i + 1; });
  ['sieu_thi', 'tinh_trang', 'quan', 'chuoi', 'thang_mo', 'sdt', 'dia_chi', 'nv_quan_ly', 'nv_giao_hang', 'thanh_toan', 'xuat_vat', 'nem_chua', 'toa_do', 'ma_khu_vuc'].forEach(function (c) { if (!cot[c]) throw slLoi_('Danh mục đổi cột, không thấy "' + c + '". Chưa ghi gì.'); });
  var ds = sh.getRange(1, cot.sieu_thi, sh.getMaxRows(), 1).getValues().map(function (r) { return cdTen_(r[0]); }), cuoi = ds.length; while (cuoi > 1 && !ds[cuoi - 1]) cuoi--;
  var sp = []; for (var c = cot.nem_chua; c < cot.toa_do; c++) if (cdTen_(h[c - 1])) sp.push({ sp: cdTen_(h[c - 1]), c: c });
  return { sh: sh, rong: h.length, ten: ten, cot: cot, ds: ds, cuoi: cuoi, sp: sp };
}
/** Khu vực, quận, chuỗi, giá chuẩn. Nhớ 30 phút. */
function cdChon_(moi) {
  var k = 'cd_chon|' + ONE.PHIEN_BAN, dem = !moi && demLay_(k); if (dem) return dem;
  var S = cdSheet_(), dem1 = function (o, x) { if (x) o[x] = (o[x] || 0) + 1; }, xep = function (o) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }); };
  if (S.cuoi >= S.ds.length) throw slLoi_('Danh mục hết dòng trống. Thêm dòng ở cuối Sheet trước.');
  var kv = soCu_('VDS').getSheetByName('KhuVuc').getDataRange().getValues(), kh = chuanTieuDe_(kv[0]), ks = [], o = function (r, t) { return cdTen_(r[kh.indexOf(t)]); };
  if (['ma_kv', 'ten_khu_vuc', 'nv_giao_hang', 'nv_sale'].some(function (t) { return kh.indexOf(t) < 0; })) throw slLoi_('Tab KhuVuc đổi cột.');
  kv.slice(1).forEach(function (r) { if (o(r, 'ma_kv') && o(r, 'nv_giao_hang') && o(r, 'nv_sale')) ks.push({ ma: o(r, 'ma_kv'), ten: o(r, 'ten_khu_vuc'), sale: o(r, 'nv_sale'), giao: o(r, 'nv_giao_hang') }); });
  var q = {}, qk = {}, ch = {}, chT = {}, mk = {};
  docBang_('NT1', 'cua_hang').forEach(function (r) { var a = cdTen_(r.quan), c = cdTen_(r.chuoi), m = cdTen_(r.ma_khu_vuc); if (a) { dem1(q, a); qk[a] = qk[a] || {}; if (ks.some(function (x) { return x.ma === m; })) dem1(qk[a], m); } if (c) { var b = cdKhoa_(c); dem1(ch, b); chT[b] = chT[b] || {}; dem1(chT[b], c); if (/^KH\d+$/.test(r.ma_khach_hang)) { mk[b] = mk[b] || {}; dem1(mk[b], r.ma_khach_hang); } } });
  // chuỗi dùng chung 1 mã khách MISA (Winmart+, T Mart, Sói Biển...): từ 3 cửa hàng, ≥ 80% cùng mã
  var maC = {}; Object.keys(mk).forEach(function (b) { var m = xep(mk[b])[0], tong = Object.keys(mk[b]).reduce(function (a, k) { return a + mk[b][k]; }, 0); if (!/^(st|sieu thi) le$/.test(b) && mk[b][m] >= 3 && mk[b][m] >= tong * 0.8) maC[b] = m; });
  // giá chuẩn = giá điền sẵn ở dòng trống kế tiếp; mã còn trống thì lấy giá hay gặp của 60 cửa hàng thêm gần nhất (không tính Winmart)
  var mau = S.sh.getRange(S.cuoi + 1, 1, 1, S.rong).getValues()[0], tu = Math.max(2, S.cuoi - 59), gan = S.sh.getRange(tu, 1, S.cuoi - tu + 1, S.rong).getValues().filter(function (r) { return cdTen_(r[S.cot.sieu_thi - 1]) && cdKhoa_(r[S.cot.chuoi - 1]).indexOf('winmart') < 0; });
  var sp = S.sp.map(function (x) { var s = soTien_(mau[x.c - 1]); if (s) return { sp: x.sp, gia: s, san: 1 }; var d = {}, n = 0; gan.forEach(function (r) { var g = soTien_(r[x.c - 1]); if (g) { n++; dem1(d, g); } }); var g = Number(xep(d)[0]) || 0; return { sp: x.sp, gia: n * 2 >= gan.length ? g : 0, goi_y: g }; });
  var kq = { kv: ks, quan: xep(q).map(function (a) { return { ten: a, kv: xep(qk[a])[0] || '' }; }), chuoi: xep(ch).slice(0, 80).map(function (b) { return xep(chT[b])[0]; }), sp: sp, thu: CD.THU, vat: CD.VAT, ma_chuoi: maC };
  demGhi_(k, kq, 1800); return kq;
}
/** p.misa: kế toán xem danh sách chờ mã MISA. */
function cdXem_(nv, p) {
  try {
    if (p && p.misa) return cdMisaXem_(nv);
    if (!cdDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' };
    var duyet = cdDuyet_(nv), het = duyet || nv.vai === 'ql', all = cdDs_(), co = {}, chon = Object.assign({}, cdChon_()); chon.chuoi_ma = Object.keys(chon.ma_chuoi); delete chon.ma_chuoi; dsCuaHang_().forEach(function (t) { co[cdKhoa_(t)] = 1; });
    all.forEach(function (r) { if (r.trang_thai !== CD.HUY) co[cdKhoa_(r.ten)] = 1; });
    var ds = all.filter(function (r) { return het || r.nv_id === nv.id; }).reverse().filter(function (r, i) { return i < 40 || cdDo_(r); }).map(function (r) {
      var gia = {}; try { gia = JSON.parse(r.gia || '{}'); } catch (e) {}
      return { ma: r.ma, ban: cdBan_(r), luc: r.luc, nguoi: r.nguoi, cua_toi: r.nv_id === nv.id, ten: String(r.ten), chuoi: String(r.chuoi), quan: r.quan, dia_chi: String(r.dia_chi), sdt: String(r.sdt), thanh_toan: r.thanh_toan, vat: r.vat, kv: r.kv, toa_do: String(r.toa_do), gia: gia, ghi_chu: String(r.ghi_chu), tt: r.trang_thai === CD.GHI ? 'Chưa ghi xong' : r.trang_thai, ly_do: String(r.ly_do || ''), chu: String(r.chu || ''), ly_sdt: String(r.ly_sdt || ''), cty: String(r.cty || ''), mst: String(r.mst || ''), email: String(r.email || ''), khac: String(r.khac || ''), co_ma: !!r.ma_misa };
    });
    var tn = docBang_('NT2', 'ch_tiem_nang').filter(function (r) { return cdTen_(r.ten_ch) && cdKhoa_(r.hop_le) !== 'x' && cdKhoa_(r.trang_thai).indexOf('da nhap') !== 0 && !co[cdKhoa_(r.ten_ch)]; }).reverse().slice(0, 100)
      .map(function (r) { return { ten: cdTen_(r.ten_ch), sdt: cdTen_(r.chu_sdt), toa_do: cdTen_(r.toa_do), kq: cdTen_(r.ket_qua_chao), nguoi: cdTen_(r.nguoi_ghim) }; });
    return { ok: true, duyet: duyet, ai_duyet: cdNguoiDuyet_().map(function (x) { return cdTen_(x.ten).split(' ').pop(); }).join(', '), ds: ds, tiem_nang: tn, chon: chon };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}
function cdDo_(r) { return [CD.CHO, CD.GHI, CD.TRA].indexOf(r.trang_thai) >= 0; } // chưa vào danh mục

/* ---------- GỬI / XỬ LÝ ---------- */
function cdKiem_(p, chon) {
  var d = { ten: cdTen_(p.ten), chuoi: cdTen_(p.chuoi) || 'ST lẻ', quan: cdTen_(p.quan), dia_chi: cdTen_(p.dia_chi), sdt: String(p.sdt || '').replace(/[\s.\-]/g, ''), thanh_toan: p.thanh_toan, vat: p.vat, kv: cdTen_(p.kv), toa_do: cdTen_(p.toa_do), ghi_chu: String(p.ghi_chu || '').trim().slice(0, 300), chu: cdTen_(p.chu).slice(0, 80), ly_sdt: cdTen_(p.ly_sdt).slice(0, 200), cty: cdTen_(p.cty).slice(0, 200), mst: String(p.mst || '').replace(/[\s.]/g, ''), email: cdTen_(p.email).slice(0, 120) };
  if (d.ten.length < 3 || d.ten.length > 80) throw slLoi_('Tên cửa hàng từ 3 tới 80 chữ.');
  if ([d.ten, d.chuoi, d.dia_chi, d.chu, d.ly_sdt, d.cty, d.email, d.ghi_chu].some(function (x) { return /^[=+\-@']/.test(x); })) throw slLoi_('Không bắt đầu ô chữ bằng dấu = + - @.');
  if (d.dia_chi.length < 5 || d.dia_chi.length > 200) throw slLoi_('Nhập địa chỉ cửa hàng.'); if (d.chuoi.length > 40) throw slLoi_('Tên chuỗi dài quá.');
  if (!chon.quan.some(function (x) { return x.ten === d.quan; })) throw slLoi_('Chọn quận.');
  if (d.sdt && !/^0\d{8,10}$/.test(d.sdt)) throw slLoi_('SĐT gồm 9 tới 11 số, bắt đầu bằng 0.'); if (!d.sdt && d.ly_sdt.length < 5) throw slLoi_('Nhập SĐT, hoặc ghi lý do không có (từ 5 chữ).'); if (d.sdt) d.ly_sdt = '';
  if (CD.THU.indexOf(d.thanh_toan) < 0) throw slLoi_('Chọn cách thanh toán.'); if (CD.VAT.indexOf(d.vat) < 0) throw slLoi_('Chọn xuất VAT.');
  if (!chon.kv.some(function (x) { return x.ma === d.kv; })) throw slLoi_('Chọn khu vực giao.');
  var o = cdDiem_(d.toa_do); if (!o || o[0] < 8 || o[0] > 24 || o[1] < 102 || o[1] > 110) throw slLoi_('Ghim điểm cửa hàng trước.'); d.toa_do = o[0].toFixed(6) + ',' + o[1].toFixed(6);
  var c = cdKhoa_(d.chuoi);
  if (d.vat === 'Không VAT') d.cty = d.mst = d.email = ''; else if (!chon.ma_chuoi[c] || d.cty || d.mst) { if (d.cty.length < 5) throw slLoi_('Có xuất VAT thì nhập tên công ty.'); if (!/^(\d{10}|\d{12}|\d{10}-?\d{3})$/.test(d.mst)) throw slLoi_('Mã số thuế gồm 10, 12 hoặc 13 số.'); }
  if (d.email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(d.email)) throw slLoi_('Email chưa đúng.'); chon.chuoi.forEach(function (x) { if (cdKhoa_(x) === c) d.chuoi = x; });
  var gia = {}, n = 0; Object.keys(p.gia || {}).forEach(function (s) { var v = p.gia[s]; if (v === '' || v == null) return; if (!chon.sp.some(function (x) { return x.sp === s; })) throw slLoi_('Danh mục không có cột "' + s + '".'); v = Number(v); if (!(v >= 1000 && v <= 5000000) || v % 1) throw slLoi_('Giá "' + s + '" phải từ 1.000 tới 5.000.000 đ.'); gia[s] = v; n++; });
  if (!n) throw slLoi_('Nhập giá ít nhất 1 mã.'); d.gia = JSON.stringify(gia); return d;
}
function cdLuu_(ma, moi, nk) {
  var sh = cdTab_(), v = sh.getRange(1, 1, sh.getLastRow(), CD.COT.length).getValues();
  for (var i = v.length - 1; i > 0; i--) if (String(v[i][0]) === ma) { var r = v[i].slice(); Object.keys(moi).forEach(function (c) { r[CD.COT.indexOf(c)] = moi[c]; }); if (nk) { var c = CD.COT.indexOf('nhat_ky'); r[c] = (r[c] ? r[c] + '\n' : '') + bayGio_().replace('T', ' ').slice(0, 16) + ' ' + nk; } sh.getRange(i + 1, 1, 1, r.length).setNumberFormat('@').setValues([r.map(function (x) { return String(x == null ? '' : x); })]); SpreadsheetApp.flush(); return; }
  throw slLoi_('Không thấy phiếu này.');
}
function cdBao_(nguoi, td, nd, lien) { if (nguoi.length) try { tbThem_('NemThanh One', td, nd, 'nv', nguoi.map(function (x) { return x.id; }), nguoi.map(vcTen_).join(', '), lien || 'ch_dm'); return true; } catch (e) {} return false; }
/** Gửi phiếu (người nhập) hoặc duyệt (người duyệt gửi lại phiếu, kèm phần đã sửa): kiểm → chống trùng → chờ duyệt / ghi vào danh mục. p.ma = phiếu đã có, p.ban = bản đang xem. p.khac = tên các cửa hàng đã xác nhận là chỗ khác, kèm p.ly_khac. */
function cdGui_(nv, p) {
  if (!cdDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' }; var lock = LockService.getUserLock(), giu = false;
  try {
    var chon = cdChon_(), d = cdKiem_(p, chon), msk = String(p.msk || ''); if (!msk) throw slLoi_('Mở lại màn này rồi gửi.');
    giu = lock.tryLock(25000); if (!giu) throw slLoi_('Có người đang thêm cửa hàng, đợi vài giây rồi bấm lại.');
    var all = cdDs_(), cu = all.filter(function (r) { return p.ma ? r.ma === p.ma : r.msk === msk; })[0] || null, ten = vcTen_(nv);
    if (p.ma && (!cu || (cu.nv_id !== nv.id && !cdDuyet_(nv)))) throw slLoi_('Không sửa được phiếu này.'); if (cu && cu.trang_thai === CD.XONG) return { ok: true, ma: cu.ma, ten: cu.ten, lap_lai: true }; if (cu && !cdDo_(cu)) throw slLoi_('Phiếu này đã hủy.');
    var duyet = cdDuyet_(nv); if (cu && !duyet && cu.trang_thai === CD.GHI) throw slLoi_('Phiếu này đã được duyệt, đang ghi vào danh mục.'); if (p.ma && p.ban !== cdBan_(cu)) throw slLoi_('Phiếu này vừa đổi. Tải lại danh sách rồi xem lại.');
    if (cu && cu.trang_thai === CD.GHI && cdKhoa_(cu.ten) !== cdKhoa_(d.ten)) throw slLoi_('Phiếu này đang ghi dở với tên "' + cu.ten + '", giữ nguyên tên rồi lưu lại.');
    // đứt giữa chừng khi đang ghi: dòng của chính phiếu này không tính là trùng
    var cuaMinh = cu && cu.trang_thai === CD.GHI, trung = cdTrung_(Object.assign({ ma: cu ? cu.ma : '' }, d), all).filter(function (x) { return !(cuaMinh && cdKhoa_(x.ten) === cdKhoa_(d.ten)); }), khac = (p.khac || []).map(cdKhoa_), lyK = cdTen_(p.ly_khac).slice(0, 200), daGiai = !!(cu && cu.khac) && trung.every(function (x) { return String(cu.khac).indexOf(x.ten + ' (') >= 0; }); // người nhập đã ghi vì sao là chỗ khác
    if (trung.some(function (x) { return x.chan; })) return { ok: false, trung: trung, chan: true, loi: 'Danh mục đã có "' + trung[0].ten + '".' };
    if (!daGiai && trung.some(function (x) { return khac.indexOf(cdKhoa_(x.ten)) < 0; })) return { ok: false, trung: trung, loi: 'Có thể cửa hàng này đã có trong danh mục.' }; if (!daGiai && trung.length && lyK.length < 5) return { ok: false, trung: trung, loi: 'Ghi vì sao là cửa hàng khác (từ 5 chữ).' };
    var ma = cu ? cu.ma : 'CD' + bayGio_().replace(/\D/g, '').slice(2) + Math.floor(Math.random() * 90 + 10); d.khac = daGiai && trung.length ? String(cu.khac) : trung.length ? 'Khác ' + trung.map(function (x) { return x.ten + ' (' + x.ly + ')'; }).join('; ') + '. Lý do: ' + lyK : '';
    if (cu) cdLuu_(ma, Object.assign({}, d, { trang_thai: cu.trang_thai === CD.GHI ? CD.GHI : CD.CHO, ly_do: '' }), ten + (duyet && cu.nv_id !== nv.id ? ' duyệt' : ' sửa'));
    else { var sh = cdTab_(), r = Object.assign({ ma: ma, luc: bayGio_(), nv_id: nv.id, nguoi: ten, trang_thai: CD.CHO, msk: msk, nhat_ky: bayGio_().replace('T', ' ').slice(0, 16) + ' ' + ten + ' thêm' }, d); sh.getRange(sh.getLastRow() + 1, 1, 1, CD.COT.length).setNumberFormat('@').setValues([CD.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); })]); SpreadsheetApp.flush(); }
    var kv = chon.kv.filter(function (x) { return x.ma === d.kv; })[0] || {}, g = JSON.parse(d.gia), noi = [d.dia_chi, d.quan].join(', '), thu = 'Thanh toán: ' + (d.thanh_toan === 'TT luôn' ? 'Thu luôn' : d.thanh_toan) + '.';
    if (!duyet) {
      lock.releaseLock(); giu = false; var lech = chon.sp.filter(function (x) { return x.san ? x.gia !== (g[x.sp] || 0) : g[x.sp] && (x.gia || x.goi_y) && g[x.sp] !== (x.gia || x.goi_y); });
      if (!cu || cu.trang_thai === CD.TRA) cdBao_(cdNguoiDuyet_(), '🏪 Chờ duyệt cửa hàng: ' + d.ten, noi + '\n' + ten + (cu ? ' sửa và gửi lại. ' : ' nhập. ') + thu + ' Sale ' + (kv.sale || '') + ', giao ' + (kv.giao || '') + '.' + (lech.length ? '\nKhác giá hay dùng: ' + lech.slice(0, 5).map(function (x) { return x.sp + ' ' + (g[x.sp] || 'không bán'); }).join(', ') + '.' : '') + (d.khac ? '\n' + d.khac : ''));
      return { ok: true, ma: ma, ten: d.ten, cho: true };
    }
    var f = cdDs_().filter(function (r) { return r.ma === ma; })[0], hang = cdGhi_(f, ten); cdLuu_(ma, { trang_thai: CD.XONG, dong: hang, xl_nguoi: ten, xl_luc: bayGio_() }, 'ghi dòng ' + hang + (d.khac ? '. ' + d.khac : '')); var sau = cdChep_(hang);
    lock.releaseLock(); giu = false; var maC = chon.ma_chuoi[cdKhoa_(d.chuoi)], khacToi = function (x) { return x.id !== nv.id; };
    cdBao_(cdNV_(cdKT_).filter(khacToi), '🧾 Cần mã MISA: ' + d.ten, noi + '\n' + (maC ? 'Chuỗi ' + d.chuoi + ' đang dùng mã ' + maC + ', vào xác nhận.' : 'Tạo khách trên MISA rồi nhập mã vào app.'), 'ch_misa');
    cdBao_(cdNV_(function (x) { return x.vai === 'ql' && klVanHanh_(x); }).filter(khacToi), '🏪 Cửa hàng mới: ' + d.ten, noi + '\n' + f.nguoi + ' nhập, ' + ten + ' duyệt. Sale ' + (kv.sale || '') + ', giao ' + (kv.giao || '') + '. ' + thu);
    if (f.nv_id !== nv.id) cdBao_(cdNV_(function (x) { return x.id === f.nv_id && !(x.vai === 'ql' && klVanHanh_(x)); }), '✅ Đã duyệt cửa hàng: ' + d.ten, ten + ' duyệt. ' + (sau ? 'Lên đơn được rồi.' : 'Lên đơn được sau khoảng 10 phút.'));
    return { ok: true, ma: ma, ten: d.ten, dong: hang, cham: !sau };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; } finally { if (giu) lock.releaseLock(); }
}
/** viec: tra (người duyệt trả lại, p.ly_do) · huy (phiếu chưa ghi) · misa (kế toán nhập mã khách MISA) */
function cdXuLy_(nv, p) {
  if (p.viec === 'misa') return cdMisaGhi_(nv, p);
  if (!cdDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' }; if (p.viec !== 'huy' && p.viec !== 'tra') return { ok: false, loi: 'App vừa có bản mới. Đóng app rồi mở lại.' }; var lock = LockService.getUserLock(), giu = false;
  try {
    giu = lock.tryLock(25000); if (!giu) throw slLoi_('Có người đang ghi, đợi vài giây rồi bấm lại.');
    var d = cdDs_().filter(function (r) { return r.ma === p.ma; })[0], ten = vcTen_(nv); if (!d || (!cdDuyet_(nv) && d.nv_id !== nv.id)) throw slLoi_('Không thấy phiếu này.');
    if (d.trang_thai !== CD.CHO && d.trang_thai !== CD.TRA) throw slLoi_(d.trang_thai === CD.GHI ? 'Phiếu này đang ghi dở lên Sheet, bấm Ghi tiếp.' : 'Phiếu này đang ở trạng thái "' + d.trang_thai + '".');
    if (p.ban !== cdBan_(d)) throw slLoi_('Phiếu này vừa đổi. Tải lại danh sách rồi xem lại.');
    if (p.viec === 'tra') {
      var ly = cdTen_(p.ly_do).slice(0, 300); if (!cdDuyet_(nv)) throw slLoi_('Chỉ trưởng phòng sale trả lại được.'); if (d.trang_thai !== CD.CHO) throw slLoi_('Phiếu này đã trả lại rồi.'); if (ly.length < 5) throw slLoi_('Ghi lý do trả lại (từ 5 chữ).'); if (/^[=+\-@]/.test(ly)) throw slLoi_('Không bắt đầu lý do bằng dấu = + - @.');
      cdLuu_(d.ma, { trang_thai: CD.TRA, ly_do: ly, xl_nguoi: ten, xl_luc: bayGio_() }, ten + ' trả lại: ' + ly); lock.releaseLock(); giu = false;
      if (d.nv_id !== nv.id) cdBao_(cdNV_(function (x) { return x.id === d.nv_id; }), '↩️ Trả lại cửa hàng: ' + d.ten, ten + ': ' + ly + '\nSửa rồi gửi lại.'); return { ok: true };
    }
    cdLuu_(d.ma, { trang_thai: CD.HUY, xl_nguoi: ten, xl_luc: bayGio_() }, ten + ' hủy'); return { ok: true };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; } finally { if (giu) lock.releaseLock(); }
}

/* ---------- MÃ KHÁCH MISA (kế toán) ---------- */
function cdKT_(nv) { return dsPB_(nv).indexOf('ke-toan') >= 0; }
function cdMisaDuoc_(nv) { return nv.vai === 'chu' || cdKT_(nv); }
function cdMisaXem_(nv) {
  if (!cdMisaDuoc_(nv)) return { ok: false, loi: 'Chỉ kế toán xem được.' };
  var all = cdDs_().filter(function (r) { return r.trang_thai === CD.XONG; }), maC = cdChon_().ma_chuoi, ph = {}; all.forEach(function (r) { ph[cdKhoa_(r.ten)] = r; });
  var cho = docBang_('NT1', 'cua_hang').filter(function (r) { return cdTen_(r.sieu_thi) && !cdTen_(r.ma_khach_hang) && cdKhoa_(r.tinh_trang) === 'dang ban'; }).map(function (r) {
    var f = ph[cdKhoa_(r.sieu_thi)] || {}; return { ten: cdTen_(r.sieu_thi), dc: [r.dia_chi, r.quan].map(cdTen_).filter(String).join(', '), sdt: cdTen_(r.sdt), chuoi: cdTen_(r.chuoi), vat: cdTen_(r.xuat_vat), thu: cdTen_(r.thanh_toan), chu: cdTen_(f.chu), cty: cdTen_(f.cty), mst: cdTen_(f.mst), email: cdTen_(f.email), ai: cdTen_(f.nguoi), luc: String(f.luc || ''), goi: maC[cdKhoa_(r.chuoi)] || '' };
  }).sort(function (a, b) { return a.luc < b.luc ? 1 : a.luc > b.luc ? -1 : 0; });
  return { ok: true, cho: cho, xong: all.filter(function (r) { return r.ma_misa; }).sort(function (a, b) { return a.misa_luc < b.misa_luc ? 1 : -1; }).slice(0, 20).map(function (r) { return { ten: String(r.ten), ma: r.ma_misa, ai: r.misa_nguoi, luc: r.misa_luc }; }) };
}
/** p: ten, ma_misa, cu (mã đang có khi sửa), chac (đã xác nhận mã đang dùng cho cửa hàng khác). Chỉ ghi 1 ô "Mã khách hàng". */
function cdMisaGhi_(nv, p) {
  if (!cdMisaDuoc_(nv)) return { ok: false, loi: 'Chỉ kế toán nhập được mã MISA.' }; var lock = LockService.getUserLock(), giu = false;
  try {
    var ma = cdTen_(p.ma_misa).toUpperCase(), k = cdKhoa_(p.ten), cu = cdTen_(p.cu), ten = vcTen_(nv); if (!/^KH\d{5}$/.test(ma)) throw slLoi_('Mã khách gồm KH và 5 số, ví dụ KH00123.');
    giu = lock.tryLock(25000); if (!giu) throw slLoi_('Có người đang ghi, đợi vài giây rồi bấm lại.');
    var S = cdSheet_(), c = S.cot.ma_khach_hang; if (!c) throw slLoi_('Danh mục đổi cột, không thấy "Mã khách hàng".'); var hang = S.ds.map(function (t, i) { return i && cdKhoa_(t) === k ? i + 1 : 0; }).filter(Boolean);
    if (!k || !hang.length) throw slLoi_('Không thấy cửa hàng này trong danh mục.'); if (hang.length > 1) throw slLoi_('Danh mục có ' + hang.length + ' dòng cùng tên này (dòng ' + hang.join(', ') + '). Sửa trên Sheet trước.');
    var o = S.sh.getRange(hang[0], c), dang = cdTen_(o.getValue()); if (dang === ma) return { ok: true, lap_lai: true }; if (dang !== cu) throw slLoi_(dang ? 'Cửa hàng này đã có mã ' + dang + '. Tải lại danh sách.' : 'Mã vừa đổi trên Sheet. Tải lại danh sách.'); if (o.getFormula()) throw slLoi_('Ô mã khách có công thức. Kiểm tra Sheet.');
    var chs = docBang_('NT1', 'cua_hang'), f = chs.filter(function (r) { return cdKhoa_(r.sieu_thi) === k; })[0] || {}, chuoi = cdKhoa_(f.chuoi), dung = chs.filter(function (r) { return cdTen_(r.ma_khach_hang).toUpperCase() === ma && cdKhoa_(r.sieu_thi) !== k; });
    if (dung.length && cdChon_().ma_chuoi[chuoi] !== ma && !p.chac) return { ok: false, dung: dung.slice(0, 3).map(function (r) { return cdTen_(r.sieu_thi); }), so: dung.length, loi: 'Mã ' + ma + ' đang dùng cho ' + dung.length + ' cửa hàng khác.' };
    o.setValue(ma); SpreadsheetApp.flush(); if (cdTen_(o.getValue()) !== ma) throw slLoi_('Ghi chưa chắc đúng ở dòng ' + hang[0] + '. Mở Sheet kiểm tra.');
    try { o.setNote(ten + ' nhập mã ' + nhanNgay_(homNay_()) + ' trên NemThanh One' + (dang ? ', trước là ' + dang : '') + '.'); } catch (e) {} nhatKy_(nv.id, 'ma_misa', 'DanhMucSieuThi', cdTen_(p.ten), dang, ma);
    var ph = cdDs_().filter(function (r) { return r.trang_thai === CD.XONG && cdKhoa_(r.ten) === k; })[0]; if (ph) cdLuu_(ph.ma, { ma_misa: ma, misa_nguoi: ten, misa_luc: bayGio_() }, ten + ' nhập mã MISA ' + ma);
    try { PropertiesService.getScriptProperties().setProperty('ONE_DB_cua_hang', '0'); var t = tabMoi_('NT1', 'cua_hang'), v = t.getRange(1, 1, t.getLastRow(), t.getLastColumn()).getValues(), i1 = v[0].indexOf('sieu_thi'), i2 = v[0].indexOf('ma_khach_hang'); for (var i = 1; i < v.length; i++) if (cdKhoa_(v[i][i1]) === k) { t.getRange(i + 1, i2 + 1).setValue(ma); break; } demMoi_('NT1.cua_hang'); } catch (e) {} // bản chép của One: cập nhật ngay
    lock.releaseLock(); giu = false; if (ph && !dang && ph.nv_id !== nv.id) cdBao_(docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === ph.nv_id; }), '✅ ' + ph.ten + ' đã có mã MISA', ten + ' tạo mã ' + ma + '.');
    return { ok: true, ma: ma };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; } finally { if (giu) lock.releaseLock(); }
}

/* ---------- GHI DANH MỤC ---------- */
function cdGhi_(d, ten) {
  var S = cdSheet_(), k = cdGon_(d.ten), cu = S.ds.map(function (t, i) { return i && cdGon_(t) === k ? i + 1 : 0; }).filter(Boolean);
  if (cu.length && !(d.trang_thai === CD.GHI && cu.length === 1 && cu[0] === Number(d.dong))) throw slLoi_('Danh mục đã có "' + d.ten + '" ở dòng ' + cu[0] + '. Chưa ghi gì.');
  var hang = cu[0] || S.cuoi + 1; if (hang > S.ds.length) throw slLoi_('Danh mục hết dòng trống. Thêm dòng ở cuối Sheet trước.');
  var kv = cdChon_(true).kv.filter(function (x) { return x.ma === d.kv; })[0]; if (!kv) throw slLoi_('Khu vực ' + d.kv + ' không còn người giao hoặc sale. Sửa lại khu vực.');
  var nguoi = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === d.nv_id; })[0], mo = nguoi ? String(nguoi.ten).trim().split(' ').pop() : d.nguoi, gia = JSON.parse(d.gia), chu = function (x) { return x ? "'" + x : ''; }, ghi = {};
  var dat = { sieu_thi: d.ten, tinh_trang: 'Đang bán', quan: d.quan, chuoi: d.chuoi, thang_mo: 'T' + Number(homNay_().slice(5, 7)) + ' ' + mo, sdt: chu(d.sdt), dia_chi: d.dia_chi, nv_quan_ly: kv.sale, nv_giao_hang: kv.giao, thanh_toan: d.thanh_toan, xuat_vat: d.vat, toa_do: chu(d.toa_do), ma_khu_vuc: kv.ma };
  Object.keys(dat).forEach(function (c) { if (dat[c] !== '') ghi[S.cot[c]] = dat[c]; }); S.sp.forEach(function (x) { ghi[x.c] = gia[x.sp] || ''; });
  var o = S.sh.getRange(hang, 1, 1, S.rong), v = o.getValues()[0], f = o.getFormulas()[0], la = [];
  Object.keys(ghi).forEach(function (c) { if (f[c - 1]) la.push(c); }); if (la.length) throw slLoi_('Dòng ' + hang + ' của danh mục có công thức ở chỗ cần ghi. Kiểm tra Sheet.');
  if (!cu.length && !(d.trang_thai === CD.GHI && Number(d.dong) === hang)) { var dau = S.sp[0].c; if (v.slice(0, dau - 1).concat([v[S.cot.toa_do - 1], v[S.cot.ma_khu_vuc - 1]]).some(function (x) { return x !== ''; })) throw slLoi_('Dòng trống kế tiếp (dòng ' + hang + ') đang có chữ. Dọn trên Sheet rồi lưu lại.'); }
  cdLuu_(d.ma, { trang_thai: CD.GHI, dong: hang }, ''); // dấu trước khi ghi: đứt giữa chừng thì lưu lại ghi tiếp đúng dòng này
  // ô không đổi thì không ghi; ghi thành đoạn liền nhau, tên cửa hàng ghi SAU CÙNG nên dòng dở dang chưa bị nơi khác đọc
  var can = Object.keys(ghi).map(Number).filter(function (c) { return c !== S.cot.sieu_thi && !slBang2_(v[c - 1], String(ghi[c]).replace(/^'/, '')); }).sort(function (a, b) { return a - b; }), doan = [];
  can.forEach(function (c) { var x = doan[doan.length - 1]; if (x && x.c + x.v.length === c) x.v.push(ghi[c]); else doan.push({ c: c, v: [ghi[c]] }); });
  if (cdTen_(S.sh.getRange(hang, S.cot.sieu_thi).getValue()) !== (cu.length ? cdTen_(d.ten) : '')) { cdLuu_(d.ma, { trang_thai: CD.CHO, dong: '' }, ''); throw slLoi_('Sheet vừa đổi dòng, chưa ghi gì. Bấm lại.'); }
  doan.forEach(function (x) { S.sh.getRange(hang, x.c, 1, x.v.length).setValues([x.v]); }); S.sh.getRange(hang, S.cot.sieu_thi).setValue(d.ten); SpreadsheetApp.flush();
  var sau = S.sh.getRange(hang, 1, 1, S.rong).getValues()[0], hong = Object.keys(ghi).filter(function (c) { return !slBang2_(sau[c - 1], typeof ghi[c] === 'number' ? ghi[c] : String(ghi[c]).replace(/^'/, '')); });
  if (hong.length) throw slLoi_('Ghi chưa chắc đúng ở dòng ' + hang + ', cột ' + hong.map(function (c) { return S.ten[c - 1]; }).join(', ') + '. Mở Sheet kiểm tra, rồi bấm Ghi tiếp.');
  try { S.sh.getRange(hang, S.cot.sieu_thi).setNote(d.nguoi + ' thêm ' + nhanNgay_(homNay_()) + ' trên NemThanh One.' + (d.chu ? ' Chủ: ' + d.chu + '.' : '')); } catch (e) {}
  return hang;
}
/** Chép ngay dòng mới sang bảng của One để lên đơn được liền; hỏng thì lượt đồng bộ kế tiếp chép (đánh dấu tới hạn). */
function cdChep_(hang) {
  try {
    PropertiesService.getScriptProperties().setProperty('ONE_DB_cua_hang', '0'); var S = cdSheet_(), v = S.sh.getRange(hang, 1, 1, S.rong).getValues()[0], ten = cdTen_(v[S.cot.sieu_thi - 1]), id = 'CH-' + slug_(ten);
    var sh = tabMoi_('NT1', 'cua_hang'), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]; if (h[0] !== 'id' || h.indexOf('sieu_thi') < 0) return false;
    var g = tabMoi_('NT1', 'bang_gia'), gia = S.sp.filter(function (x) { return v[x.c - 1] !== ''; }).map(function (x) { return [id, ten, x.sp, v[x.c - 1]]; });
    var them = function (t, ds) { var n = t.getLastRow() + ds.length - t.getMaxRows(); if (n > 0) t.insertRowsAfter(t.getMaxRows(), n + 5); t.getRange(t.getLastRow() + 1, 1, ds.length, ds[0].length).setNumberFormat('@').setValues(ds.map(function (r) { return r.map(function (x) { return x == null ? '' : String(x); }); })); };
    if (gia.length) them(g, gia);
    them(sh, [h.map(function (c) { return c === 'id' ? id : c === '_dong' ? hang : S.cot[c] ? giaTri_(v[S.cot[c] - 1]) : ''; })]); SpreadsheetApp.flush();
    demMoi_('NT1.bang_gia'); demMoi_('NT1.cua_hang'); return true;
  } catch (e) { return false; }
}
