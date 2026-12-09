/**
 * LƯƠNG — mục "Xem lương" (V-261209-04, thiết kế bản 2, anh duyệt 09/12/2026).
 * Cuống lương là file PDF trên Drive, mỗi tháng 1 link. One KHÔNG giữ số tiền: chỉ giữ link trong NT6.luong_link (sổ khóa)
 * và chỉ trả link SAU KHI nhập đúng PIN (cùng PIN đăng nhập, băm bằng bamPin_ ở 02_xac_thuc.js).
 * Action `luong_xem` KHÔNG cần token (gọi từ màn đăng nhập) → có khóa sai PIN riêng + chặn tốc độ chung.
 * Bảng luong_link KHÔNG khai trong BANG (05_doc.js) / GHI (07_ghi.js) / DONG_BO (00_cau_hinh.js): không có đường đọc/ghi chung nào chạm tới.
 * Bảng: thang (2026-12) · nv_id · ten · link_drive · tao_luc. Khớp người bằng nv_id, KHÔNG khớp bằng tên.
 *
 * KHÓA SAI PIN (chống đoán phun): sai 5 lần → khóa LEO THANG theo số lần chạm khóa: lần 1 = 15 phút, lần 2 = 1 giờ, lần 3 trở đi = 24 giờ.
 *   Mức leo thang của NGƯỜI THẬT lưu Script Properties (khóa `ONE_LUONG`) — chỉ GHI khi chạm khóa / khi đúng PIN mà đang có mức (không ghi mỗi lần sai,
 *   khỏi cạn hạn mức Properties). Tên không có trong danh mục chỉ bị khóa 15 phút trong CacheService, KHÔNG ghi Properties (tránh bị làm phình).
 *   Đúng PIN → giảm 1 mức. Trần sai TOÀN HỆ: > 200 lần sai / giờ → mục Lương tạm khóa 1 giờ + ghi ĐÚNG 1 dòng nhật ký `luong_tam_khoa`.
 *   Gỡ khóa tay: chạy luongMoKhoa('NV-...') (1 người) hoặc luongMoKhoa() (tất cả + gỡ tạm khóa) trong trình sửa Apps Script.
 * NHẬT KÝ NT8.nhat_ky: chỉ 'ok' / 'tu_choi' (đã qua PIN) và 1 dòng 'khoa' lúc chạm khóa của người thật; sai PIN, tên lạ, lượt bị chặn → KHÔNG ghi
 *   (người lạ gửi dồn không làm phình sổ). Cùng người × cùng người được xem × cùng kết quả lặp trong 60 giây chỉ ghi 1 dòng.
 * PIN: nhân viên chỉ xem lương khi trang_thai = 'dang_lam', không còn cờ phai_doi (PIN tạm của Chủ), và PIN đủ LUONG_PIN_TOI_THIEU số — Chủ cũng vậy.
 *
 * RỦI RO ĐÃ BIẾT (anh chấp nhận):
 *  - Ai cũng khóa được 1 nv_id (5 lần sai) — và khóa leo thang tới 24 giờ nên người đó có thể bị chặn lâu; gỡ bằng luongMoKhoa().
 *  - Ai cũng làm mục Lương báo bận: 60 lượt/phút hoặc > 200 lần sai/giờ (tạm khóa 1 giờ cho cả hệ, kể cả người đúng PIN).
 *  - CacheService là "tối đa", Google có thể đẩy sớm: bộ đếm 5 lần và trần theo giờ là nỗ lực tối đa; khóa đã chạm thì nằm ở Properties nên bền.
 *  - PIN tạm 4 số vẫn dùng được cho đăng nhập One; mục Lương chỉ mở sau khi người đó tự đổi sang PIN đủ độ dài.
 */
