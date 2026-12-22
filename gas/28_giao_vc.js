/**
 * VẬN ĐƠN HÔM NAY + "ĐÃ GIAO" + ghim vị trí về hệ cũ (V-261222-06 đợt 1; anh 22/12/2026: "bổ sung nốt chức năng còn thiếu rồi khóa" + "OK code").
 * Đọc / ghi qua ĐÚNG cửa app giao hàng cũ đang dùng (GET loai=don_giao · POST vandon_status, toa_do). Không ghi thẳng Sheet cũ, không sửa code hệ cũ.
 */
var VC_TT = ['Da giao', 'Khong giao', 'Chua giao'];

function vcGet_(q) {
  try {
    var r = UrlFetchApp.fetch(ONE.VDS_WEB + '?' + q, { muteHttpExceptions: true, followRedirects: true });
    return JSON.parse(r.getContentText());
  } catch (e) { return { ok: false, msg: 'Không đọc được vận đơn từ app cũ, thử lại sau ít phút.' }; }
}
function vcTen_(nv) { return nv.ten_goi || nv.ten; }

/** Trạng thái giao hôm nay: bảng chép từ hệ cũ (chậm ≤ 10 phút), rồi đè bằng lượt bấm trên One. Khóa: nv|cửa hàng. */
function vcTrangThai_(ngay) {
  var ra = {};
  var them = function (nv, ch, tt) { ra[bo_dau_(nv) + '|' + bo_dau_(ch)] = tt; };
  docBang_('NT3', 'trang_thai_giao').forEach(function (r) { if (ngayISO_(r.ngay) === ngay) them(r.nv, r.cua_hang, r.trang_thai); });
  docBangSheet_('NT3', 'giao_tt_one').forEach(function (r) { if (ngayISO_(r.ngay) === ngay) them(r.nv, r.cua_hang, r.trang_thai); });
  return ra;
}

function vdHomNay_(nv, p) {
  if (!coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var tatCa = !!p.tat_ca && (nv.vai === 'chu' || nv.vai === 'ql');
  var k = vcGet_('loai=don_giao&nv=' + encodeURIComponent(tatCa ? 'all' : vcTen_(nv)) + (p.moi ? '&refresh=1' : ''));
  if (!k.ok) return { ok: false, loi: k.msg || 'App cũ báo lỗi.' };
  var tt = vcTrangThai_(homNay_()), ds = [], viTri = {};
  (k.rows || []).forEach(function (r) {
    var khoa = bo_dau_(r.nvGiao) + '|' + bo_dau_(r.tenCH), x = viTri[khoa];
    if (x === undefined) {
      x = viTri[khoa] = ds.length;
      ds.push({ cua_hang: r.tenCH, nv: r.nvGiao, quan: r.quan || '', dia_chi: r.diaChi || '', ghi_chu_ch: r.ghiChuCH || '', map: r.mapUrl || '',
        gap: r.loaiGiao === 'gap', tt: tt[khoa] || 'Chua giao', sp: [] });
    }
    ds[x].gap = ds[x].gap || r.loaiGiao === 'gap';
    ds[x].sp.push({ sp: r.sanPham, sl: r.soLuong, ghi_chu: r.ghiChuSP || '', don: r.lyDo === 'order' });
  });
  return { ok: true, ngay: homNay_(), ds: ds };
}

function vdTrangThaiGhi_(nv, p) {
  if (!coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var ch = String(p.cua_hang || '').trim(), tt = String(p.tt || ''), quanLy = nv.vai === 'chu' || nv.vai === 'ql';
  if (!ch || VC_TT.indexOf(tt) < 0) return { ok: false, loi: 'Thiếu cửa hàng hoặc trạng thái.' };
  var ten = quanLy && p.nv ? String(p.nv).trim() : vcTen_(nv);
  if (!ten) return { ok: false, loi: 'Dòng này chưa có NV giao.' };
  var ngay = homNay_(), kq = hdcPost_({ loai: 'vandon_status', ngay: ngay, nv: ten, tenCH: ch, trangThai: tt });
  if (!kq.ok) return { ok: false, loi: 'Chưa ghi được sang app cũ: ' + (kq.msg || '') + '. Bấm lại.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = tabMoi_('NT3', 'giao_tt_one');
    if (sh.getLastRow() === 0) { sh.appendRow(['ngay', 'nv', 'cua_hang', 'trang_thai', 'luc', 'nguoi_bam']); sh.getRange(1, 1, sh.getMaxRows(), 6).setNumberFormat('@'); }
    sh.appendRow([ngay, ten, ch, tt, bayGio_(), vcTen_(nv)]); // thêm dòng, dòng sau đè dòng trước khi đọc
    demMoi_('NT3.giao_tt_one');
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/** Ghim xong trên One → gửi sang danh mục cũ. Hệ cũ không ghi đè vị trí đã có. */
function vcGhimCu_(nv, tenCH, toaDo, cach, saiSo) {
  var kq = hdcPost_({ loai: 'toa_do', tenCH: tenCH, toaDo: toaDo, nv: vcTen_(nv), nvLog: vcTen_(nv), cach: cach, saiSo: saiSo });
  return kq.ok ? '' : String(kq.msg || 'chưa ghi được sang app cũ').slice(0, 250);
}
