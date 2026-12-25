/**
 * ẢNH SỔ QUỸ TRONG CHỐT NGÀY (V-261223-28, anh OK code 23/12/2026). Chỉ Giám đốc.
 * Anh chụp trang sổ quỹ → One lưu ảnh → lịch 22:15 của chat Kiểm soát hóa đơn bán đọc, ghi số từng người → ô "Tiền nộp về" so với Phải nộp.
 *  - NT5.so_quy_anh_one: One ghi, 1 ảnh 1 dòng, bỏ ảnh = trang_thai 'huy' (không xóa file). Lịch đọc đổi cho_doc → da_doc | khong_doc_duoc.
 *  - NT5.so_quy_doc_one: LỊCH ĐỌC ghi, One chỉ đọc. ngay = ngày chứng từ trên sổ (1 ảnh có thể gồm nhiều ngày).
 *  - Dòng đọc mà mọi ảnh nguồn (ma_anh, cách nhau dấu phẩy) đã bỏ thì không tính.
 *  - Không ghi MISA, không sửa vận đơn, không đụng QuyTienMat; có cả Nộp tiền lẫn sổ quỹ thì so riêng, không cộng dồn.
 */
var SQ = { ANH: 'so_quy_anh_one', DOC: 'so_quy_doc_one', FOLDER: '1Jfckvv2cWSOdsYAyWfNq_RIlnERmxrUq', // Drive riêng tư, dưới 02_ke_toan_tai_chinh
  CHO_LECH: 3000, // lệch tới 3.000 đ vẫn khớp: sổ ghi chẵn nghìn, VAT lẻ (anh 25/12/2026)
  COT: ['ma', 'ngay', 'stt', 'file_id', 'gui_boi', 'luc', 'trang_thai', 'ghi_chu', 'luc_doc'] };