var LUONG_PIN_TOI_THIEU = 6; // 02_xac_thuc.js datPin_ cho 4–6 số (màn đổi PIN + Chủ đặt PIN tạm đều tối đa 6) → 6 là mức làm được. Báo SAU KHI PIN đúng, không lộ độ dài trước.
var LUONG = {
  SO: 'NT6', TAB: 'luong_link',
  COT: ['thang', 'nv_id', 'ten', 'link_drive', 'tao_luc'],
  SAI_TOI_DA: 5,                 // sai 5 lần trong cửa sổ KHOA_GIAY → khóa (đếm theo nv_id, RIÊNG mục Lương, không đụng khóa đăng nhập)
  KHOA_GIAY: 900,                // cửa sổ đếm (15 phút)
  BAC_GIAY: [900, 3600, 86400],  // mức khóa theo số lần chạm khóa: 15 phút · 1 giờ · 24 giờ (từ lần 3)
  TOC_TOI_DA: 60,                // chặn tốc độ chung: tối đa 60 lượt xem / phút cho cả hệ (đủ cho giờ cao điểm 16 người + Chủ lướt từng người)
  SAI_GIO_TOI_DA: 200,           // trần sai toàn hệ / giờ
  TAM_KHOA_GIAY: 3600,           // vượt trần → mục Lương tạm khóa 1 giờ
  NHAT_KY_GIAY: 60,              // dòng nhật ký y hệt lặp trong 60 giây chỉ ghi 1 lần
  LOI_SAI: 'Sai tên hoặc PIN.',  // MỘT câu chung: sai PIN, tên không có, chưa có PIN, không còn đang làm
  LOI_BAN: 'Hệ thống đang bận, thử lại sau ít phút.',
  LOI_TAM: 'Mục Lương đang bận, thử lại sau.'
};

/**
 * CÀI BẢNG — anh chạy 1 LẦN trong trình sửa Apps Script (Chạy → taoBangLuongLink). Chạy lại không hại gì (idempotent):
 * tạo tab luong_link trong NT6 + dòng tiêu đề nếu chưa có; không đụng dòng dữ liệu đã có.
 */
function taoBangLuongLink() {
  var sh = tabMoi_(LUONG.SO, LUONG.TAB);
  var n = LUONG.COT.length;
  sh.getRange('A:' + String.fromCharCode(64 + n)).setNumberFormat('@'); // NGUYÊN cột (cả dòng sẽ thêm sau): "2026-12" không bị Sheet tự đổi thành ngày
  var coTieuDe = sh.getLastRow() > 0;
  if (!coTieuDe) sh.getRange(1, 1, 1, n).setValues([LUONG.COT]);
  sh.setFrozenRows(1);
  var tieuDe = coTieuDe ? sh.getRange(1, 1, 1, n).getValues()[0].map(String).join('|') : LUONG.COT.join('|');
  var kq = LUONG.SO + '.' + LUONG.TAB + ': ' + Math.max(0, sh.getLastRow() - 1) + ' dòng dữ liệu'
    + (tieuDe === LUONG.COT.join('|') ? '' : ' — CẢNH BÁO: dòng tiêu đề khác chuẩn (' + LUONG.COT.join(', ') + ')');
  Logger.log(kq);
  return kq;
}

/** Gỡ khóa mục Lương bằng tay (trình sửa Apps Script): luongMoKhoa('NV-...') = 1 người · luongMoKhoa() = mọi người + gỡ tạm khóa toàn hệ. */
function luongMoKhoa(nvId) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var tt = luongTrang_();
    if (nvId) { delete tt.bac[nvId]; CacheService.getScriptCache().remove('luong_sai|' + nvId); } else { tt.bac = {}; tt.tam_khoa = 0; }
    luongLuuTrang_(tt);
  } finally { lock.releaseLock(); }
  Logger.log('Đã gỡ khóa mục Lương: ' + (nvId || 'tất cả') + (nvId ? '' : ' (bộ đếm 15 phút trong bộ nhớ đệm tự hết)'));
}

/** Chuỗi gọn từ ô / tham số (cắt 80 ký tự: nv_id thật chỉ vài chục ký tự). */
function luongChuoi_(v) { return String(v == null ? '' : v).trim().slice(0, 80); }

/** Tháng "YYYY-MM" từ ô tháng ("2026-12", ngày "2026-12-01", hoặc "12/2026") hoặc ''. */
function luongThang_(v) {
  var s = String(v == null ? '' : v).trim(), m = s.match(/^(\d{4})-(\d{1,2})/), y, t;
  if (m) { y = m[1]; t = Number(m[2]); }
  else { m = s.match(/^(\d{1,2})\/(\d{4})$/); if (!m) return ''; y = m[2]; t = Number(m[1]); }
  return t >= 1 && t <= 12 ? y + '-' + ('0' + t).slice(-2) : '';
}

