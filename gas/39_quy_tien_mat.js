/**
 * QUỸ TIỀN MẶT HÀ NỘI (V-261223-21, anh OK code 23/12/2026). Giám đốc, và kế toán khi Giám đốc mở (ntMo_).
 * Tiền phải có = số đếm gần nhất + thu − chi sau lần đếm đó.
 *  - Thu tự vào khi bấm Nhận ở Nộp tiền (chỉ phần tiền mặt, tính theo giờ nhận đầu tiên): KHÔNG chép dòng, đọc thẳng NT5.nop_tien_one nên sửa / hủy lượt nhận là sổ đổi theo.
 *  - Phiếu ghi bù cho ngày cũ xếp TRƯỚC lần kiểm quỹ của ngày đó: lần đếm đã gồm khoản ấy, tiền đang có không đổi.
 *  - Không ghi MISA, không ghi sổ quỹ bot (QuyTienMat), không trừ lương.
 * Bảng NT5.quy_tm_one: mỗi phiếu 1 dòng, không xóa (hủy = trang_thai 'huy'); số cũ → mới ở nhat_ky.
 */
var QTM = { TAB: 'quy_tm_one', ANH: 'quy_tm_anh_one',
  CHI: ['Ship, lấy hàng', 'Xăng xe, gửi xe', 'Ứng lương', 'Thưởng', 'Mua vật tư, bao bì', 'In ấn, quảng cáo', 'Trả nhà cung cấp', 'Nộp vào ngân hàng', 'Chuyển quỹ Thanh Hóa', 'Khác'],
  THU: ['Khách trả nợ', 'Rút từ ngân hàng', 'Nhận từ quỹ Thanh Hóa', 'Nhân viên hoàn ứng', 'Khác'],
  CAN_NV: ['Ứng lương', 'Thưởng', 'Nhân viên hoàn ứng'], CHUYEN: ['Nộp vào ngân hàng', 'Chuyển quỹ Thanh Hóa', 'Rút từ ngân hàng', 'Nhận từ quỹ Thanh Hóa'],
  COT: ['ma', 'ngay', 'loai', 'muc', 'so_tien', 'nv_id', 'nguoi', 'noi_dung', 'so_anh', 'so_theo_so', 'nguoi_ghi', 'luc', 'trang_thai', 'ma_su_kien', 'nhat_ky'] };

