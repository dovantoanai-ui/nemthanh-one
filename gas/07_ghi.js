/**
 * GHI dữ liệu nhập trên One — CHỈ vào bảng riêng "<...>_one" trong sổ mới (bảng đồng bộ từ hệ cũ bị ghi đè mỗi lượt nên không ghi vào đó).
 * Không ghi Sheet cũ. Mỗi lần ghi/sửa: khóa, kiểm quyền + dữ liệu, ghi nhật ký NT8.
 */
var GHI = {
  viec_one: { so: 'NT7', tab: 'viec_one', pb: ['dieu-hanh'], vai: ['chu', 'ql'], tienTo: 'VO',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'khoi', 'bo_phan', 'nguoi_nhan', 'viec', 'bat_dau', 'han', 'trang_thai', 'uu_tien', 'nguon', 'ghi_chu', 'sua_luc', 'sua_boi'],
    nhap: { viec: 'chu', nguoi_nhan: 'chu', han: 'ngay', uu_tien: ['Thường', 'Gấp'], ghi_chu: 'chu?', bo_phan: 'chu?' },
    sua: { trang_thai: ['Chờ nhận', 'Đang làm', 'Hoàn thành', 'Đã hủy'], han: 'ngay', ghi_chu: 'chu?', nguoi_nhan: 'chu' },
    mac_dinh: { trang_thai: 'Chờ nhận', nguon: 'one', uu_tien: 'Thường' } },
  quyet_de_xuat: { so: 'NT7', tab: 'quyet_de_xuat_one', pb: ['dieu-hanh'], vai: ['chu'], tienTo: 'QD',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'de_xuat_ma', 'quyet', 'ghi_chu'],
    nhap: { de_xuat_ma: 'chu', quyet: ['Duyệt', 'Không duyệt', 'Hoãn'], ghi_chu: 'chu?' } },
  phieu_kho_one: { so: 'NT4', tab: 'phieu_kho_one', pb: ['kho'], vai: ['chu', 'ql', 'nv'], tienTo: 'PK',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'kho', 'ngay', 'loai', 'san_pham', 'so_luong', 'nguoi_lien_quan', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { kho: ['Hà Nội', 'Thanh Hóa'], ngay: 'ngay', loai: ['Nhập kho', 'Xuất giao', 'Nhận về', 'Gửi Hà Nội', 'Bán lẻ', 'Tặng', 'Hủy'],
            san_pham: 'sp', so_luong: 'so', nguoi_lien_quan: 'chu?', ghi_chu: 'chu?' },
    sua: { trang_thai: ['Hiệu lực', 'Đã hủy'], ghi_chu: 'chu?' },
    mac_dinh: { trang_thai: 'Hiệu lực' } }
};

function coQuyenGhi_(nv, g) {
  if (g.vai.indexOf(nv.vai || 'nv') < 0) return false;
  return nv.vai === 'chu' || dsPB_(nv).some(function (p) { return g.pb.indexOf(p) >= 0; });
}

/** Kiểm 1 giá trị theo luật: 'chu' bắt buộc · 'chu?' tùy · 'ngay' · 'so' >0 · 'sp' tên SP có trong danh mục · [..] chọn 1. */
function kiemGT_(ten, luat, v) {
  v = v == null ? '' : String(v).trim();
  if (Array.isArray(luat)) { if (luat.indexOf(v) < 0) throw new Error('"' + ten + '" phải là: ' + luat.join(' / ')); return v; }
  if (luat === 'chu?') return v.slice(0, 500);
  if (!v) throw new Error('Thiếu "' + ten + '"');
  if (luat === 'chu') return v.slice(0, 500);
  if (luat === 'ngay') { var d = ngayISO_(v); if (!d) throw new Error('"' + ten + '" phải là ngày'); return d; }
  if (luat === 'so') { var n = Number(v.replace(',', '.')); if (!(n > 0) || n > 1e7) throw new Error('"' + ten + '" phải là số > 0'); return n; }
  if (luat === 'sp') { if (dsSanPham_().indexOf(v) < 0) throw new Error('Sản phẩm "' + v + '" không có trong danh mục'); return v; }
  return v;
}

