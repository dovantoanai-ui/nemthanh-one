/**
 * ĐƯA CỬA HÀNG MỚI VÀO DANH MỤC (V-261225-29, anh OK code 25/12/2026).
 * Sale điền (kể cả cửa hàng đã ghim ở CH_TiemNang) → trưởng phòng sale hoặc Giám đốc duyệt → app điền vào DÒNG TRỐNG KẾ TIẾP của DanhMucSieuThi.
 *  - Dòng trống trên Sheet đã có sẵn giá chuẩn: chỉ ghi ô khác giá chuẩn. Không ghi cột "Ban do" (công thức mảng), không chèn, không xóa dòng.
 *  - Khu vực lấy từ tab KhuVuc: 1 khu = 1 sale + 1 người giao. Khu chưa có người giao thì app cũ từ chối đơn nên không cho chọn.
 *  - Không sửa CH_TiemNang: đọc để điền sẵn tên, SĐT, tọa độ.
 */
var CD = { TAB: 'ch_danh_muc_one', COT: ['ma', 'luc', 'nv_id', 'nguoi', 'ten', 'chuoi', 'quan', 'dia_chi', 'sdt', 'thanh_toan', 'vat', 'kv', 'toa_do', 'gia', 'ghi_chu', 'trang_thai', 'xl_nguoi', 'xl_luc', 'ly_do', 'dong', 'msk', 'nhat_ky'],
  CHO: 'Chờ duyệt', GHI: 'Đang ghi', XONG: 'Đã vào danh mục', TRA: 'Trả lại', HUY: 'Đã hủy',
  THU: ['Công nợ', 'TT luôn', 'Gối đơn'], VAT: ['Không VAT', 'Xuất Vat', 'Xuất Vat trong ngày', 'Xuất Vat trước khi giao', 'Xuất hóa đơn tháng'] };
function cdDuyet_(nv) { return nv.vai === 'chu' || ldTP_(nv); }
function cdTen_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function cdKhoa_(s) { return bo_dau_(cdTen_(s)); }
function cdDs_() { return docBangSheet_('NT2', CD.TAB); }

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
  var q = {}, qk = {}, ch = {}, chT = {};
  docBang_('NT1', 'cua_hang').forEach(function (r) { var a = cdTen_(r.quan), c = cdTen_(r.chuoi), m = cdTen_(r.ma_khu_vuc); if (a) { dem1(q, a); qk[a] = qk[a] || {}; if (ks.some(function (x) { return x.ma === m; })) dem1(qk[a], m); } if (c) { var b = cdKhoa_(c); dem1(ch, b); chT[b] = chT[b] || {}; dem1(chT[b], c); } });
  // giá chuẩn = giá điền sẵn ở dòng trống kế tiếp; mã còn trống thì lấy giá hay gặp của 60 cửa hàng thêm gần nhất (không tính Winmart)
  var mau = S.sh.getRange(S.cuoi + 1, 1, 1, S.rong).getValues()[0], tu = Math.max(2, S.cuoi - 59), gan = S.sh.getRange(tu, 1, S.cuoi - tu + 1, S.rong).getValues().filter(function (r) { return cdTen_(r[S.cot.sieu_thi - 1]) && cdKhoa_(r[S.cot.chuoi - 1]).indexOf('winmart') < 0; });
  var sp = S.sp.map(function (x) { var s = soTien_(mau[x.c - 1]); if (s) return { sp: x.sp, gia: s, san: 1 }; var d = {}, n = 0; gan.forEach(function (r) { var g = soTien_(r[x.c - 1]); if (g) { n++; dem1(d, g); } }); var g = Number(xep(d)[0]) || 0; return { sp: x.sp, gia: n * 2 >= gan.length ? g : 0, goi_y: g }; });
  var kq = { kv: ks, quan: xep(q).map(function (a) { return { ten: a, kv: xep(qk[a])[0] || '' }; }), chuoi: xep(ch).slice(0, 80).map(function (b) { return xep(chT[b])[0]; }), sp: sp, thu: CD.THU, vat: CD.VAT };
  demGhi_(k, kq, 1800); return kq;
}
function cdGanGiong_(d, ch) {
  var a = cdKhoa_(d.ten), dc = cdKhoa_(d.dia_chi), s = String(d.sdt).replace(/\D/g, '').replace(/^0/, ''); return ch.filter(function (r) { var b = cdKhoa_(r.sieu_thi); return b !== a && ((b.length > 5 && a.length > 5 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)) || (dc.length > 9 && cdKhoa_(r.dia_chi) === dc) || (s && String(r.sdt).replace(/\D/g, '').replace(/^0/, '') === s)); }).slice(0, 3).map(function (r) { return cdTen_(r.sieu_thi); });
}
function cdXem_(nv) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' };
  try {
    var duyet = cdDuyet_(nv), all = cdDs_(), co = {}, chon = cdChon_(), ch = all.some(function (r) { return r.trang_thai === CD.CHO; }) ? docBang_('NT1', 'cua_hang') : []; dsCuaHang_().forEach(function (t) { co[cdKhoa_(t)] = 1; });
    all.forEach(function (r) { if (r.trang_thai !== CD.HUY) co[cdKhoa_(r.ten)] = 1; });
    var ds = all.filter(function (r) { return duyet || r.nv_id === nv.id; }).reverse().filter(function (r, i) { return i < 40 || r.trang_thai === CD.CHO || r.trang_thai === CD.TRA; }).map(function (r) {
      var gia = {}; try { gia = JSON.parse(r.gia || '{}'); } catch (e) {}
      return { ma: r.ma, luc: r.luc, nguoi: r.nguoi, cua_toi: r.nv_id === nv.id, ten: String(r.ten), chuoi: String(r.chuoi), quan: r.quan, dia_chi: String(r.dia_chi), sdt: String(r.sdt), thanh_toan: r.thanh_toan, vat: r.vat, kv: r.kv, toa_do: String(r.toa_do), gia: gia, ghi_chu: String(r.ghi_chu), tt: r.trang_thai === CD.GHI ? CD.CHO : r.trang_thai, xl_nguoi: r.xl_nguoi, xl_luc: r.xl_luc, ly_do: String(r.ly_do), giong: r.trang_thai === CD.CHO ? cdGanGiong_(r, ch) : [] };
    });
    var tn = docBang_('NT2', 'ch_tiem_nang').filter(function (r) { return cdTen_(r.ten_ch) && cdKhoa_(r.hop_le) !== 'x' && cdKhoa_(r.trang_thai).indexOf('da nhap') !== 0 && !co[cdKhoa_(r.ten_ch)]; }).reverse().slice(0, 100)
      .map(function (r) { return { ten: cdTen_(r.ten_ch), sdt: cdTen_(r.chu_sdt), toa_do: cdTen_(r.toa_do), kq: cdTen_(r.ket_qua_chao), nguoi: cdTen_(r.nguoi_ghim) }; });
    return { ok: true, duyet: duyet, can_pin: duyet && slDuoc_(nv) !== 'ok', ds: ds, tiem_nang: tn, chon: chon };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}