function qtDuoc_(nv) { return nv.vai === 'chu' || (!!ntMo_() && coQuyenPB_(nv, 'ke-toan')); }
function qtNV_() { return docBang_('NT1', 'nhan_vien').filter(function (n) { return n.trang_thai !== 'nghi' && n.chuc_vu !== 'Nghỉ việc'; }); }
function qtJ_(s) { try { return JSON.parse(s || '[]'); } catch (e) { return []; } }
/** Giờ xếp trong sổ. Ghi bù cho ngày cũ: ngay trước lần kiểm quỹ cuối của ngày đó; ngày không kiểm (hoặc chỉ có số đầu kỳ) thì cuối ngày. dem: các lần đếm còn hiệu lực, cũ → mới */
function qtK_(ngay, luc, dem) { if (ngay === luc.slice(0, 10)) return luc; var k = ''; dem.slice(1).forEach(function (d) { if (d.ngay === ngay) k = d.luc; }); return k || ngay + 'T23:59:59'; }
/** Toàn sổ theo thứ tự thời gian, kèm số dư sau từng dòng. loai: dem | thu | chi | nop */
function qtSo_() {
  var sk = docBangSheet_('NT5', QTM.TAB).filter(function (r) { return r.ma; }).map(function (r) {
    var ngay = ngayISO_(r.ngay), luc = String(r.luc);
    return { ma: r.ma, l: r.loai, muc: r.muc, tien: soTien_(r.so_tien), ngay: ngay, luc: luc, k: luc, nv: r.nv_id, ai: r.nguoi, nd: r.noi_dung, anh: Number(r.so_anh) || 0, boi: r.nguoi_ghi, huy: r.trang_thai === 'huy', msk: r.ma_su_kien, nk: qtJ_(r.nhat_ky) };
  });
  var ds = sk.filter(function (e) { return e.l === 'dem' && !e.huy; }).sort(function (a, b) { return a.luc < b.luc ? -1 : 1; }); sk.forEach(function (e) { e.k = qtK_(e.ngay, e.luc, ds); });
  docBangSheet_('NT5', NOP.TAB).forEach(function (r) {
    if (r.trang_thai !== 'da_nhan') return; var t = soTien_(r.nhan_tien_mat), luc = ''; if (!t) return;
    qtJ_(r.nhat_ky).forEach(function (x) { if (x.viec === 'hủy') luc = ''; else if (x.viec === 'nhận' && !luc) luc = x.luc; }); luc = String(luc || r.nhan_luc);
    sk.push({ ma: 'nop|' + r.khoa, l: 'nop', muc: 'Người giao nộp', tien: t, ngay: luc.slice(0, 10), luc: luc, k: luc, nv: r.nv_id, ai: r.ten, nd: 'Ngày giao ' + nhanNgay_(ngayISO_(r.ngay)), ng: ngayISO_(r.ngay), anh: 0, boi: r.nhan_boi, huy: false, nk: [] });
  });
  sk.sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : (a.l === 'dem') - (b.l === 'dem'); });
  var ton = null, dem = null, dau = null;
  sk.forEach(function (e) {
    if (e.huy) return;
    if (e.l === 'dem') { e.so = ton; e.lech = ton === null ? null : e.tien - ton; ton = e.tien; dem = e; if (!dau) dau = e; } else if (ton === null) e.ngoai = true; else ton += e.l === 'chi' ? -e.tien : e.tien;
    e.ton = ton;
  });
  return { sk: sk, ton: ton, dem: dem, dau: dau, ds: ds };
}
function qtXem_(nv, p) {
  if (!qtDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var nay = homNay_(), ngay = ngayISO_(p.ngay) || nay, S = qtSo_(), dau = 0, cuoi = 0, T = { thu: 0, chi: 0, lech: 0, moSo: 0 }, th = ngay.slice(0, 7), M = { thu: 0, chi: 0, chuyen_vao: 0, chuyen_ra: 0, lech: 0, loai: {} }; if (ngay > nay) ngay = nay;
  S.sk.forEach(function (e) {
    if (e.huy || e.ngoai) return; if (e.ngay < ngay) dau = e.ton; if (e.ngay <= ngay) cuoi = e.ton;
    if (e.ngay === ngay) { if (e.l === 'dem') { if (e.lech === null) T.moSo += e.tien; else T.lech += e.lech; } else T[e.l === 'chi' ? 'chi' : 'thu'] += e.tien; }
    if (e.ngay.slice(0, 7) !== th) return; if (e.l === 'dem') { M.lech += e.lech || 0; return; }
    var c = QTM.CHUYEN.indexOf(e.muc) >= 0; M[e.l === 'chi' ? (c ? 'chuyen_ra' : 'chi') : (c ? 'chuyen_vao' : 'thu')] += e.tien; if (e.l === 'chi' && !c) M.loai[e.muc] = (M.loai[e.muc] || 0) + e.tien;
  });
  M.loai = Object.keys(M.loai).map(function (m) { return { muc: m, tien: M.loai[m] }; }).sort(function (a, b) { return b.tien - a.tien; });
  return { ok: true, ngay: ngay, nay: nay, ton: S.ton, tu: S.dau ? S.dau.ngay : '', dem: S.dem ? { luc: S.dem.luc, tien: S.dem.tien } : null, dau: dau, cuoi: cuoi, tong: T, thang: M, ds: S.sk.filter(function (e) { return e.ngay === ngay; }).reverse(), chi: QTM.CHI, thu: QTM.THU, can_nv: QTM.CAN_NV, nguoi: qtNV_().map(function (n) { return { id: n.id, ten: vcTen_(n) }; }).sort(function (a, b) { return a.ten < b.ten ? -1 : 1; }) };
}

/* ---------- GHI ---------- */
function qtTim_(cot, x) { var sh = ntTab_(QTM.TAB, QTM.COT), v = sh.getDataRange().getValues(), i = QTM.COT.indexOf(cot); for (var h = v.length - 1; h > 0; h--) if (String(v[h][i]) === x) { var r = {}; QTM.COT.forEach(function (c, j) { r[c] = giaTri_(v[h][j]); }); return { sh: sh, h: h + 1, r: r }; } return { sh: sh, h: v.length + 1, r: null }; }
function qtLuu_(t, r, nk) {
  var ds = qtJ_(r.nhat_ky); ds.push(nk); r.nhat_ky = JSON.stringify(ds.slice(-40)); if (t.h > t.sh.getMaxRows()) t.sh.insertRowsAfter(t.sh.getMaxRows(), 200);
  t.sh.getRange(t.h, 1, 1, QTM.COT.length).setNumberFormat('@').setValues([QTM.COT.map(function (c) { return r[c] == null ? '' : String(r[c]); })]); SpreadsheetApp.flush();
}
function qtMa_(luc) { return 'QT' + luc.replace(/\D/g, '').slice(2) + '-' + Math.floor(100 + Math.random() * 900); }
/** Thu / chi mới, hoặc sửa (p.ma, p.ly_do). p: loai_phieu, ngay, muc, tien, nv_id, nguoi, noi_dung, anh[], ma_su_kien, vuot */
function qtGhi_(nv, p) {
  if (!qtDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var msk = String(p.ma_su_kien || '').slice(0, 40); if (msk.length < 6) throw slLoi_('Mở lại phiếu rồi ghi.'); if (qtTim_('ma_su_kien', msk).r) return { ok: true, lap_lai: true };
    var S = qtSo_(); if (S.ton === null) throw slLoi_('Đếm két và nhập số đầu kỳ trước.');
    var t = p.ma ? qtTim_('ma', String(p.ma)) : null, cu = t && t.r; if (p.ma && (!cu || cu.trang_thai === 'huy' || cu.loai === 'dem')) throw slLoi_('Phiếu này không sửa được.');
    var loai = cu ? cu.loai : p.loai_phieu, ds = loai === 'chi' ? QTM.CHI : loai === 'thu' ? QTM.THU : null; if (!ds) throw slLoi_('Chọn thu hoặc chi.');
    var muc = String(p.muc || ''), tien = ntTien_(p.tien, 'Số tiền'), nd = ntChu_(p.noi_dung, 300), ngay = cu ? ngayISO_(cu.ngay) : ngayISO_(p.ngay), ly = ntChu_(p.ly_do, 300);
    if (ds.indexOf(muc) < 0) throw slLoi_('Chọn loại ' + loai + '.'); if (!tien) throw slLoi_('Nhập số tiền.'); if (nd.length < 3) throw slLoi_('Ghi nội dung.');
    if (!ngay || ngay > homNay_()) throw slLoi_('Ngày chưa đúng.'); if (ngay < S.dau.ngay) throw slLoi_('Sổ bắt đầu từ ' + nhanNgay_(S.dau.ngay) + ', không ghi ngày trước đó.'); if (cu && ly.length < 5) throw slLoi_('Ghi lý do sửa (từ 5 chữ).');
    var ng = p.nv_id ? qtNV_().filter(function (n) { return n.id === p.nv_id; })[0] : null; if (QTM.CAN_NV.indexOf(muc) >= 0 && !ng) throw slLoi_('Chọn nhân viên.'); if (QTM.CAN_NV.indexOf(muc) < 0) ng = null;
    var luc = bayGio_(), lucDau = cu ? String(cu.luc) : luc, truoc = qtK_(ngay, lucDau, S.ds) <= S.dem.k;
    if (loai === 'chi' && !truoc && !p.vuot && S.ton + (cu ? soTien_(cu.so_tien) : 0) < tien) return { ok: false, vuot: true, loi: 'Trong sổ chỉ còn ' + slSo_(S.ton) + ' đ. Bấm lại lần nữa nếu vẫn ghi.' };
    var anh = (Array.isArray(p.anh) ? p.anh : []).slice(0, 3); anh.forEach(function (a) { if (!/^data:image\/jpeg;base64,/.test(a) || a.length > CC.ANH_TOI_DA) throw slLoi_('Ảnh chưa đọc được, chọn lại ảnh.'); });
    var ma = cu ? cu.ma : qtMa_(luc); if (anh.length) { var sa = ntTab_(QTM.ANH, ['khoa', 'ma_su_kien', 'stt', 'luc', 'anh']); anh.forEach(function (a, i) { sa.appendRow([ma, msk, i + 1, luc, a]); }); }
    var r = { ma: ma, ngay: ngay, loai: loai, muc: muc, so_tien: tien, nv_id: ng ? ng.id : '', nguoi: ng ? vcTen_(ng) : ntChu_(p.nguoi, 80), noi_dung: nd, so_anh: anh.length || (cu ? cu.so_anh : 0), so_theo_so: '', nguoi_ghi: cu ? cu.nguoi_ghi : vcTen_(nv), luc: lucDau, trang_thai: 'ok', ma_su_kien: msk, nhat_ky: cu ? cu.nhat_ky : '' };
    var nk = { luc: luc, ai: vcTen_(nv), viec: cu ? 'sửa' : 'ghi', tien: tien, ly: ly }; if (cu) { nk.cu = soTien_(cu.so_tien); if (cu.muc !== muc) nk.muc = cu.muc + ' → ' + muc; if (cu.noi_dung !== nd) nk.nd = cu.noi_dung; if (cu.nguoi !== r.nguoi) nk.nguoi = cu.nguoi; }
    qtLuu_(t || qtTim_('ma', ma), r, nk); nhatKy_(nv.id, cu ? 'sua_quy' : loai + '_quy', 'NT5.' + QTM.TAB, ma, cu ? { tien: nk.cu, muc: cu.muc } : null, { tien: tien, muc: muc });
    return { ok: true, ma: ma, truoc: truoc };
  });
}
/** Đếm két. Lần đầu = số đầu kỳ. p: tien, so (số trong sổ app đang hiện, trống khi mở sổ), ly_do, ma_su_kien */
function qtDem_(nv, p) {
  if (!qtDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var msk = String(p.ma_su_kien || '').slice(0, 40); if (msk.length < 6) throw slLoi_('Mở lại màn rồi ghi.'); if (qtTim_('ma_su_kien', msk).r) return { ok: true, lap_lai: true };
    var S = qtSo_(), tien = ntTien_(p.tien, 'Số đếm được'), ly = ntChu_(p.ly_do, 300), so = p.so === '' || p.so == null ? null : Number(p.so); if (so !== S.ton) throw slLoi_('Sổ vừa đổi số. Tải lại màn rồi đếm.');
    var lech = S.ton === null ? 0 : tien - S.ton; if (lech && ly.length < 5) throw slLoi_((lech < 0 ? 'Thiếu ' : 'Thừa ') + slSo_(Math.abs(lech)) + ' đ. Ghi lý do (từ 5 chữ).');
    var luc = bayGio_(), ma = qtMa_(luc);
    qtLuu_(qtTim_('ma', ma), { ma: ma, ngay: luc.slice(0, 10), loai: 'dem', muc: S.ton === null ? 'Số đầu kỳ' : 'Kiểm quỹ', so_tien: tien, noi_dung: ly, so_anh: 0, so_theo_so: S.ton === null ? '' : S.ton, nguoi_ghi: vcTen_(nv), luc: luc, trang_thai: 'ok', ma_su_kien: msk }, { luc: luc, ai: vcTen_(nv), viec: 'đếm két', tien: tien, ly: ly });
    nhatKy_(nv.id, 'kiem_quy', 'NT5.' + QTM.TAB, ma, S.ton === null ? null : { so: S.ton }, { dem: tien }); return { ok: true, lech: lech };
  });
}
function qtHuy_(nv, p) {
  if (!qtDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var t = qtTim_('ma', String(p.ma || '')), r = t.r, ly = ntChu_(p.ly_do, 300); if (!r || r.trang_thai === 'huy') throw slLoi_('Phiếu này đã hủy hoặc không còn.'); if (ly.length < 5) throw slLoi_('Ghi lý do hủy (từ 5 chữ).');
    r.trang_thai = 'huy'; qtLuu_(t, r, { luc: bayGio_(), ai: vcTen_(nv), viec: 'hủy', ly: ly }); nhatKy_(nv.id, 'huy_quy', 'NT5.' + QTM.TAB, r.ma, { tien: soTien_(r.so_tien) }, null); return { ok: true };
  });
}
function qtAnh_(nv, p) {
  if (!qtDuoc_(nv)) return { ok: false, loi: 'Không có quyền.' };
  var a = docBangSheet_('NT5', QTM.ANH).filter(function (r) { return r.khoa === String(p.ma); }), cuoi = a.length ? a[a.length - 1].ma_su_kien : '';
  return { ok: true, anh: a.filter(function (r) { return r.ma_su_kien === cuoi; }).map(function (r) { return r.anh; }) };
}