/** { anh: [ảnh gửi cho ngày này], nguoi: {id: {ten, tien, ck, chac, gc}}, co: sổ có ghi ngày này } */
function sqNgay_(ngay) {
  var huy = {}, anh = [], nguoi = {}, co = false, ai = null;
  docBangSheet_('NT5', SQ.ANH).forEach(function (r) { if (!r.ma) return; if (r.trang_thai === 'huy') { huy[r.ma] = 1; return; } if (ngayISO_(r.ngay) === ngay) anh.push({ ma: String(r.ma), luc: String(r.luc), tt: r.trang_thai, gc: String(r.ghi_chu || '') }); });
  docBangSheet_('NT5', SQ.DOC).forEach(function (r) {
    if (ngayISO_(r.ngay) !== ngay || r.tien === '' || r.tien == null) return;
    var nguon = String(r.ma_anh || '').split(',').map(function (x) { return x.trim(); }).filter(String); if (nguon.length && nguon.every(function (m) { return huy[m]; })) return;
    ai = ai || ntAi_(ngay); var n = r.nv_id && String(r.nv_id).indexOf('ten:') !== 0 ? { id: String(r.nv_id), ten: String(r.ten || r.nv_id) } : ai(r.ten);
    co = true; nguoi[n.id] = { ten: n.ten, tien: soTien_(r.tien), ck: soTien_(r.chuyen_khoan), chac: String(r.chac) === '1', gc: String(r.ghi_chu || '') }; // 1 người ghi 2 dòng: dòng sau thắng
  });
  return { anh: anh, nguoi: nguoi, co: co };
}
/** So 1 người. tt: '' (chưa gửi ảnh) | cho | loi (ảnh không đọc được) | khong (sổ không có ngày này) | nghi (đọc chưa chắc) | khop | lech */
function sqSo_(k, sq) {
  var x = sq.nguoi[k.id], co = function (t) { return sq.anh.some(function (a) { return a.tt === t; }); };
  if (!x) { if (co('cho_doc')) return { tt: 'cho' }; if (co('khong_doc_duoc')) return { tt: 'loi' }; if (!sq.co) return { tt: sq.anh.length ? 'khong' : '' }; x = { tien: 0, ck: 0, chac: true, gc: '' }; }
  var lech = x.tien - k.phai; return { tt: !x.chac ? 'nghi' : Math.abs(lech) > SQ.CHO_LECH ? 'lech' : 'khop', tien: x.tien, ck: x.ck, lech: lech, gc: x.gc };
}
function sqTim_(ma) { var sh = ntTab_(SQ.ANH, SQ.COT), v = sh.getDataRange().getValues(); for (var h = v.length - 1; h > 0; h--) if (String(v[h][0]) === ma) { var r = {}; SQ.COT.forEach(function (c, i) { r[c] = giaTri_(v[h][i]); }); return { sh: sh, h: h + 1, r: r, v: v }; } return { sh: sh, h: 0, r: null, v: v }; }
/** Gửi 1 ảnh (app gửi lần lượt từng ảnh). p: ngay, ma (app sinh, gửi lại không ghi đôi), tep {mime, b64} */
function sqGui_(nv, p) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Không có quyền.' };
  try {
    var ngay = ntNgay_(p.ngay), ma = String(p.ma || ''), t = p.tep || {}; if (!/^SQ[a-z0-9]{8,30}$/.test(ma)) throw slLoi_('Mở lại màn rồi gửi.'); if (!/^image\/(jpeg|png|webp)$/.test(t.mime || '')) throw slLoi_('Chỉ nhận ảnh.');
    if (sqTim_(ma).r) return { ok: true, lap_lai: true };
    var b = Utilities.base64Decode(String(t.b64 || '')); if (!b.length || b.length > BC.TEP_TOI_DA) throw slLoi_('Ảnh rỗng hoặc quá 8 MB.');
    var f = DriveApp.getFolderById(SQ.FOLDER).createFile(Utilities.newBlob(b, t.mime, 'So quy HN ' + ngay + ' ' + ma + '.' + t.mime.slice(6).replace('jpeg', 'jpg'))); // lưu file ngoài khóa để không chặn người khác ghi
    return dlKhoa_(function () {
      var x = sqTim_(ma); if (x.r) { f.setTrashed(true); return { ok: true, lap_lai: true }; }
      var stt = x.v.filter(function (r, i) { return i && ngayISO_(r[1]) === ngay; }).length + 1; x.sh.appendRow([ma, ngay, String(stt), f.getId(), vcTen_(nv), bayGio_(), 'cho_doc', '', '']); SpreadsheetApp.flush();
      nhatKy_(nv.id, 'gui_anh_so_quy', 'NT5.' + SQ.ANH, ma, null, { ngay: ngay }); return { ok: true };
    });
  } catch (e) { if (e.sl) return { ok: false, loi: e.message }; throw e; }
}
/** Bỏ ảnh gửi nhầm: đánh dấu, file vẫn còn. */
function sqBo_(nv, p) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Không có quyền.' };
  return dlKhoa_(function () {
    var x = sqTim_(String(p.ma || '')), r = x.r; if (!r) throw slLoi_('Không thấy ảnh này.'); if (r.trang_thai === 'huy') return { ok: true, lap_lai: true };
    var cu = r.trang_thai; x.sh.getRange(x.h, 7, 1, 2).setNumberFormat('@').setValues([['huy', [String(r.ghi_chu || ''), 'bỏ ' + bayGio_() + ' ' + vcTen_(nv)].filter(String).join(' · ')]]); SpreadsheetApp.flush();
    nhatKy_(nv.id, 'bo_anh_so_quy', 'NT5.' + SQ.ANH, r.ma, { trang_thai: cu }, { trang_thai: 'huy' }); return { ok: true };
  });
}
function sqAnh_(nv, p) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Không có quyền.' };
  var r = docBangSheet_('NT5', SQ.ANH).filter(function (x) { return x.ma && x.ma === String(p.id || ''); })[0]; if (!r) return { ok: false, loi: 'Không thấy ảnh này.' };
  var b = DriveApp.getFileById(r.file_id).getBlob(); return { ok: true, ten: b.getName(), mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
}
