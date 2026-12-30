/**
 * THAO TÁC THAY NHÂN VIÊN (anh OK code 26/12/2026, V-261226-21): Chủ xem thay mặc định CHỈ XEM; bấm "Cho thao tác" thì ghi được ONE.THAO_TAC_PHUT phút.
 * Ghi vào SỔ THẬT, dưới tên nhân viên. Mỗi lệnh thêm 1 dòng NT8.nhat_ky (viec 'thao_tac_thay', ai = Chủ) → danh sách "Vừa thử".
 * Lệnh ghi mới của app phải thêm vào danh sách chặn ở 09_web.js; muốn cho thử thì thêm cả vào THAY.MO. Có chặn mà không có trong MO = luôn khóa: PIN, chấm công, tiền, thưởng trừ, thông báo, duyệt thay, danh mục.
 */
var THAY = {
  MO: ['ghi', 'sua', 'hd_anh', 'hd_gui', 'don_gui', 'don_len', 'gt_gui', 'ch_moi_gui', 'ch_note_ghi', 'chdm_gui', 'ghim_toa_do', 'ghim_sai', 'vd_trang_thai', 'vd_hoan', 'vd_hoan_xong', 'nv_cu_bam',
    'bc_gui', 'bc_ky_gui', 'viec_cu_sua', 'viec_sua_nhieu', 'td_gui', 'gtr_ghi', 'gtr_lai', 'dl_ghi', 'dl_sua', 'kh_ghi', 'kh_huy', 'kng_kiem', 'sg_gui', 'sg_gui_huy', 'sg_nhan', 'sg_nhap', 'sg_ban', 'sg_ban_huy', 'sg_kiem', 'sg_ch', 'sg_a_gui', 'sg_a_huy'],
  KHOA_BANG: ['so_quy_one', 'thu_tien_ch_one', 'de_xuat_chi_one'], XEM: 60
};
var _thayMat = false; // true trong lúc chạy lệnh thay: tbThem_ không gửi
function thayMo_(p) { return THAY.MO.indexOf(p.loai) >= 0 && !((p.loai === 'ghi' || p.loai === 'sua') && THAY.KHOA_BANG.indexOf(p.bang) >= 0) && !(p.loai === 'dl_sua' && p.viec === 'thu'); }
function thayGhi_(nv, p) {
  if (!(nv._ghi_den > Date.now())) return { ok: false, loi: 'Đang chỉ xem. Bấm "Cho thao tác" để thử, hoặc "Về tài khoản tôi".' };
  if (!thayMo_(p)) return { ok: false, loi: 'Phần này vẫn khóa khi dùng như nhân viên (PIN, chấm công, tiền, thưởng trừ, thông báo, duyệt).' };
  var k; _thayMat = true;
  try { k = chayLenh_(nv, p); } catch (e) { k = { ok: false, loi: String(e && e.message || e) }; } finally { _thayMat = false; }
  var gon = JSON.stringify(p, function (c, v) { return c === 'token' || c === 'b64' || c === 'anh' ? undefined : typeof v === 'string' ? v.slice(0, 80) : v; }).slice(0, 600);
  try { nhatKy_(nv._xem_thay, 'thao_tac_thay', p.bang || p.loai, String(k.ma || (k.phieu && k.phieu.ma) || (k.don && k.don.ma) || [].concat(p.ma || [])[0] || ''), null, { nv: vcTen_(nv), loai: p.loai, viec: p.viec, ok: !!k.ok, loi: k.ok ? undefined : String(k.loi || '').slice(0, 120), gui: gon }); }
  catch (e) { k.nhat_ky_loi = true; }
  return k;
}
/** "Vừa thử": các thao tác thay gần đây của chính Chủ. */
function thayDs_(nv) {
  var chu = nv._xem_thay || (nv.vai === 'chu' ? nv.id : ''); if (!chu) return { ok: false, loi: 'Không có quyền.' };
  var sh = tabMoi_('NT8', 'nhat_ky'), cuoi = sh.getLastRow(), dau = Math.max(2, cuoi - 1999); if (cuoi < 2) return { ok: true, ds: [] };
  return { ok: true, ds: sh.getRange(dau, 1, cuoi - dau + 1, 7).getValues().filter(function (r) { return r[2] === 'thao_tac_thay' && r[1] === chu; }).slice(-THAY.XEM).reverse().map(function (r) {
    var m = {}; try { m = JSON.parse(r[6]) || {}; } catch (e) {} var l = r[0] instanceof Date ? Utilities.formatDate(r[0], ONE_TZ_(), "yyyy-MM-dd'T'HH:mm:ss") : String(r[0]);
    return { luc: l.slice(0, 16), nv: m.nv || '', bang: String(r[3]), loai: m.loai || '', viec: m.viec || '', ma: String(r[4]), ok: m.ok !== false, loi: m.loi || '' }; }) };
}