/* ---------- GỬI / XỬ LÝ ---------- */
function cdKiem_(p, chon) {
  var d = { ten: cdTen_(p.ten), chuoi: cdTen_(p.chuoi) || 'ST lẻ', quan: cdTen_(p.quan), dia_chi: cdTen_(p.dia_chi), sdt: String(p.sdt || '').replace(/[\s.\-]/g, ''), thanh_toan: p.thanh_toan, vat: p.vat, kv: cdTen_(p.kv), toa_do: cdTen_(p.toa_do), ghi_chu: String(p.ghi_chu || '').trim().slice(0, 300) };
  if (d.ten.length < 3 || d.ten.length > 80) throw slLoi_('Tên cửa hàng từ 3 tới 80 chữ.');
  if ([d.ten, d.chuoi, d.dia_chi].some(function (x) { return /^[=+\-@']/.test(x); })) throw slLoi_('Tên, chuỗi, địa chỉ không bắt đầu bằng dấu = + - @.');
  if (d.dia_chi.length < 5 || d.dia_chi.length > 200) throw slLoi_('Nhập địa chỉ cửa hàng.'); if (d.chuoi.length > 40) throw slLoi_('Tên chuỗi dài quá.');
  if (!chon.quan.some(function (x) { return x.ten === d.quan; })) throw slLoi_('Chọn quận.');
  if (d.sdt && !/^0\d{8,10}$/.test(d.sdt)) throw slLoi_('SĐT gồm 9 tới 11 số, bắt đầu bằng 0.');
  if (CD.THU.indexOf(d.thanh_toan) < 0) throw slLoi_('Chọn cách thanh toán.'); if (CD.VAT.indexOf(d.vat) < 0) throw slLoi_('Chọn xuất VAT.');
  if (!chon.kv.some(function (x) { return x.ma === d.kv; })) throw slLoi_('Chọn khu vực giao.');
  if (d.toa_do && !/^\d{1,2}\.\d+, ?\d{2,3}\.\d+$/.test(d.toa_do)) d.toa_do = '';
  var c = cdKhoa_(d.chuoi); chon.chuoi.forEach(function (x) { if (cdKhoa_(x) === c) d.chuoi = x; });
  var gia = {}, n = 0; Object.keys(p.gia || {}).forEach(function (s) { var v = p.gia[s]; if (v === '' || v == null) return; if (!chon.sp.some(function (x) { return x.sp === s; })) throw slLoi_('Danh mục không có cột "' + s + '".'); v = Number(v); if (!(v >= 1000 && v <= 5000000) || v % 1) throw slLoi_('Giá "' + s + '" phải từ 1.000 tới 5.000.000 đ.'); gia[s] = v; n++; });
  if (!n) throw slLoi_('Nhập giá ít nhất 1 mã.'); d.gia = JSON.stringify(gia); return d;
}
function cdLuu_(ma, moi, nk) {
  var sh = tabMoi_('NT2', CD.TAB), v = sh.getRange(1, 1, sh.getLastRow(), CD.COT.length).getValues();
  for (var i = v.length - 1; i > 0; i--) if (String(v[i][0]) === ma) { var r = v[i].slice(); Object.keys(moi).forEach(function (c) { r[CD.COT.indexOf(c)] = moi[c]; }); if (nk) { var c = CD.COT.indexOf('nhat_ky'); r[c] = (r[c] ? r[c] + '\n' : '') + bayGio_().replace('T', ' ').slice(0, 16) + ' ' + nk; } sh.getRange(i + 1, 1, 1, r.length).setNumberFormat('@').setValues([r.map(function (x) { return String(x == null ? '' : x); })]); SpreadsheetApp.flush(); return; }
  throw slLoi_('Không thấy phiếu này.');
}
function cdBao_(nguoi, td, nd) { if (nguoi.length) try { tbThem_('NemThanh One', td, nd, 'nv', nguoi.map(function (x) { return x.id; }), nguoi.map(vcTen_).join(', '), 'ch_dm'); return true; } catch (e) {} return false; }
/** Gửi mới, hoặc sửa phiếu đang chờ / bị trả lại (p.ma): người gửi hoặc người duyệt. */
function cdGui_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' }; var lock = LockService.getUserLock(), giu = false;
  try {
    var d = cdKiem_(p, cdChon_()), msk = String(p.msk || ''); if (!msk) throw slLoi_('Mở lại màn này rồi gửi.');
    giu = lock.tryLock(25000); if (!giu) throw slLoi_('Có người đang gửi, đợi vài giây rồi bấm lại.');
    var all = cdDs_(), cu = p.ma ? all.filter(function (r) { return r.ma === p.ma; })[0] : null, lap = !p.ma && all.filter(function (r) { return r.msk === msk; })[0]; if (lap) return { ok: true, ma: lap.ma, lap_lai: true };
    if (p.ma && (!cu || (cu.nv_id !== nv.id && !cdDuyet_(nv)))) throw slLoi_('Không sửa được phiếu này.'); if (cu && cu.trang_thai !== CD.CHO && cu.trang_thai !== CD.TRA) throw slLoi_('Phiếu này đã xử lý xong.');
    var k = cdKhoa_(d.ten); if (docBang_('NT1', 'cua_hang').some(function (r) { return cdKhoa_(r.sieu_thi) === k; })) throw slLoi_('Danh mục đã có cửa hàng "' + d.ten + '". Nếu là chỗ khác, thêm tên đường vào tên.');
    if (all.some(function (r) { return r.ma !== p.ma && r.trang_thai !== CD.HUY && r.trang_thai !== CD.XONG && cdKhoa_(r.ten) === k; })) throw slLoi_('Cửa hàng này đã có người gửi, đang chờ duyệt.');
    var ma = p.ma, ten = vcTen_(nv);
    if (cu) cdLuu_(ma, Object.assign({}, d, { trang_thai: CD.CHO, ly_do: '' }), ten + ' sửa');
    else {
      ma = 'CD' + bayGio_().replace(/\D/g, '').slice(2) + Math.floor(Math.random() * 90 + 10); var sh = tabMoi_('NT2', CD.TAB); if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, CD.COT.length).setValues([CD.COT]); sh.setFrozenRows(1); }
      var r = Object.assign({ ma: ma, luc: bayGio_(), nv_id: nv.id, nguoi: ten, trang_thai: CD.CHO, msk: msk, nhat_ky: bayGio_().replace('T', ' ').slice(0, 16) + ' ' + ten + ' gửi' }, d);
      sh.getRange(sh.getLastRow() + 1, 1, 1, CD.COT.length).setNumberFormat('@').setValues([CD.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); })]); SpreadsheetApp.flush();
    }
    lock.releaseLock(); giu = false;
    if (!cu || cu.trang_thai === CD.TRA) cdBao_(docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.id !== nv.id && cdDuyet_(x); }), '🏪 Cửa hàng mới chờ duyệt: ' + d.ten, [d.dia_chi, d.quan].join(', ') + '\n' + ten + ' gửi. Duyệt xong thì lên đơn được.');
    return { ok: true, ma: ma };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; } finally { if (giu) lock.releaseLock(); }
}
/** viec: duyet · tra (kèm lý do) · huy */
function cdXuLy_(nv, p) {
  if (!coSale_(nv)) return { ok: false, loi: 'Không có quyền.' }; var lock = LockService.getUserLock(), giu = false, duyet = cdDuyet_(nv);
  try {
    if (['duyet', 'tra', 'huy'].indexOf(p.viec) < 0) throw slLoi_('Lệnh sai.'); if (p.viec !== 'huy' && !duyet) throw slLoi_('Chỉ trưởng phòng sale hoặc Giám đốc duyệt được.');
    if (p.viec === 'duyet' && slDuoc_(nv) !== 'ok') return { ok: false, can_pin: true, loi: 'Đặt PIN riêng rồi mới duyệt được, để ghi đúng tên người duyệt.' };
    var ly = cdTen_(p.ly_do).slice(0, 300); if (p.viec === 'tra' && ly.length < 5) throw slLoi_('Ghi rõ cần sửa gì (ít nhất 5 chữ).');
    giu = lock.tryLock(25000); if (!giu) throw slLoi_('Có người đang ghi, đợi vài giây rồi bấm lại.');
    var d = cdDs_().filter(function (r) { return r.ma === p.ma; })[0], ten = vcTen_(nv); if (!d || (!duyet && d.nv_id !== nv.id)) throw slLoi_('Không thấy phiếu này.');
    if (d.trang_thai === CD.XONG && p.viec === 'duyet') return { ok: true, lap_lai: true }; var mo = d.trang_thai === CD.CHO || (d.trang_thai === CD.GHI && p.viec === 'duyet') || (d.trang_thai === CD.TRA && p.viec === 'huy'); if (!mo) throw slLoi_('Phiếu này đang ở trạng thái "' + d.trang_thai + '".');
    var xl = { xl_nguoi: ten, xl_luc: bayGio_(), ly_do: ly }, hang = 0;
    if (p.viec === 'duyet') { hang = cdGhi_(d, ten); cdLuu_(d.ma, Object.assign(xl, { trang_thai: CD.XONG, dong: hang }), ten + ' duyệt, dòng ' + hang); }
    else cdLuu_(d.ma, Object.assign(xl, { trang_thai: p.viec === 'tra' ? CD.TRA : CD.HUY }), ten + (p.viec === 'tra' ? ' trả lại: ' + ly : ' hủy'));
    lock.releaseLock(); giu = false; var sau = p.viec !== 'duyet' || cdChep_(hang);
    if (d.nv_id !== nv.id) cdBao_(docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === d.nv_id; }), p.viec === 'duyet' ? '✅ ' + d.ten + ' đã vào danh mục' : p.viec === 'tra' ? '↩️ Sửa lại cửa hàng ' + d.ten : 'Đã hủy cửa hàng mới ' + d.ten, p.viec === 'duyet' ? ten + ' duyệt. Lên đơn được rồi.' : [ten, ly].filter(String).join(': '));
    return { ok: true, dong: hang, cham: !sau };
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; } finally { if (giu) lock.releaseLock(); }
}