function dsSanPham_() {
  return docBang_('NT1', 'san_pham').map(function (r) { return String(r.ten_san_pham || r.ten_misa || '').trim(); }).filter(String);
}
/** Danh sách cho ô chọn (SP từ MasterData, người từ nhân viên). */
function dsChon_() {
  var dem = demLay_('ds_chon|' + demBan_('NT1.san_pham') + '|' + demBan_('NT1.nhan_vien')); if (dem) return dem;
  var kq = { ok: true, san_pham: dsSanPham_(),
    nguoi: docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi'; }).map(function (x) { return x.ten_goi || x.ten; }).sort() };
  demGhi_('ds_chon|' + demBan_('NT1.san_pham') + '|' + demBan_('NT1.nhan_vien'), kq, 21600);
  return kq;
}

function ghiMoi_(nv, p) {
  var g = GHI[p.bang]; if (!g) return { ok: false, loi: 'Bảng không ghi được: ' + p.bang };
  if (!coQuyenGhi_(nv, g)) return { ok: false, loi: 'Không có quyền ghi bảng này.' };
  var o = {}, d = p.dong || {};
  try { Object.keys(g.nhap).forEach(function (k) { o[k] = kiemGT_(k, g.nhap[k], d[k]); }); }
  catch (e) { return { ok: false, loi: e.message }; }
  Object.keys(g.mac_dinh || {}).forEach(function (k) { if (o[k] === '' || o[k] == null) o[k] = g.mac_dinh[k]; });
  if (p.bang === 'quyet_de_xuat' && !docBang_('NT7', 'de_xuat').some(function (r) { return r.ma === o.de_xuat_ma; })) return { ok: false, loi: 'Không thấy đề xuất ' + o.de_xuat_ma };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = tabMoi_(g.so, g.tab);
    if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, g.cot.length).setValues([g.cot]); sh.setFrozenRows(1); }
    // chống ghi trùng khi bấm 2 lần: cùng người + cùng nội dung trong 60 giây
    var khoaTrung = nv.id + '|' + p.bang + '|' + JSON.stringify(o);
    var c = CacheService.getScriptCache(), kt = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoaTrung));
    if (c.get('trung|' + kt)) return { ok: false, loi: 'Vừa ghi y hệt dòng này rồi (chống bấm 2 lần).' };
    o.ma = g.tienTo + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMdd') + '-' + Utilities.getUuid().slice(0, 4);
    o.tao_luc = bayGio_(); o.nguoi_tao = nv.ten_goi || nv.ten;
    var dong = g.cot.map(function (k) { return o[k] == null ? '' : String(o[k]); });
    var r = sh.getLastRow() + 1;
    sh.getRange(r, 1, 1, dong.length).setNumberFormat('@').setValues([dong]);
    c.put('trung|' + kt, '1', 60);
    demMoi_(g.so + '.' + g.tab);
    nhatKy_(nv.id, 'ghi_' + p.bang, g.so + '.' + g.tab, o.ma, null, o);
    return { ok: true, ma: o.ma, dong: o };
  } finally { lock.releaseLock(); }
}

function suaDong_(nv, p) {
  var g = GHI[p.bang]; if (!g || !g.sua) return { ok: false, loi: 'Bảng không sửa được.' };
  if (!coQuyenGhi_(nv, g)) return { ok: false, loi: 'Không có quyền.' };
  var moi = {};
  try { Object.keys(p.moi || {}).forEach(function (k) { if (!g.sua[k]) throw new Error('Không sửa được cột ' + k); moi[k] = kiemGT_(k, g.sua[k], p.moi[k]); }); }
  catch (e) { return { ok: false, loi: e.message }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = soMoi_(g.so).getSheetByName(g.tab); if (!sh) return { ok: false, loi: 'Chưa có dữ liệu.' };
    var v = sh.getDataRange().getValues(), h = v[0], iMa = h.indexOf('ma');
    for (var r = 1; r < v.length; r++) {
      if (String(v[r][iMa]) !== String(p.ma)) continue;
      var cu = {}; h.forEach(function (k, i) { cu[k] = v[r][i]; });
      if (nv.vai === 'nv' && cu.nguoi_tao !== (nv.ten_goi || nv.ten)) return { ok: false, loi: 'Chỉ sửa được dòng mình tạo.' };
      Object.keys(moi).forEach(function (k) { var i = h.indexOf(k); if (i >= 0) v[r][i] = String(moi[k]); });
      var iL = h.indexOf('sua_luc'), iB = h.indexOf('sua_boi');
      if (iL >= 0) v[r][iL] = bayGio_(); if (iB >= 0) v[r][iB] = nv.ten_goi || nv.ten;
      sh.getRange(r + 1, 1, 1, h.length).setNumberFormat('@').setValues([v[r].map(String)]);
      demMoi_(g.so + '.' + g.tab);
      nhatKy_(nv.id, 'sua_' + p.bang, g.so + '.' + g.tab, p.ma, cu, moi);
      return { ok: true };
    }
    return { ok: false, loi: 'Không thấy mã ' + p.ma };
  } finally { lock.releaseLock(); }
}
