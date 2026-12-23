/**
 * SẢN LƯỢNG LƯƠNG (V-261223-15, anh duyệt mẫu 23/12/2026) — chỉ đọc hóa đơn đã chép; KHÔNG hiện tiền lương.
 *  - Giao hàng: từng ngày giao / đổi bao nhiêu, đếm NHƯ PHIẾU LƯƠNG: nem chua + nem vuông 1 gói = 10 cái, loại khác theo số trên hóa đơn; hàng tặng, thu hồi không tính.
 *  - Sale: doanh số mở mới tính lương = mã mở tháng này + 2 tháng trước (M0 + M1 + M2 của Dot_mo_ma: giao − thu hồi, không trừ đổi).
 *    Tỷ lệ theo M0 của tháng mở (mốc 25 triệu), giữ nguyên 3 tháng. Đợt tới T11/2026 tính theo NHÓM mã, từ T12/2026 theo TỪNG MÃ.
 *  - NT2.sl_luong_chinh (sửa tay trên sổ One): viec 'khoa' = tỷ lệ + doanh số đã trả lương của 1 người 1 tháng · 'bo' = điểm không tính · 'them' = điểm tính thêm, bảng gốc không có.
 *    Cột: viec, thang, sale, cua_hang, nhom, ma_hang, ngay_mo, tinh_den, gia_tri, da_tra, ghi_chu
 *  - Báo sai: NT3.bao_sai_sl_one, chỉ thêm dòng / đổi trạng thái; số chỉ đổi khi quản lý sửa phiếu.
 */
var SLL = { TAB: 'bao_sai_sl_one', CHINH: 'sl_luong_chinh', NHOM_TOI: '2026-11', LY: ['Thiếu phiếu', 'Sai số giao', 'Sai số đổi', 'Không phải tôi giao', 'Sai doanh số', 'Thiếu mã mở mới', 'Khác'],
  COT: ['ma', 'msk', 'luc', 'nv_id', 'ten', 'phan', 'ngay', 'cua_hang', 'ly_do', 'app_ghi', 'so_dung', 'ghi_chu', 'trang_thai', 'tra_loi', 'xu_ly_boi', 'xu_ly_luc'] };

/** 'het' = xem mọi người + xử lý báo sai · 'minh' = giao vận, kinh doanh xem của mình · '' = không có mục. */
function sllQuyen_(nv) { var q = dlQuyen_(nv); return q === 'minh' && !coQuyenPB_(nv, 'giao-van') && !coQuyenPB_(nv, 'kinh-doanh') ? '' : q; }
function sllNguoi_(nv, id) {
  var q = sllQuyen_(nv); if (!q) throw slLoi_('Không có quyền.');
  if (!id || id === nv.id) return nv;
  if (q !== 'het') throw slLoi_('Chỉ xem được sản lượng của mình.');
  var ng = timNV_(id); if (!ng) throw slLoi_('Không thấy nhân viên.'); return ng;
}
function sllDs_() { return docBang_('NT1', 'nhan_vien').filter(function (n) { return n.trang_thai !== 'nghi' && n.chuc_vu !== 'Nghỉ việc' && n.vai !== 'chu' && sllQuyen_(n) && dsPB_(n).some(function (b) { return b === 'giao-van' || b === 'kinh-doanh'; }); }); }
function sllThang_(t) { var nay = homNay_().slice(0, 7); return t === sllLui_(nay, 1) ? t : nay; } // hóa đơn chép 62 ngày → chỉ tháng này + tháng trước
function sllLui_(t, n) { var d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1 - n, 1)); return d.toISOString().slice(0, 7); }

var _sllN = {};
/** Nhóm trên phiếu lương + hệ số ra cái. */
function sllLoai_(sp) {
  if (_sllN[sp]) return _sllN[sp]; var s = bo_dau_(sp), t = 'Mã khác', he = 1;
  if (/^nem (chua|vuong)/.test(s)) { t = 'Nem chua, nem vuông'; he = 10; }
  else if (/^nem thinh/.test(s)) t = 'Nem thính'; else if (/^nem coi/.test(s)) t = 'Nem cối'; else if (/^nem nuong/.test(s)) t = 'Nem nướng';
  else if (/banh bao|ha cao/.test(s)) t = 'Bánh bao'; else if (/(^| )mam( |$)/.test(s)) t = 'Nước mắm, mắm';
  return (_sllN[sp] = { t: t, he: he });
}
function sllNhomMa_(sp) { var t = sllLoai_(sp).t; return t === 'Bánh bao' ? 'BANH_BAO' : t === 'Nước mắm, mắm' ? 'NUOC_MAM' : /^Nem/.test(t) ? 'NEM_CHUA' : ''; }
function sllHD_(tu, den) { return slHoaDon_().map(function (r) { return { d: ngayISO_(r.ngay) || '', r: r }; }).filter(function (x) { return x.d >= tu && x.d <= den; }); }

