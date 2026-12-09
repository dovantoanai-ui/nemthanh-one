/**
 * LƯƠNG — mục "Xem lương" (V-261209-04, thiết kế bản 2, anh duyệt 09/12/2026).
 * Cuống lương là file PDF trên Drive, mỗi tháng 1 link. One KHÔNG giữ số tiền: chỉ giữ link trong NT6.luong_link (sổ khóa)
 * và chỉ trả link SAU KHI nhập đúng PIN (cùng PIN đăng nhập, băm bằng bamPin_ ở 02_xac_thuc.js).
 * Action `luong_xem` KHÔNG cần token (gọi từ màn đăng nhập) → có khóa sai PIN riêng + chặn tốc độ chung.
 * Bảng luong_link KHÔNG khai trong BANG (05_doc.js) / GHI (07_ghi.js) / DONG_BO (00_cau_hinh.js): không có đường đọc/ghi chung nào chạm tới.
 * Bảng: thang (2026-12) · nv_id · ten · link_drive · tao_luc. Khớp người bằng nv_id, KHÔNG khớp bằng tên.
 */
var LUONG = {
  SO: 'NT6', TAB: 'luong_link',
  COT: ['thang', 'nv_id', 'ten', 'link_drive', 'tao_luc'],
  SAI_TOI_DA: 5,       // sai 5 lần → khóa 15 phút (đếm theo nv_id, RIÊNG mục Lương, không đụng khóa đăng nhập)
  KHOA_GIAY: 900,
  TOC_TOI_DA: 60,      // chặn tốc độ chung: tối đa 60 lượt xem / phút cho cả hệ (đủ cho giờ cao điểm 16 người + Chủ lướt từng người)
  LOI_SAI: 'Sai tên hoặc PIN.',                       // MỘT câu chung: sai PIN, tên không có, chưa có PIN, đã nghỉ
  LOI_BAN: 'Hệ thống đang bận, thử lại sau ít phút.'
};

/**
 * CÀI BẢNG — anh chạy 1 LẦN trong trình sửa Apps Script (Chạy → taoBangLuongLink). Chạy lại không hại gì (idempotent):
 * tạo tab luong_link trong NT6 + dòng tiêu đề nếu chưa có; không đụng dòng dữ liệu đã có.
 */
function taoBangLuongLink() {
  var sh = tabMoi_(LUONG.SO, LUONG.TAB);
  var n = LUONG.COT.length;
  sh.getRange(1, 1, sh.getMaxRows(), n).setNumberFormat('@'); // giữ nguyên chữ: "2026-12" không bị Sheet tự đổi thành ngày
  var coTieuDe = sh.getLastRow() > 0;
  if (!coTieuDe) sh.getRange(1, 1, 1, n).setValues([LUONG.COT]);
  sh.setFrozenRows(1);
  var tieuDe = coTieuDe ? sh.getRange(1, 1, 1, n).getValues()[0].map(String).join('|') : LUONG.COT.join('|');
  var kq = LUONG.SO + '.' + LUONG.TAB + ': ' + Math.max(0, sh.getLastRow() - 1) + ' dòng dữ liệu'
    + (tieuDe === LUONG.COT.join('|') ? '' : ' — CẢNH BÁO: dòng tiêu đề khác chuẩn (' + LUONG.COT.join(', ') + ')');
  Logger.log(kq);
  return kq;
}

/** Chuỗi gọn từ ô / tham số (cắt 80 ký tự: nv_id thật chỉ vài chục ký tự). */
function luongChuoi_(v) { return String(v == null ? '' : v).trim().slice(0, 80); }

/** Tháng "YYYY-MM" từ ô tháng (Sheet có thể đã đổi thành ngày; chấp nhận cả "12/2026") hoặc ''. */
function luongThang_(v) {
  var s = String(v == null ? '' : v).trim(), m = s.match(/^(\d{4})-(\d{1,2})/), y, t;
  if (m) { y = m[1]; t = Number(m[2]); }
  else { m = s.match(/^(\d{1,2})\/(\d{4})$/); if (!m) return ''; y = m[2]; t = Number(m[1]); }
  return t >= 1 && t <= 12 ? y + '-' + ('0' + t).slice(-2) : '';
}