/**
 * Đọc NT6.luong_link → mảng object theo tiêu đề. KHÔNG dùng docBang_: ô tháng bị Sheet đổi thành NGÀY (Date) phải đổi về "YYYY-MM" ở đây,
 * theo múi giờ CỦA SỔ — Date là nửa đêm của ngày đó THEO MÚI GIỜ SỔ, đổi sang múi giờ khác sẽ lệch tháng (vd sổ ở GMT+9, đổi sang ICT → ngày 30/11).
 */
function luongDocDong_() {
  var ss = soMoi_(LUONG.SO), sh = ss.getSheetByName(LUONG.TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getDataRange().getValues(), h = v.shift().map(String), tz = ss.getSpreadsheetTimeZone() || ONE_TZ_();
  return v.map(function (r) {
    var o = {};
    h.forEach(function (k, i) { var x = r[i]; o[k] = x instanceof Date ? (k === 'thang' ? Utilities.formatDate(x, tz, 'yyyy-MM') : giaTri_(x)) : x; });
    return o;
  });
}

/** Chỉ link Drive / Docs của Google, https, không ký tự lạ. */
function luongLinkHopLe_(s) { return /^https:\/\/(drive|docs)\.google\.com\/[^\s<>"'\\]+$/i.test(String(s == null ? '' : s).trim()); }

function luongLoiKhoa_(ms) { return 'Sai quá nhiều lần, thử lại sau ' + (ms < 3600000 ? Math.max(1, Math.ceil(ms / 60000)) + ' phút' : Math.ceil(ms / 3600000) + ' giờ') + '.'; }

/** Trạng thái khóa bền (Script Properties `ONE_LUONG`): {tam_khoa: ms, bac: {nv_id: {b: số lần chạm khóa, den: khóa đến ms}}}. CHỈ người thật có trong bac. */
function luongTrang_() {
  var s = {};
  try { s = JSON.parse(PropertiesService.getScriptProperties().getProperty('ONE_LUONG') || '{}') || {}; } catch (e) { s = {}; }
  if (!s.bac || typeof s.bac !== 'object') s.bac = {};
  return s;
}
function luongLuuTrang_(s) { PropertiesService.getScriptProperties().setProperty('ONE_LUONG', JSON.stringify(s)); }

/** Chạm khóa lần nữa → tăng mức (15 phút → 1 giờ → 24 giờ), ghi Properties 1 lần. Trả số giây khóa. Lỗi ghi → vẫn khóa theo bộ đệm. */
function luongLeoThang_(id) {
  var lock = LockService.getScriptLock(), now = Date.now(), giay = LUONG.BAC_GIAY[0];
  try { lock.waitLock(5000); } catch (e) { return giay; }
  try {
    var tt = luongTrang_(), b = Math.min(((tt.bac[id] || {}).b || 0) + 1, LUONG.BAC_GIAY.length);
    giay = LUONG.BAC_GIAY[b - 1]; tt.bac[id] = { b: b, den: now + giay * 1000 };
    try { luongLuuTrang_(tt); } catch (e) {}
  } finally { lock.releaseLock(); }
  return giay;
}
/** Đúng PIN → giảm 1 mức; chỉ ghi Properties nếu người này đang có mức. */
function luongHaBac_(id) {
  if (!luongTrang_().bac[id]) return;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) { return; }
  try {
    var tt = luongTrang_(), e = tt.bac[id]; if (!e) return;
    if (e.b <= 1) delete tt.bac[id]; else { e.b--; e.den = 0; }
    try { luongLuuTrang_(tt); } catch (x) {}
  } finally { lock.releaseLock(); }
}

/** Đếm 1 lần sai toàn hệ; vượt trần / giờ → tạm khóa mục Lương. Trả true đúng 1 lần cho mỗi lần kích hoạt (để ghi 1 dòng nhật ký). */
function luongDemSai_() {
  var c = CacheService.getScriptCache(), lock = LockService.getScriptLock(), now = Date.now();
  try { lock.waitLock(5000); } catch (e) { return false; }
  try {
    var k = 'luong_sai_gio|' + Math.floor(now / 3600000), n = Number(c.get(k) || 0) + 1;
    c.put(k, String(n), 7200);
    if (n <= LUONG.SAI_GIO_TOI_DA) return false;
    var tt = luongTrang_(); if (Number(tt.tam_khoa) > now) return false; // đã tạm khóa rồi: không kích hoạt / ghi lần nữa
    tt.tam_khoa = now + LUONG.TAM_KHOA_GIAY * 1000;
    try { luongLuuTrang_(tt); } catch (e) { return false; }
    return true;
  } finally { lock.releaseLock(); }
}

/**
 * Nhật ký NT8.nhat_ky qua nhatKy_ có sẵn: ai = nv_id người xin, kết quả = ok / tu_choi / khoa, số tháng trả.
 * KHÔNG ghi PIN, KHÔNG ghi link. `ai` / `id` chỉ là mã nhân viên CÓ THẬT (chuỗi khách gõ có thể bắt đầu bằng "=" → Sheet hiểu là công thức).
 * ok / tu_choi lặp y hệt trong 60 giây chỉ ghi 1 dòng. Lỗi ghi nhật ký không được làm hỏng việc xem.
 */
function luongNhatKy_(ai, id, kq, soThang, phutKhoa) {
  try {
    if (kq !== 'khoa') {
      var c = CacheService.getScriptCache(), k = 'luong_nk|' + ai + '|' + id + '|' + kq;
      if (c.get(k)) return;
      c.put(k, '1', LUONG.NHAT_KY_GIAY);
    }
    var moi = { kq: kq, so_thang: soThang }; if (phutKhoa) moi.khoa_phut = phutKhoa;
    nhatKy_(ai, 'luong_xem', LUONG.SO + '.' + LUONG.TAB, id, null, moi);
  } catch (e) {}
}

/**
 * Cửa vào: tạm khóa toàn hệ + chặn tốc độ chung + khóa sai PIN theo nv_id. Mỗi lượt thử được TÍNH 1 lần sai (CacheService) ngay từ đầu
 * (đúng PIN thì luongXem_ xóa), nên gửi song song cũng không lách được 5 lần. Đếm theo CHUỖI nv_id khách gõ — tên không có cũng bị khóa
 * (15 phút, chỉ trong bộ đệm). `laThat` = nv_id có trong danh mục: khóa bền leo thang ở Properties (luongLeoThang_).
 * Trả {kq:'ban'|'khoa', loi} nếu chặn; không thì {k, con_lai, khoa_ngay}.
 */
function luongCuaVao_(id, laThat) {
  var c = CacheService.getScriptCache(), lock = LockService.getScriptLock(), now = Date.now();
  try { lock.waitLock(5000); } catch (e) { return { kq: 'ban', loi: LUONG.LOI_BAN }; }
  try {
    var tt = luongTrang_();
    if (Number(tt.tam_khoa) > now) return { kq: 'ban', loi: LUONG.LOI_TAM };
    var kt = 'luong_toc|' + Math.floor(now / 60000), n = Number(c.get(kt) || 0) + 1;
    if (n > LUONG.TOC_TOI_DA) return { kq: 'ban', loi: LUONG.LOI_BAN };
    c.put(kt, String(n), 120);
    var bac = laThat ? tt.bac[id] : null;
    if (bac && Number(bac.den) > now) return { kq: 'khoa', loi: luongLoiKhoa_(Number(bac.den) - now) };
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

/** Bị từ chối SAU KHI PIN đúng (đã xác thực) → có ghi nhật ký 'tu_choi'. */
function luongTuChoi_(ai, loi, them) {
  luongNhatKy_(ai, '', 'tu_choi', 0);
  var r = { ok: false, loi: loi };
  if (them) Object.keys(them).forEach(function (k) { r[k] = them[k]; });
  return r;
}

/**
 * Action `luong_xem` (không cần token). Vào: nv_id, pin, (tuỳ chọn) xem_nv_id.
 * Ra: {ok, nguoi:{nv_id, ten}, thang:[{thang, link}] mới nhất trước} (+ ds_nguoi nếu người xin là Chủ).
 * Chỉ vai `chu` được xem người khác (xem_nv_id); vai khác xin người khác → từ chối.
 */
function luongXem_(p) {
  var id = luongChuoi_(p.nv_id), xem = luongChuoi_(p.xem_nv_id);
  var pin = typeof p.pin === 'string' || typeof p.pin === 'number' ? String(p.pin) : '';
  var nv = id ? timNV_(id) : null;

  var cua = luongCuaVao_(id, !!nv);
  if (cua.kq) return { ok: false, loi: cua.loi }; // đang khóa / bận: không ghi nhật ký

  var nd = nv ? docND_().filter(function (x) { return x.nv_id === nv.id; })[0] : null;
  if (nd && Number(nd.khoa_den) > Date.now()) return { ok: false, loi: luongLoiKhoa_(Number(nd.khoa_den) - Date.now()) }; // đang bị khóa ở màn đăng nhập → Lương không là đường đoán PIN thứ hai
  // Chỉ 'dang_lam' (không 'nghi', không 'mat_nguon'). PIN sai định dạng thì không băm (chuỗi dài bị băm 300 vòng là cách làm nghẽn máy chủ).
  var dung = !!(nv && nd && nd.pin_bam && nv.trang_thai === 'dang_lam' && /^\d{4,6}$/.test(pin) && bamPin_(pin, nd.muoi) === nd.pin_bam);
  if (!dung) {
    Utilities.sleep(600);
    if (luongDemSai_()) { try { nhatKy_('', 'luong_tam_khoa', LUONG.SO + '.' + LUONG.TAB, '', null, { sai_gio_toi_da: LUONG.SAI_GIO_TOI_DA, khoa_phut: LUONG.TAM_KHOA_GIAY / 60 }); } catch (e) {} } // đúng 1 dòng mỗi lần kích hoạt
    if (cua.khoa_ngay) { // chạm khóa
      var giay = nv ? luongLeoThang_(nv.id) : LUONG.KHOA_GIAY;
      if (nv) luongNhatKy_(nv.id, '', 'khoa', 0, Math.round(giay / 60)); // người lạ chạm khóa: không ghi
      return { ok: false, loi: luongLoiKhoa_(giay * 1000), con_lai: 0 };
    }
    return { ok: false, loi: LUONG.LOI_SAI, con_lai: cua.con_lai }; // sai PIN: không ghi nhật ký
  }
  CacheService.getScriptCache().remove(cua.k);
  luongHaBac_(nv.id);
  // Từ đây PIN đã đúng nên được nói rõ lý do từ chối.
  if (String(nd.phai_doi) === 'true') return luongTuChoi_(nv.id, 'Đăng nhập One để đổi PIN trước.'); // PIN tạm do Chủ đặt
  if (pin.length < LUONG_PIN_TOI_THIEU) return luongTuChoi_(nv.id, 'Mục Lương cần PIN ' + LUONG_PIN_TOI_THIEU + ' số, hãy đổi PIN trong One.');

  var laChu = nv.vai === 'chu', dich = nv;
  if (xem && xem !== nv.id) {
    if (!laChu) return luongTuChoi_(nv.id, 'Chỉ xem được cuống lương của chính mình.');
    dich = timNV_(xem);
    if (!dich) return luongTuChoi_(nv.id, 'Không thấy người này.', { khong_thay: true });
  }

  var theo = {}, coDong = {};
  luongDocDong_().forEach(function (r) {
    var nid = luongChuoi_(r.nv_id); if (!nid) return;
    coDong[nid] = 1;
    if (nid !== dich.id) return;
    var t = luongThang_(r.thang), l = String(r.link_drive == null ? '' : r.link_drive).trim();
    if (t && luongLinkHopLe_(l)) theo[t] = l; // trùng tháng: dòng nằm sau (nạp lại) thắng
  });
  var thang = Object.keys(theo).sort().reverse().map(function (t) { return { thang: t, link: theo[t] }; });
  var kq = { ok: true, nguoi: { nv_id: dich.id, ten: dich.ten_goi || dich.ten }, thang: thang };
  if (laChu) { // chỉ người có trong danh mục (nv_id "mồ côi" trong luong_link không được liệt kê)
    kq.ds_nguoi = Object.keys(coDong).map(function (nid) { var x = timNV_(nid); return x ? { nv_id: nid, ten: x.ten_goi || x.ten } : null; })
      .filter(Boolean).sort(function (a, b) { return String(a.ten).localeCompare(String(b.ten), 'vi'); });
  }
  luongNhatKy_(nv.id, dich.id, 'ok', thang.length);
  return kq;
}