/** Các mã mở mới còn trong 3 tháng của 1 sale + hàm dò 1 dòng hóa đơn thuộc mã nào. */
function sllMa_(ng, thang) {
  var th = [thang, sllLui_(thang, 1), sllLui_(thang, 2)], chinh = docBangSheet_('NT2', SLL.CHINH).filter(function (x) { return laCuaToi_(ng, x.sale); }).map(function (x) { x.th = String(x.thang).slice(0, 7); return x; });
  var bo = {}; chinh.forEach(function (x) { if (x.viec === 'bo') bo[x.th + '|' + bo_dau_(x.cua_hang) + '|' + x.nhom] = 1; });
  var ma = dsDot_(ng).filter(function (x) { return th.indexOf(x.thang) >= 0 && !(x.thang <= SLL.NHOM_TOI && bo[x.thang + '|' + bo_dau_(x.ch) + '|' + x.nhom]); }).map(function (x) {
    return { th: x.thang, mo: x.ngay, ch: x.ch, sp: x.sku, nhom: x.nhom, theoNhom: x.thang <= SLL.NHOM_TOI, m0: x.m0, tien: [x.m0, x.m1, x.m2][th.indexOf(x.thang)] };
  });
  chinh.forEach(function (x) { if (x.viec === 'them' && th.indexOf(x.th) >= 0 && thang <= sllHet_(x)) ma.push({ th: x.th, mo: ngayISO_(x.ngay_mo) || x.th + '-01', het: sllHet_(x), ch: x.cua_hang, sp: x.ma_hang || x.nhom, nhom: x.nhom, theoNhom: true, them: true, m0: soTien_(x.gia_tri), tien: x.th === thang ? soTien_(x.gia_tri) : 0 }); });
  var theo = {}; ma.forEach(function (m) { (theo[bo_dau_(m.ch)] = theo[bo_dau_(m.ch)] || []).push(m); });
  return { th: th, ma: ma, chinh: chinh, tim: function (d, r) {
    var ds = theo[bo_dau_(r.cua_hang)]; if (!ds) return null; var sp = bo_dau_(r.san_pham), n = sllNhomMa_(r.san_pham);
    ds = ds.filter(function (m) { return d >= m.mo; }); // mã mở riêng (từ T12) được ưu tiên → không tính hai lần vào nhóm đã mở
    return ds.filter(function (m) { return !m.theoNhom && bo_dau_(m.sp) === sp; })[0] || ds.filter(function (m) { return m.theoNhom && n && m.nhom === n; })[0] || null;
  } };
}
function sllHet_(x) { return String(x.tinh_den || '').slice(0, 7) || sllLui_(x.th, -2); }
function sllBac_(m0) { var p = m0 / MOC_MO_MOI; return p >= 1.5 ? 10 : p >= 1 ? 8 : p >= 0.5 ? 6.5 : 5; }

