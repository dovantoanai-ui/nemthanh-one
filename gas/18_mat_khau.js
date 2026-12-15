/**
 * QUẢN LÝ MẬT KHẨU (PIN) — anh giao 15/12/2026. Chỉ Chủ (route nằm sau khối "chỉ Chủ" ở 09_web).
 * Tạo PIN ngẫu nhiên 4 số cho từng người / nhiều người; PIN rõ CHỈ trả về 1 lần cho màn hình của anh, không lưu ở đâu (Sheet chỉ giữ mã băm).
 * Người dùng tự đổi PIN bất cứ lúc nào (Đổi PIN), không cần duyệt.
 */
function mkDs_() {
  var nd = {}; docND_().forEach(function (x) { nd[x.nv_id] = x; });
  var ds = docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc'; }).map(function (x) {
    var r = nd[x.id] || {};
    return { id: x.id, ten: x.ten || x.ten_goi, chuc_vu: x.chuc_vu, vai: x.vai, co_pin: !!r.pin_bam, doi_luc: String(r.doi_luc || '').replace('T', ' ').slice(0, 16),
      tu_doi: String(r.tu_doi) === 'true', khoa: !!(r.khoa_den && Number(r.khoa_den) > Date.now()), dn_cuoi: String(r.dang_nhap_cuoi || '').replace('T', ' ').slice(0, 16) };
  }).sort(function (a, b) { return String(a.ten).localeCompare(String(b.ten), 'vi'); });
  return { ok: true, ds: ds };
}
function mkPinNgauNhien_() {
  for (;;) {
    var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now());
    var s = ''; for (var i = 0; s.length < 4; i++) s += String(((b[i] % 256) + 256) % 10);
    if (!/^(\d)\1{3}$/.test(s) && '0123456789 9876543210'.indexOf(s) < 0) return s; // bỏ 1111, 1234, 4321…
  }
}
function mkTao_(ids, ai) {
  ids = [].concat(ids || []).filter(String); if (!ids.length) return { ok: false, loi: 'Chưa chọn người.' };
  var nvs = {}; docBang_('NT1', 'nhan_vien').forEach(function (x) { nvs[x.id] = x; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ds = docND_(), kq = [], luc = bayGio_();
    ids.forEach(function (id) {
      if (!nvs[id]) return;
      var r = ds.filter(function (x) { return x.nv_id === id; })[0]; if (!r) { r = { nv_id: id }; ds.push(r); }
      var pin = mkPinNgauNhien_();
      r.muoi = Utilities.getUuid(); r.pin_bam = bamPin_(pin, r.muoi); r.doi_luc = luc; r.phai_doi = false; r.sai_lien = 0; r.khoa_den = ''; r.tu_doi = '';
      kq.push({ id: id, ten: nvs[id].ten || nvs[id].ten_goi, chuc_vu: nvs[id].chuc_vu, pin: pin });
    });
    ghiND_(ds);
    nhatKy_(ai, 'tao_pin_ngau_nhien', 'NT8.nguoi_dung', kq.map(function (x) { return x.id; }).join(','), null, null);
    return { ok: true, ds: kq };
  } finally { lock.releaseLock(); }
}
