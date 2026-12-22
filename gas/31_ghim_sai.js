/**
 * BÁO GHIM SAI (anh OK 22/12/2026) — cửa hàng ĐÃ có vị trí nhưng ghim nhầm chỗ.
 * NV gửi vị trí đúng + lý do → NT1.toa_do_bao_sai_one "Chờ duyệt", vị trí cũ giữ nguyên.
 * Quản lý duyệt → vị trí mới vào NT1.toa_do_ch_one + gửi sang app cũ. Quản lý tự báo thì áp dụng luôn (như app cũ).
 */
var GS_COT = ['ma', 'luc', 'nv_id', 'nv', 'cua_hang_id', 'cua_hang', 'cu', 'moi', 'lech_m', 'ly_do', 'trang_thai', 'nguoi_duyet', 'luc_duyet', 'cach'];
function gsQL_(nv) { return nv.vai === 'chu' || nv.vai === 'ql'; }
/** {cua_hang_id: 'lat,lng'} đang dùng: ghim trên One đè lên vị trí từ Sheet cũ. */
function toaDoDangDung_() {
  var ra = {}, dung = function (t) { return /-?\d+\.\d+\s*,\s*-?\d+\.\d+/.test(String(t || '')); };
  docBang_('NT1', 'cua_hang').forEach(function (r) { if (dung(r.toa_do)) ra[r.id] = String(r.toa_do); });
  docBangSheet_('NT1', 'toa_do_ch_one').forEach(function (r) { if (dung(r.toa_do)) ra[r.cua_hang_id] = String(r.toa_do); });
  return ra;
}
function toaDoThem_(ch, td, ss, ten) { // gọi khi đang giữ khóa
  var sh = tabMoi_('NT1', 'toa_do_ch_one');
  if (sh.getLastRow() === 0) { sh.appendRow(['cua_hang_id', 'cua_hang', 'toa_do', 'sai_so_m', 'nguoi_ghim', 'luc']); sh.getRange(1, 1, sh.getMaxRows(), 6).setNumberFormat('@'); }
  sh.appendRow([ch.id, ch.sieu_thi, td, ss, ten, bayGio_()]);
  demMoi_('NT1.toa_do_ch_one');
}
/** Gửi vị trí sửa sang app cũ dưới tên quản lý → bên cũ áp dụng luôn. Trả '' nếu xong. */
function gsGuiCu_(nv, tenCH, td, cach, lyDo) {
  var b = { loai: 'toa_do', kieu: 'bao_sai', tenCH: tenCH, toaDo: td, nv: vcTen_(nv), nvLog: vcTen_(nv), cach: cach === 'gps' ? 'gps' : 'link', lyDo: lyDo };
  var kq = hdcPost_(b);
  if (kq.chuaGhim) return vcGhimCu_(nv, tenCH, td, cach === 'gps' ? 'gps' : 'dan_link', '');
  if (kq.ok) return kq.apDung ? '' : 'bên app cũ còn chờ duyệt trên Sheet';
  return /trùng vị trí/.test(String(kq.msg || '')) ? '' : String(kq.msg || 'chưa ghi được sang app cũ').slice(0, 200);
}
function ghimSai_(nv, p) {
  if (!coQuyenPB_(nv, 'kinh-doanh') && !coQuyenPB_(nv, 'giao-van')) return { ok: false, loi: 'Không có quyền.' };
  var lyDo = String(p.ly_do || '').trim().slice(0, 300), lat = Number(p.lat), lng = Number(p.lng), ss = Math.round(Number(p.sai_so) || 0);
  if (lyDo.length < 5) return { ok: false, loi: 'Ghi lý do ghim cũ sai (ít nhất 5 chữ).' };
  if (p.link) { var tl = toaDoTuLink_(p.link); if (!tl) return { ok: false, loi: 'Không đọc được toạ độ từ link. Mở Google Maps, nhấn giữ đúng cửa hàng rồi dán dãy số toạ độ.' }; lat = tl.lat; lng = tl.lng; ss = 0; }
  if (!isFinite(lat) || !isFinite(lng) || !lat) return { ok: false, loi: 'Thiếu vị trí.' };
  if (ss > 100) return { ok: false, loi: 'GPS còn sai số ±' + ss + ' m — ra chỗ thoáng, đợi GPS ổn rồi gửi lại.' };
  var ch = docBang_('NT1', 'cua_hang').filter(function (r) { return r.id === p.cua_hang_id; })[0]; if (!ch) return { ok: false, loi: 'Không thấy cửa hàng.' };
  var td = lat.toFixed(6) + ',' + lng.toFixed(6), ql = gsQL_(nv), ten = vcTen_(nv), cu, lech;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    cu = toaDoDangDung_()[ch.id]; if (!cu) return { ok: false, loi: 'Cửa hàng chưa có vị trí — bấm Ghim vị trí.' };
    var c = cu.split(',').map(Number); lech = ccKhoang_(c[0], c[1], lat, lng);
    if (lech < 10) return { ok: false, loi: 'Vị trí gửi lên trùng chỗ đang ghim (lệch ' + lech + ' m).' };
    if (docBangSheet_('NT1', 'toa_do_bao_sai_one').some(function (r) { return r.cua_hang_id === ch.id && r.trang_thai === 'Chờ duyệt'; })) {
      if (!ql) return { ok: false, loi: 'Cửa hàng này đã có người báo ghim sai, đang chờ quản lý duyệt.' };
      return { ok: false, loi: 'Cửa hàng này đang có báo ghim sai chờ duyệt — duyệt hoặc từ chối ở màn Bản đồ trước.' };
    }
    var sh = tabMoi_('NT1', 'toa_do_bao_sai_one');
    if (sh.getLastRow() === 0) { sh.appendRow(GS_COT); sh.getRange(1, 1, sh.getMaxRows(), GS_COT.length).setNumberFormat('@'); }
    var ma = 'GS' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    sh.appendRow([ma, bayGio_(), nv.id, ten, ch.id, ch.sieu_thi, cu, td, String(lech), lyDo, ql ? 'Duyệt' : 'Chờ duyệt', ql ? ten : '', ql ? bayGio_() : '', p.link ? 'link' : 'gps']);
    if (ql) toaDoThem_(ch, td, ss, ten);
  } finally { lock.releaseLock(); }
  if (ql) return { ok: true, ap_dung: true, toa_do: td, loi_cu: gsGuiCu_(nv, ch.sieu_thi, td, p.link ? 'link' : 'gps', lyDo) };
  try {
    var qls = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.vai === 'ql' && x.trang_thai !== 'nghi' && (coQuyenPB_(x, 'kinh-doanh') || coQuyenPB_(x, 'giao-van')); });
    if (qls.length) tbThem_(ten, '📍 Báo ghim sai: ' + ch.sieu_thi, 'Lệch ' + lech + ' m. Lý do: ' + lyDo + '\n→ Duyệt ở mục Bản đồ cửa hàng.', 'nv', qls.map(function (x) { return x.id; }), qls.map(vcTen_).join(', '), 'ban_do');
  } catch (e) {} // thông báo lỗi không làm mất lượt báo đã ghi
  return { ok: true, cho_duyet: true, lech: lech };
}
function ghimSaiDs_(nv) {
  if (!gsQL_(nv)) return { ok: true, ds: [] };
  return { ok: true, ds: docBangSheet_('NT1', 'toa_do_bao_sai_one').filter(function (r) { return r.trang_thai === 'Chờ duyệt'; }).map(function (r) {
    return { ma: r.ma, luc: String(r.luc).replace('T', ' ').slice(0, 16), nv: r.nv, cua_hang: r.cua_hang, cu: r.cu, moi: r.moi, lech: r.lech_m, ly_do: r.ly_do }; }) };
}
function ghimSaiDuyet_(nv, p) {
  if (!gsQL_(nv)) return { ok: false, loi: 'Chỉ quản lý duyệt được.' };
  if (['Duyệt', 'Từ chối'].indexOf(p.trang_thai) < 0) return { ok: false, loi: 'Trạng thái sai.' };
  var d, lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ds = docBangSheet_('NT1', 'toa_do_bao_sai_one'), i = -1; ds.forEach(function (r, k) { if (r.ma === p.ma) i = k; });
    if (i < 0) return { ok: false, loi: 'Không thấy lượt báo.' };
    d = ds[i]; if (d.trang_thai !== 'Chờ duyệt') return { ok: false, loi: 'Lượt này đã xử lý: ' + d.trang_thai + '.' };
    if (p.trang_thai === 'Duyệt') toaDoThem_({ id: d.cua_hang_id, sieu_thi: d.cua_hang }, d.moi, '', d.nv);
    tabMoi_('NT1', 'toa_do_bao_sai_one').getRange(i + 2, GS_COT.indexOf('trang_thai') + 1, 1, 3).setValues([[p.trang_thai, vcTen_(nv), bayGio_()]]);
  } finally { lock.releaseLock(); }
  try { if (d.nv_id !== nv.id) tbThem_(vcTen_(nv), (p.trang_thai === 'Duyệt' ? '✅ Đã sửa vị trí: ' : '↩️ Không sửa vị trí: ') + d.cua_hang, 'Báo ghim sai của bạn đã được xử lý.', 'nv', [d.nv_id], d.nv); } catch (e) {}
  return { ok: true, loi_cu: p.trang_thai === 'Duyệt' ? gsGuiCu_(nv, d.cua_hang, d.moi, d.cach, d.ly_do) : '' };
}