/** p: thang, nv_id → số cả tháng + từng ngày */
function sllThangXem_(nv, p) {
  var ng, het = sllQuyen_(nv) === 'het', ds = het ? sllDs_() : null;
  try { ng = sllNguoi_(nv, p.nv_id || (ds && !ds.some(function (n) { return n.id === nv.id; }) && ds[0] ? ds[0].id : '')); } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
  var thang = sllThang_(p.thang);
  var kq = Object.assign({}, sllNho_(ng, thang));
  var bao = docBangSheet_('NT3', SLL.TAB);
  kq.bao = bao.filter(function (r) { return r.nv_id === ng.id && String(r.ngay).slice(0, 7) === thang; }).map(sllGon_);
  kq.toi = ng.id === nv.id; kq.het = het;
  if (het) { kq.ds_nv = ds.map(function (n) { return { id: n.id, ten: vcTen_(n) }; }); kq.cho = bao.filter(function (r) { return r.trang_thai === 'mo'; }).map(sllGon_); }
  return kq;
}
function sllNho_(ng, thang) { return demBoc_(sllK_('sll', ng, thang), 1200, function () { var kq = sllTinh_(ng, thang); sllCT_(ng, thang); return kq; }); }
/** Lịch 10 phút tính sẵn tháng này cho từng người → mở là có. */
function sllTinhSan_(bd) { var th = homNay_().slice(0, 7); sllDs_().forEach(function (n) { if (Date.now() - bd < 240000) sllNho_(n, th); }); }
function sllGon_(r) { return { ma: r.ma, nv: r.nv_id, ten: r.ten, phan: r.phan, ngay: String(r.ngay).slice(0, 10), ch: r.cua_hang, ly: r.ly_do, app: r.app_ghi, dung: r.so_dung, gc: r.ghi_chu, tt: r.trang_thai, tl: r.tra_loi, boi: r.xu_ly_boi }; }
function sllTinh_(ng, thang) {
  var H = sllHD_(thang + '-01', thang + '-31'), ngay = {}, tong = {}, N = function (d) { return ngay[d] || (ngay[d] = { d: d, l: {}, ch: {}, mo: {}, kv: 0 }); };
  H.forEach(function (x) {
    var t = slTT_(x.r); if ((t !== 'giao' && t !== 'doi') || !khopNguoi_(x.r.nguoi_giao, ng)) return;
    var L = sllLoai_(x.r.san_pham), q = Math.abs(soTien_(x.r.so_luong)) * L.he, o = N(x.d); if (!q) return;
    [o.l, tong].forEach(function (m) { var c = m[L.t] || (m[L.t] = [0, 0]); c[t === 'doi' ? 1 : 0] += q; }); o.ch[bo_dau_(x.r.cua_hang)] = 1;
  });
  var kq = { ok: true, thang: thang, nguoi: { id: ng.id, ten: vcTen_(ng) }, la_sale: false, tong: tong, sale: null };
  var M = sllMa_(ng, thang); kq.la_sale = coQuyenPB_(ng, 'kinh-doanh') && ng.vai !== 'chu' || M.ma.length > 0;
  if (kq.la_sale) {
    var chToi = {}, kv = 0; docBang_('NT1', 'cua_hang').forEach(function (c) { if (khopNguoi_(c.nv_quan_ly, ng)) chToi[bo_dau_(c.sieu_thi)] = 1; });
    H.forEach(function (x) {
      var t = slTT_(x.r); if (t !== 'giao' && t !== 'thuhoi') return; var m = M.tim(x.d, x.r), cua = khopNguoi_(x.r.nv_quan_ly, ng) || chToi[bo_dau_(x.r.cua_hang)]; if (!m && !cua) return;
      var tien = tienHD_(x.r); if (!tien) return; var o = N(x.d); if (cua) { o.kv += tien; kv += tien; }
      if (m) { o.mo[m.th] = (o.mo[m.th] || 0) + tien; if (m.them && m.th !== thang) m.tien += tien; }
    });
    kq.sale = { kv: kv, moc: MOC_MO_MOI, dot: M.th.map(function (t, i) {
      var ds = M.ma.filter(function (m) { return m.th === t; }), m0 = ds.reduce(function (a, m) { return a + m.m0; }, 0), k = M.chinh.filter(function (x) { return x.viec === 'khoa' && x.th === t; })[0];
      return { th: t, thu: i + 1, tien: ds.reduce(function (a, m) { return a + m.tien; }, 0), m0: m0, n: ds.length, bac: k ? soTien_(k.gia_tri) : ds.length ? sllBac_(m0) : null, khoa: !!k || i > 0, da_tra: k && i === 0 ? soTien_(k.da_tra) : null };
    }), ma: M.ma.map(function (m) { return { th: m.th, mo: m.mo, ch: m.ch, sp: m.theoNhom ? ({ BANH_BAO: 'Bánh bao', NUOC_MAM: 'Nước mắm, mắm', NEM_CHUA: 'Nem' }[m.nhom] || m.sp) : m.sp, tien: m.tien, het: m.het || sllLui_(m.th, -2) }; }).sort(function (a, b) { return b.tien - a.tien; }) };
  }
  kq.ngay = Object.keys(ngay).sort().reverse().map(function (d) { var o = ngay[d]; return { d: d, l: o.l, ch: Object.keys(o.ch).length, mo: o.mo, kv: o.kv }; });
  return kq;
}