/** Chỉ link Drive / Docs của Google, https, không ký tự lạ. */
function luongLinkHopLe_(s) { return /^https:\/\/(drive|docs)\.google\.com\/[^\s<>"'\\]+$/i.test(String(s == null ? '' : s).trim()); }

function luongLoiKhoa_(ms) { return 'Sai quá nhiều lần, thử lại sau ' + Math.max(1, Math.ceil(ms / 60000)) + ' phút.'; }

/**
 * Nhật ký NT8.nhat_ky qua nhatKy_ có sẵn: ai = nv_id người xin, kết quả = ok / sai / khoa / tu_choi, số tháng trả.
 * KHÔNG ghi PIN, KHÔNG ghi link. `ai` / `id` chỉ là mã nhân viên CÓ THẬT (chuỗi khách gõ có thể bắt đầu bằng "=" → Sheet hiểu là công thức).
 * Lỗi ghi nhật ký không được làm hỏng việc xem.
 */
function luongNhatKy_(ai, id, kq, soThang) {
  try { nhatKy_(ai, 'luong_xem', LUONG.SO + '.' + LUONG.TAB, id, null, { kq: kq, so_thang: soThang }); } catch (e) {}
}

/**
 * Cửa vào: chặn tốc độ chung + khóa sai PIN theo nv_id (CacheService). Mỗi lượt thử được TÍNH 1 lần sai ngay từ đầu
 * (đúng PIN thì luongXem_ xóa), nên gửi song song cũng không lách được 5 lần. Đếm theo CHUỖI nv_id khách gõ — tên không có
 * cũng bị khóa y như tên thật, nên không phân biệt được hai trường hợp.
 * Trả {kq:'ban'|'khoa', loi} nếu chặn; không thì {k, con_lai, khoa_ngay}.
 */
function luongCuaVao_(id) {
  var c = CacheService.getScriptCache(), lock = LockService.getScriptLock(), now = Date.now();
  try { lock.waitLock(5000); } catch (e) { return { kq: 'ban', loi: LUONG.LOI_BAN }; }
  try {
    var kt = 'luong_toc|' + Math.floor(now / 60000), n = Number(c.get(kt) || 0) + 1;
    if (n > LUONG.TOC_TOI_DA) return { kq: 'ban', loi: LUONG.LOI_BAN };
    c.put(kt, String(n), 120);
    var k = 'luong_sai|' + id, s = {};
    try { s = JSON.parse(c.get(k) || '{}') || {}; } catch (e) { s = {}; }
    if (Number(s.khoa_den) > now) return { kq: 'khoa', loi: luongLoiKhoa_(Number(s.khoa_den) - now) };
    var trongCua = Number(s.bd) > 0 && now - Number(s.bd) < LUONG.KHOA_GIAY * 1000;
    var bd = trongCua ? Number(s.bd) : now, dem = (trongCua ? Number(s.n) || 0 : 0) + 1;
    var moi = { n: dem, bd: bd }, ttl = Math.max(1, Math.ceil((bd + LUONG.KHOA_GIAY * 1000 - now) / 1000));
    if (dem >= LUONG.SAI_TOI_DA) { moi.khoa_den = now + LUONG.KHOA_GIAY * 1000; ttl = LUONG.KHOA_GIAY; }
    c.put(k, JSON.stringify(moi), ttl);
    return { k: k, con_lai: Math.max(0, LUONG.SAI_TOI_DA - dem), khoa_ngay: dem >= LUONG.SAI_TOI_DA };
  } finally { lock.releaseLock(); }
}

/**
 * Action `luong_xem` (không cần token). Vào: nv_id, pin, (tuỳ chọn) xem_nv_id.
 * Ra: {ok, nguoi:{nv_id, ten}, thang:[{thang, link}] mới nhất trước} (+ ds_nguoi nếu người xin là Chủ).
 * Chỉ vai `chu` được xem người khác (xem_nv_id); vai khác xin người khác → từ chối.
 */
function luongXem_(p) {
  var id = luongChuoi_(p.nv_id), xem = luongChuoi_(p.xem_nv_id);
  var pin = typeof p.pin === 'string' || typeof p.pin === 'number' ? String(p.pin) : '';
  var nv = id ? timNV_(id) : null, ai = nv ? nv.id : '?';

  var cua = luongCuaVao_(id);
  if (cua.kq) { if (cua.kq === 'khoa') luongNhatKy_(ai, '', 'khoa', 0); return { ok: false, loi: cua.loi }; } // 'ban' (chặn tốc độ) không ghi nhật ký: tránh bị làm ngập

  var nd = nv ? docND_().filter(function (x) { return x.nv_id === nv.id; })[0] : null;
  if (nd && Number(nd.khoa_den) > Date.now()) { // đang bị khóa ở màn đăng nhập → mục Lương không là đường đoán PIN thứ hai
    luongNhatKy_(ai, '', 'khoa', 0);
    return { ok: false, loi: luongLoiKhoa_(Number(nd.khoa_den) - Date.now()) };
  }
  // PIN sai định dạng thì không băm (chuỗi dài bị băm 300 vòng là cách làm nghẽn máy chủ)
  var dung = !!(nv && nd && nd.pin_bam && nv.trang_thai !== 'nghi' && /^\d{4,6}$/.test(pin) && bamPin_(pin, nd.muoi) === nd.pin_bam);
  if (!dung) {
    Utilities.sleep(600);
    luongNhatKy_(ai, '', 'sai', 0);
    return { ok: false, loi: cua.khoa_ngay ? luongLoiKhoa_(LUONG.KHOA_GIAY * 1000) : LUONG.LOI_SAI, con_lai: cua.con_lai };
  }
  CacheService.getScriptCache().remove(cua.k);

  var laChu = nv.vai === 'chu', dich = nv;
  if (xem && xem !== nv.id) {
    if (!laChu) { luongNhatKy_(nv.id, '', 'tu_choi', 0); return { ok: false, loi: 'Chỉ xem được cuống lương của chính mình.' }; }
    dich = timNV_(xem);
    if (!dich) { luongNhatKy_(nv.id, '', 'tu_choi', 0); return { ok: false, loi: 'Không thấy người này.' }; }
  }

  var theo = {}, coDong = {};
  docBang_(LUONG.SO, LUONG.TAB).forEach(function (r) {
    var nid = luongChuoi_(r.nv_id); if (!nid) return;
    if (laChu && !coDong.hasOwnProperty(nid)) coDong[nid] = String(r.ten == null ? '' : r.ten);
    if (nid !== dich.id) return;
    var t = luongThang_(r.thang), l = String(r.link_drive == null ? '' : r.link_drive).trim();
    if (t && luongLinkHopLe_(l)) theo[t] = l; // trùng tháng: dòng nằm sau (nạp lại) thắng
  });
  var thang = Object.keys(theo).sort().reverse().map(function (t) { return { thang: t, link: theo[t] }; });
  var kq = { ok: true, nguoi: { nv_id: dich.id, ten: dich.ten_goi || dich.ten }, thang: thang };
  if (laChu) {
    kq.ds_nguoi = Object.keys(coDong).map(function (nid) { var x = timNV_(nid); return { nv_id: nid, ten: x ? (x.ten_goi || x.ten) : coDong[nid] }; })
      .sort(function (a, b) { return String(a.ten).localeCompare(String(b.ten), 'vi'); });
  }
  luongNhatKy_(nv.id, dich.id, 'ok', thang.length);
  return kq;
}
