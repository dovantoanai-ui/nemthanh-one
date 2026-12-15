/**
 * CỬA HÀNG THIẾU MÃ (anh giao 15/12/2026) — để sale biết chào bổ sung. Cách tính GIỐNG app Sale cũ (van-don-sale 11_sale_api _layChaoMaTagTinh_):
 *  - Mã "đã vào" cửa hàng = mọi sản phẩm từng có trên hóa đơn (mọi tab HoaDon* Sheet cũ, CHỈ ĐỌC) + hóa đơn nhập trên One.
 *  - So với nhóm mã đại diện để chào (anh chốt 19/06 ở app cũ): chưa có nhóm nào = thiếu nhóm đó.
 *  - Bỏ cửa hàng tình trạng "Dừng".
 * MA_CHAO giữ đúng danh sách app cũ; muốn đổi nhóm chào thì sửa ở đây (đề xuất chuyển sang 1 cột MasterData — chờ anh duyệt).
 */
var MA_CHAO = [
  { ten: 'Nem chua', kw: 'nem chua', dung: true },
  { ten: 'Bánh bao', kw: 'banh bao' },
  { ten: 'Nước mắm', kw: 'nuoc mam' },
  { ten: 'Mắm tôm', kw: 'mam tom' },
  { ten: 'Mỡ heo', kw: 'mo heo' }
];
/** Cửa hàng → danh sách tên SP (đã bỏ dấu) từng giao. Đệm 1 giờ (quét Sheet cũ ~10–20 s). */
function tmSpTheoCH_() {
  var k = 'tm_sp|' + homNay_() + '|' + Math.floor(new Date().getHours() / 1), dem = demLay_(k); if (dem) return dem;
  var m = {};
  var them = function (ch, sp) { ch = bo_dau_(ch); sp = bo_dau_(sp); if (!ch || !sp) return; (m[ch] = m[ch] || {})[sp] = 1; };
  soCu_('VDS').getSheets().forEach(function (sh) {
    if (bo_dau_(sh.getName()).replace(/[^a-z0-9]/g, '').indexOf('hoadon') !== 0 || sh.getLastRow() < 2) return;
    var h = chuanTieuDe_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]), iCH = h.indexOf('cua_hang'), iSP = h.indexOf('san_pham');
    if (iCH < 0 || iSP < 0) return;
    var n = sh.getLastRow() - 1, a = sh.getRange(2, iCH + 1, n, 1).getValues(), b = sh.getRange(2, iSP + 1, n, 1).getValues();
    for (var i = 0; i < n; i++) them(a[i][0], b[i][0]);
  });
  docBangSheet_('NT3', 'hoa_don_one').forEach(function (r) { them(r.cua_hang, r.san_pham); });
  var out = {}; Object.keys(m).forEach(function (ch) { out[ch] = Object.keys(m[ch]); });
  demGhi_(k, out, 3600);
  return out;
}
function tmCo_(dsSP, c) { return dsSP.some(function (s) { return c.dung ? (s === c.kw) : s.indexOf(c.kw) >= 0; }); }

/** API: {chi_toi?} — nhân viên Kinh doanh: chỉ cửa hàng mình quản lý; quản lý / Chủ: tất cả (lọc theo sale ở app). */
function thieuMa_(nv, p) {
  if (!coQuyenPB_(nv, 'kinh-doanh')) return { ok: false, loi: 'Không có quyền.' };
  var sp = tmSpTheoCH_(), xemHet = nv.vai === 'chu' || nv.vai === 'ql';
  var ds = [];
  docBang_('NT1', 'cua_hang').forEach(function (c) {
    if (!c.sieu_thi || /dung|dong cua/.test(bo_dau_(c.tinh_trang))) return;
    if (!xemHet && !khopNguoi_(c.nv_quan_ly, nv)) return;
    var co = sp[bo_dau_(c.sieu_thi)] || [];
    var thieu = MA_CHAO.filter(function (x) { return !tmCo_(co, x); }).map(function (x) { return x.ten; });
    var dang = MA_CHAO.filter(function (x) { return tmCo_(co, x); }).map(function (x) { return x.ten; });
    if (!thieu.length) return;
    ds.push({ ten: c.sieu_thi, quan: c.quan || 'Khác', chuoi: c.chuoi || 'Lẻ', ql: c.nv_quan_ly, tt: c.tinh_trang, thieu: thieu, dang: dang, co_hd: co.length > 0, lat: c.toa_do ? +String(c.toa_do).split(',')[0] : null, lng: c.toa_do ? +String(c.toa_do).split(',')[1] : null });
  });
  ds.sort(function (a, b) { return b.thieu.length - a.thieu.length || String(a.quan).localeCompare(String(b.quan), 'vi'); });
  return { ok: true, ds: ds, nhom: MA_CHAO.map(function (x) { return x.ten; }), xem_het: xemHet,
    gc: 'Mã đã vào = sản phẩm từng có trên hóa đơn (toàn bộ lịch sử Sheet cũ + hóa đơn nhập trên One), so với 5 nhóm mã đại diện để chào — cùng cách app Sale cũ. Cập nhật mỗi giờ. Bỏ cửa hàng đã dừng / đóng cửa.' };
}