function sllK_(t, ng, thang) { return t + '|' + ng.id + '|' + thang + '|' + demBan_('NT3.' + SL.TAB); }
/** Chi tiết cả tháng tính một lần rồi nhớ (mở từng ngày khỏi đọc lại hóa đơn). */
function sllCT_(ng, thang) { return demBoc_(sllK_('sllct', ng, thang), 1200, function () { return { ngay: sllChiTiet_(ng, thang) }; }).ngay; }
/** p: ngay, nv_id → từng cửa hàng, từng phiếu trong ngày */
function sllNgay_(nv, p) {
  var ng; try { ng = sllNguoi_(nv, p.nv_id); } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
  var d = ngayISO_(p.ngay); if (!d) return { ok: false, loi: 'Chọn ngày.' };
  var o = d.slice(0, 7) === sllThang_(d.slice(0, 7)) ? sllCT_(ng, d.slice(0, 7))[d] : null;
  return { ok: true, ngay: d, giao: o ? o.giao : [], mo: o ? o.mo : [] };
}
function sllChiTiet_(ng, thang) {
  var H = sllHD_(thang + '-01', thang + '-31'), anh = {}, vt = {}, ra = {}, M = sllMa_(ng, thang), N = function (d) { return ra[d] || (ra[d] = { giao: [], mo: [] }); };
  H.forEach(function (x) { if (x.r.link_anh && !anh[x.r.inv_id]) anh[x.r.inv_id] = String(x.r.link_anh).slice(0, 700); });
  H.forEach(function (x) {
    var r = x.r, t = slTT_(r);
    if ((t === 'giao' || t === 'doi') && khopNguoi_(r.nguoi_giao, ng)) {
      var L = sllLoai_(r.san_pham), hd = r.inv_id || r.row_id, k = x.d + '|' + hd, o = vt[k]; if (!o) { o = vt[k] = { hd: hd, ch: r.cua_hang, anh: anh[r.inv_id] || '', ct: [] }; N(x.d).giao.push(o); }
      o.ct.push({ sp: r.san_pham, doi: t === 'doi', q: Math.abs(soTien_(r.so_luong)) * L.he });
    }
    if (t === 'giao' || t === 'thuhoi') { var m = M.tim(x.d, r), tien = m ? tienHD_(r) : 0; if (tien) N(x.d).mo.push({ ch: r.cua_hang, sp: r.san_pham, tien: tien, th: m.th, anh: anh[r.inv_id] || '' }); }
  });
  return ra;
}