/* ---------- GHI DANH MỤC ---------- */
function cdGhi_(d, ten) {
  var S = cdSheet_(), k = cdKhoa_(d.ten), cu = S.ds.map(function (t, i) { return i && cdKhoa_(t) === k ? i + 1 : 0; }).filter(Boolean);
  if (cu.length && !(d.trang_thai === CD.GHI && cu.length === 1 && cu[0] === Number(d.dong))) throw slLoi_('Danh mục đã có "' + d.ten + '" ở dòng ' + cu[0] + '. Chưa ghi gì.');
  var hang = cu[0] || S.cuoi + 1; if (hang > S.ds.length) throw slLoi_('Danh mục hết dòng trống. Thêm dòng ở cuối Sheet trước.');
  var kv = cdChon_(true).kv.filter(function (x) { return x.ma === d.kv; })[0]; if (!kv) throw slLoi_('Khu vực ' + d.kv + ' không còn người giao hoặc sale. Sửa lại khu vực.');
  var nguoi = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === d.nv_id; })[0], mo = nguoi ? String(nguoi.ten).trim().split(' ').pop() : d.nguoi, gia = JSON.parse(d.gia), chu = function (x) { return x ? "'" + x : ''; }, ghi = {};
  var dat = { sieu_thi: d.ten, tinh_trang: 'Đang bán', quan: d.quan, chuoi: d.chuoi, thang_mo: 'T' + Number(homNay_().slice(5, 7)) + ' ' + mo, sdt: chu(d.sdt), dia_chi: d.dia_chi, nv_quan_ly: kv.sale, nv_giao_hang: kv.giao, thanh_toan: d.thanh_toan, xuat_vat: d.vat, toa_do: chu(d.toa_do), ma_khu_vuc: kv.ma };
  Object.keys(dat).forEach(function (c) { if (dat[c] !== '') ghi[S.cot[c]] = dat[c]; }); S.sp.forEach(function (x) { ghi[x.c] = gia[x.sp] || ''; });
  var o = S.sh.getRange(hang, 1, 1, S.rong), v = o.getValues()[0], f = o.getFormulas()[0], la = [];
  Object.keys(ghi).forEach(function (c) { if (f[c - 1]) la.push(c); }); if (la.length) throw slLoi_('Dòng ' + hang + ' của danh mục có công thức ở chỗ cần ghi. Kiểm tra Sheet.');
  if (!cu.length && !(d.trang_thai === CD.GHI && Number(d.dong) === hang)) { var dau = S.sp[0].c; if (v.slice(0, dau - 1).concat([v[S.cot.toa_do - 1], v[S.cot.ma_khu_vuc - 1]]).some(function (x) { return x !== ''; })) throw slLoi_('Dòng trống kế tiếp (dòng ' + hang + ') đang có chữ. Dọn trên Sheet rồi duyệt lại.'); }
  cdLuu_(d.ma, { trang_thai: CD.GHI, dong: hang }, ''); // dấu trước khi ghi: đứt giữa chừng thì duyệt lại ghi tiếp đúng dòng này
  // ô không đổi thì không ghi; ghi thành đoạn liền nhau, tên cửa hàng ghi SAU CÙNG nên dòng dở dang chưa bị nơi khác đọc
  var can = Object.keys(ghi).map(Number).filter(function (c) { return c !== S.cot.sieu_thi && !slBang2_(v[c - 1], String(ghi[c]).replace(/^'/, '')); }).sort(function (a, b) { return a - b; }), doan = [];
  can.forEach(function (c) { var x = doan[doan.length - 1]; if (x && x.c + x.v.length === c) x.v.push(ghi[c]); else doan.push({ c: c, v: [ghi[c]] }); });
  if (cdTen_(S.sh.getRange(hang, S.cot.sieu_thi).getValue()) !== (cu.length ? cdTen_(d.ten) : '')) { cdLuu_(d.ma, { trang_thai: CD.CHO, dong: '' }, ''); throw slLoi_('Sheet vừa đổi dòng, chưa ghi gì. Bấm lại.'); }
  doan.forEach(function (x) { S.sh.getRange(hang, x.c, 1, x.v.length).setValues([x.v]); }); S.sh.getRange(hang, S.cot.sieu_thi).setValue(d.ten); SpreadsheetApp.flush();
  var sau = S.sh.getRange(hang, 1, 1, S.rong).getValues()[0], hong = Object.keys(ghi).filter(function (c) { return !slBang2_(sau[c - 1], typeof ghi[c] === 'number' ? ghi[c] : String(ghi[c]).replace(/^'/, '')); });
  if (hong.length) throw slLoi_('Ghi chưa chắc đúng ở dòng ' + hang + ', cột ' + hong.map(function (c) { return S.ten[c - 1]; }).join(', ') + '. Mở Sheet kiểm tra, rồi bấm Duyệt lại.');
  try { S.sh.getRange(hang, S.cot.sieu_thi).setNote(d.nguoi + ' nhập, ' + ten + ' duyệt ' + nhanNgay_(homNay_()) + ' trên NemThanh One.'); } catch (e) {}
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