/* ---------- BÁO SAI ---------- */
function sllTab_() { var sh = tabMoi_('NT3', SLL.TAB); if (sh.getLastRow() === 0) { sh.getRange(1, 1, sh.getMaxRows(), SLL.COT.length).setNumberFormat('@'); sh.appendRow(SLL.COT); } return sh; }
function sllNhan_(phan) { // quản lý khối phụ trách + kế toán
  return docBang_('NT1', 'nhan_vien').filter(function (n) {
    if (n.trang_thai === 'nghi' || n.chuc_vu === 'Nghỉ việc' || n.vai === 'chu' || sllQuyen_(n) !== 'het') return false;
    return dsPB_(n).indexOf('ke-toan') >= 0 || bo_dau_(n.khoi) === (phan === 'sale' ? 'kinh doanh' : 'van hanh');
  });
}
function sllBao_(nv, p) {
  if (!sllQuyen_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var cat = function (x, n) { return dlAnToan_(String(x == null ? '' : x).trim().slice(0, n)); }, msk = nv.id + '|' + String(p.ma_su_kien || '').slice(0, 40);
    var ngay = ngayISO_(p.ngay), phan = p.phan === 'sale' ? 'sale' : 'giao', ly = String(p.ly_do || ''), dung = String(p.so_dung == null ? '' : p.so_dung).replace(/[.\s]/g, '').replace(',', '.'), gc = cat(p.ghi_chu, 500);
    if (msk.length < nv.id.length + 7) throw slLoi_('Mở lại ô Báo sai rồi gửi.');
    if (!ngay || ngay > homNay_() || ngay < sllLui_(homNay_().slice(0, 7), 1) + '-01') throw slLoi_('Chỉ báo được ngày của tháng này hoặc tháng trước.');
    if (SLL.LY.indexOf(ly) < 0) throw slLoi_('Chọn sai ở đâu.');
    if (/^Sai/.test(ly) && !(dung !== '' && Number(dung) >= 0 && Number(dung) < 1e10)) throw slLoi_('Nhập số đúng.');
    if (!/^Sai/.test(ly) && gc.length < 5) throw slLoi_('Ghi rõ thêm (từ 5 chữ).');
    var sh = sllTab_(), v = docBangSheet_('NT3', SLL.TAB), ch = cat(p.cua_hang, 120);
    var cu = v.filter(function (r) { return r.msk === msk; })[0]; if (cu) return { ok: true, bao: sllGon_(cu), lap_lai: true };
    if (v.some(function (r) { return r.trang_thai === 'mo' && r.nv_id === nv.id && String(r.ngay).slice(0, 10) === ngay && r.cua_hang === ch && r.ly_do === ly && r.phan === phan; })) throw slLoi_('Lỗi này bạn đã báo, đang chờ xem.');
    var r = { ma: 'BS' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10), msk: msk, luc: bayGio_(), nv_id: nv.id, ten: vcTen_(nv), phan: phan, ngay: ngay, cua_hang: ch, ly_do: ly, app_ghi: cat(p.app_ghi, 200), so_dung: dung, ghi_chu: gc, trang_thai: 'mo' };
    sh.appendRow(SLL.COT.map(function (c) { return r[c] == null ? '' : r[c]; })); SpreadsheetApp.flush();
    try { var ds = sllNhan_(phan).filter(function (n) { return n.id !== nv.id; }); if (ds.length) tbThem_('NemThanh One', '📋 ' + r.ten + ' báo sai sản lượng ngày ' + nhanNgay_(ngay), [ch, ly, r.app_ghi && 'App ghi: ' + r.app_ghi, dung !== '' && 'Số đúng: ' + slSo_(Number(dung)), gc].filter(Boolean).join(' · '), 'nv', ds.map(function (n) { return n.id; }), ds.map(vcTen_).join(', '), 'sl_luong'); } catch (e) { r.loi_bao = 1; }
    return { ok: true, bao: sllGon_(r) };
  });
}
/** p: ma, kq 'da_sua' | 'khong_sai', tra_loi */
function sllXuLy_(nv, p) {
  if (sllQuyen_(nv) !== 'het') return { ok: false, loi: 'Chỉ quản lý hoặc kế toán xử lý được.' };
  return dlKhoa_(function () {
    if (['da_sua', 'khong_sai'].indexOf(p.kq) < 0) throw slLoi_('Lệnh sai.');
    var tl = dlAnToan_(String(p.tra_loi || '').trim().slice(0, 500)); if (p.kq === 'khong_sai' && tl.length < 5) throw slLoi_('Ghi lý do số đang đúng (từ 5 chữ).');
    var sh = sllTab_(), v = sh.getDataRange().getValues(), h = 0; for (var i = 1; i < v.length; i++) if (String(v[i][0]) === String(p.ma)) h = i + 1; if (!h) throw slLoi_('Không thấy báo sai này.');
    var r = {}; SLL.COT.forEach(function (c, k) { r[c] = v[h - 1][k]; if (r[c] instanceof Date) r[c] = giaTri_(r[c]); });
    if (r.trang_thai !== 'mo') throw slLoi_(r.xu_ly_boi + ' đã xử lý rồi.'); if (r.nv_id === nv.id) throw slLoi_('Không tự xử lý báo sai của mình.');
    r.trang_thai = p.kq; r.tra_loi = tl; r.xu_ly_boi = vcTen_(nv); r.xu_ly_luc = bayGio_();
    var c0 = SLL.COT.indexOf('trang_thai'); sh.getRange(h, c0 + 1, 1, 4).setNumberFormat('@').setValues([[r.trang_thai, r.tra_loi, r.xu_ly_boi, r.xu_ly_luc]]); SpreadsheetApp.flush();
    try { tbThem_('NemThanh One', (p.kq === 'da_sua' ? '✅ Đã sửa số bạn báo sai ngày ' : 'ℹ️ Số ngày ') + nhanNgay_(ngayISO_(r.ngay)) + (p.kq === 'da_sua' ? '' : ' đang đúng'), [r.cua_hang, r.ly_do, tl, r.xu_ly_boi + ' trả lời'].filter(Boolean).join(' · '), 'nv', [r.nv_id], r.ten, 'sl_luong'); } catch (e) {}
    return { ok: true, bao: sllGon_(r) };
  });
}
