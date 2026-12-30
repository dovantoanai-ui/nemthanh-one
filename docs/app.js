/* NemThanh One — app một trang. Dữ liệu qua POST /api (Worker → Apps Script mới). */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const soVN = (n) => (Number(n) || 0).toLocaleString('vi-VN');
const BAN_CU = 'https://nemthanh.dovantoan-ai.workers.dev/';
const K = { tok: 'one_tok', toi: 'one_toi' };

const ICO = {
  'dieu-hanh': 'M3 12h4l3-8 4 16 3-8h4',
  'kinh-doanh': 'M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.5L22 7H6M9 21h.01M18 21h.01',
  'giao-van': 'M1 4h14v11H1zM15 8h4l3 3v4h-7M5.5 18.5a1.5 1.5 0 1 0 0 .01M18.5 18.5a1.5 1.5 0 1 0 0 .01',
  'kho': 'M21 8 12 3 3 8v10l9 5 9-5zM3 8l9 5 9-5M12 13v10',
  'ke-toan': 'M4 3h16v18H4zM8 7h8M8 11h2M14 11h2M8 15h2M14 15h2',
  'cskh': 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  'crm': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-.01M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  'sai-gon': 'M12 22s7-7 7-13a7 7 0 1 0-14 0c0 6 7 13 7 13zM12 11.5a2.5 2.5 0 1 0 0-.01',
  mac_dinh: 'M4 4h16v16H4z'
};
const svg = (k) => `<svg viewBox="0 0 24 24" class="sv"><path d="${ICO[k] || ICO.mac_dinh}"/></svg>`;

/* Menu mỗi phòng: [nhãn, loại màn, khóa bảng, chỉ Chủ?] */
const MENU = {
  'dieu-hanh': [['Hôm nay', 'hom_nay'], ['Báo cáo AI', 'bo_may', null, true], ['Doanh số mở mới', 'bao_cao', 'ds_mo_moi'], ['Doanh số Thanh Hóa', 'bao_cao', 'ds_thanh_hoa'], ['Vận hành', 'van_hanh'], ['Việc', 'viec_toi'], ['Đề xuất', 'de_xuat'], ['Sổ ngày', 'so_ngay'], ['Kế hoạch', 'bang', 'ke_hoach'],
    ['Cảnh báo', 'bang', 'canh_bao'], ['Nhận xét', 'bang', 'nhan_xet'], ['Chấm công & bảng công', 'cham_cong'], ['Nhật ký chấm công (app cũ)', 'bang', 'cham_cong'], ['Đồng bộ dữ liệu', 'bang', 'log_dong_bo'], ['Danh mục', 'danh_muc', null, true], ['Mật khẩu (PIN)', 'mat_khau', null, true], ['Đối chiếu hệ cũ', 'doi_chieu', null, true], ['Hạ tầng', 'ha_tang', null, true]],
  'kinh-doanh': [['Tổng quan', 'tong_quan'], ['Chấm công & bảng công', 'cham_cong'], ['Việc & đơn được đẩy', 'viec_day'], ['Lên đơn nhanh', 'len_don'], ['Cửa hàng thiếu mã', 'thieu_ma'], ['Bản đồ cửa hàng', 'ban_do'], ['Doanh số mở mới', 'bao_cao', 'ds_mo_moi'], ['Hóa đơn giao (nhập mới)', 'nhap', 'hoa_don_one', 'hoa_don_one', 'moi_nguoi'], ['Đơn đặt (nhập mới)', 'nhap', 'don_dat_one', 'don_dat_one'], ['Ghé thăm (chụp ảnh kệ)', 'ghe_tham_gui'], ['Cửa hàng mới', 'ch_moi'], ['Tủ hồ sơ', 'ho_so'], ['Kiểm tồn (nhập mới)', 'nhap', 'kiem_ton_one', 'kiem_ton_one', 'moi_nguoi'], ['Thu tiền CH (nhập mới)', 'nhap', 'thu_tien_ch_one', 'thu_tien_ch_one'], ['Đơn đặt', 'bang', 'don_dat_hang'], ['Đơn phát sinh', 'bang', 'don_phat_sinh'], ['Ghé thăm', 'bang', 'ghe_tham'],
    ['Cửa hàng', 'bang', 'cua_hang'], ['Nhật ký cửa hàng', 'bang', 'ch_nhat_ky'], ['KPI tháng', 'bang', 'kpi_thang']],
  'giao-van': [['Tổng quan', 'tong_quan'], ['Chấm công & bảng công', 'cham_cong'], ['Vận đơn hôm nay', 'van_don'], ['Lên đơn nhanh', 'len_don'], ['Ghé thăm (chụp ảnh kệ)', 'ghe_tham_gui'], ['Cửa hàng mới', 'ch_moi'], ['Bản đồ cửa hàng', 'ban_do'], ['Kiểm tồn (nhập mới)', 'nhap', 'kiem_ton_one', 'kiem_ton_one', 'moi_nguoi'], ['Hóa đơn giao (nhập mới)', 'nhap', 'hoa_don_one', 'hoa_don_one', 'moi_nguoi'], ['Thu tiền CH (nhập mới)', 'nhap', 'thu_tien_ch_one', 'thu_tien_ch_one'], ['Đơn đặt trên One', 'nhap', 'don_dat_one', 'don_dat_one'], ['Hóa đơn', 'bang', 'hoa_don'], ['Lỗi hóa đơn', 'bang', 'loi_hoa_don'], ['Trạng thái giao', 'bang', 'trang_thai_giao'],
    ['Đơn phát sinh', 'bang', 'don_phat_sinh']],
  'kho': [['Tổng quan', 'tong_quan'], ['Chấm công & bảng công', 'cham_cong'], ['Phiếu kho (nhập mới)', 'nhap', 'phieu_kho_one', 'phieu_kho_one'], ['Kho Hà Nội', 'bang', 'kho_ha_noi'], ['Kho Thanh Hóa', 'bang', 'kho_thanh_hoa'], ['Sản lượng', 'bang', 'san_luong'],
    ['Gửi Hà Nội', 'bang', 'gui_ha_noi'], ['Bán lẻ Thanh Hóa', 'bang', 'ban_le_th']],
  'ke-toan': [['Tổng quan', 'tong_quan'], ['Chấm công & bảng công', 'cham_cong'], ['Thu tiền CH (xác nhận)', 'nhap', 'thu_tien_ch_one', 'thu_tien_ch_one'], ['Đề xuất chi (duyệt)', 'nhap', 'de_xuat_chi_one', 'de_xuat_chi_one'], ['Xuất HĐ', 'kt_hd'], ['Sang MISA', 'kt_misa'], ['Công nợ', 'kt_cn'], ['Hóa đơn giao trên One', 'nhap', 'hoa_don_one', 'hoa_don_one'], ['Hóa đơn', 'bang', 'hoa_don']],
  'cskh': [['Tổng quan', 'tong_quan'], ['Chấm công & bảng công', 'cham_cong'], ['Phản hồi khách (nhập mới)', 'nhap', 'phan_hoi_one', 'phan_hoi_one'], ['Nhật ký cửa hàng', 'bang', 'ch_nhat_ky'], ['Cửa hàng', 'bang', 'cua_hang']],
  'crm': [['Tổng quan', 'tong_quan'], ['Chấm công & bảng công', 'cham_cong'], ['Khách hàng', 'crm'], ['Việc chăm sóc', 'crm_viec'], ['Ghi chăm sóc (nhập mới)', 'nhap', 'cham_soc_one', 'cham_soc_one'], ['Đơn khách lẻ (nhập mới)', 'nhap', 'don_le_one', 'don_le_one'],
    ['Khách mới (nhập mới)', 'nhap', 'khach_one', 'khach_one'], ['Đơn khách lẻ (CRM)', 'bang', 'crm_don'], ['Lịch sử chăm sóc (CRM)', 'bang', 'crm_cham_soc'], ['Hàng chờ Messenger', 'bang', 'crm_hang_cho_mess']]
};
Object.keys(MENU).forEach((k) => { if (k !== 'ke-toan') MENU[k].push(['Đề xuất chi', 'nhap', 'de_xuat_chi_one', 'de_xuat_chi_one']); if (k !== 'dieu-hanh') MENU[k].splice(1, 0, ['Việc', 'viec_toi'], ['Sổ ngày', 'so_ngay']); });
MENU['kinh-doanh'].push(['Phản hồi khách', 'nhap', 'phan_hoi_one', 'phan_hoi_one']);
Object.keys(MENU).forEach((k) => MENU[k].splice(1, 0, ['Lương', 'luong']));
Object.keys(MENU).forEach((k) => MENU[k].splice(1, 0, ['Báo cáo', 'bc'], ['KPI của tôi', 'kpi'])); /* Báo cáo từng người (anh giao 15/12): việc + trả lời + báo cáo cuối ngày */ /* mục Lương (docs/luong.js): mọi phòng, kể cả Điều hành; đứng thứ 2 để thanh tab trên điện thoại thấy ngay */
['kho', 'dieu-hanh'].forEach((k) => MENU[k].push(['Kho lệch', 'kho_lech'])); /* kho Hà Nội + quản lý Vận hành + anh (V-261225-24) */
['dieu-hanh', 'kinh-doanh', 'ke-toan'].forEach((k) => MENU[k].splice(1, 0, [k === 'ke-toan' ? 'Bổ sung ảnh' : 'Cần giải trình', 'giai_trinh'])); // máy chủ quyết ai thấy (S.toi.giai_trinh)
MENU.kho.splice(MENU.kho.findIndex((m) => m[2] === 'phieu_kho_one') + 1, 0, ['Đơn lẻ Hà Nội', 'don_le_hn']); ['dieu-hanh', 'kinh-doanh', 'giao-van', 'ke-toan'].forEach((k) => MENU[k].push(['Đơn lẻ Hà Nội', 'don_le_hn'])); // V-261223-13
MENU.kho.splice(MENU.kho.findIndex((m) => m[2] === 'phieu_kho_one'), 0, ['Nhập kho Hà Nội', 'nhap_kho_hn']); ['dieu-hanh', 'ke-toan'].forEach((k) => MENU[k].push(['Nhập kho Hà Nội', 'nhap_kho_hn'])); // V-261226-19
['giao-van', 'kinh-doanh'].forEach((k) => MENU[k].splice(MENU[k].findIndex((m) => m[1] === 'luong') + 1, 0, ['Sản lượng lương', 'sl_luong'])); ['dieu-hanh', 'ke-toan'].forEach((k) => MENU[k].push(['Sản lượng lương', 'sl_luong'])); // V-261223-15
MENU['dieu-hanh'].push(['Tổng quan kho', 'tong_quan_kho', null]); // quản lý + anh: hai kho, có nút chuyển (V-261223-05)
const BANG_KHO = { kho_ha_noi: 'HN', kho_thanh_hoa: 'TH', san_luong: 'TH', ban_le_th: 'TH' }; // NV kho chỉ thấy bảng kho mình
const xemMuc = (m) => (SG_MUC[m[1]] ? sgDuoc(m[1]) && (!m[2] || S.toi.kho === m[2]) : m[1] === 'nop_tien' ? !!S.toi.nop_tien : m[1] === 'sl_luong' ? !!S.toi.sl_luong : m[1] === 'don_le_hn' ? !!S.toi.don_le : m[1] === 'nhap_kho_hn' ? !!S.toi.kho_hn : m[2] === 'phieu_kho_one' && S.toi.kho === 'HN' ? false : m[1] === 'bang' && S.toi.kho && BANG_KHO[m[2]] ? BANG_KHO[m[2]] === S.toi.kho : m[1] === 'len_don' || m[1] === 'ch_moi' ? !!S.toi.len_don || S.toi.vai === 'chu' || (m[1] === 'ch_moi' && S.toi.vai === 'ql' && (S.toi.phong_ban || []).includes('dieu-hanh')) || (S.toi.phong_ban || []).some((x) => x === 'kinh-doanh' || x === 'giao-van') : m[1] === 'kho_lech' ? !!S.toi.kho_lech : m[1] === 'giai_trinh' ? !!S.toi.giai_trinh : m[1] !== 'tong_quan_kho' || ['chu', 'ql'].includes(S.toi.vai));
['dieu-hanh', 'giao-van', 'kinh-doanh', 'kho', 'ke-toan'].forEach((k) => MENU[k].splice(1, 0, ['Quỹ tiền mặt', 'nop_tien'])); // V-261223-19, -21: gồm Thu chi + Nộp tiền
Object.keys(MENU).forEach((k) => MENU[k].splice(MENU[k].findIndex((m) => m[1] === (k === 'giao-van' || k === 'kinh-doanh' ? 'sl_luong' : 'luong')) + 1, 0, ['Thưởng / trừ', 'thuong_tru'])); // V-261223-16
Object.keys(MENU).forEach((k) => MENU[k].push(['Kỷ luật việc giao', 'ky_luat'])); /* anh chốt 15/12 (V-261215-06) */
MENU.kho.push(['Gửi Sài Gòn', 'sg_nhap', 'TH']); // chỉ NV kho Thanh Hóa (anh chốt 23/12)
MENU['dieu-hanh'].splice(2, 0, ['Lên đơn nhanh', 'len_don'], ['Cửa hàng mới', 'ch_moi']); // trưởng phòng sale (anh 25/12), quản lý (anh 26/12)
MENU['ke-toan'].splice(2, 0, ['Cửa hàng chờ mã MISA', 'ch_misa']); // V-261226-25
MENU['sai-gon'] = Object.keys(SG_MUC).map((k) => [SG_MUC[k], k]); // chi nhánh riêng (docs/saigon.js, V-261223-27): khai báo SAU các vòng lặp trên để không dính mục của Hà Nội
const NHAN_COT = { cu_tt: 'Lên Sheet cũ', ma: 'Mã', nguoi_tao: 'Người nhập', tong_cuoi: 'Thành tiền (đ)', thanh_toan: 'Thanh toán', hinh_thuc: 'Hình thức', anh: 'Ảnh', ngay: 'Ngày', cua_hang: 'Cửa hàng', nguoi_giao: 'Người giao', san_pham: 'Sản phẩm', so_luong: 'SL', thanh_tien: 'Thành tiền',
  tinh_trang: 'Tình trạng', trang_thai: 'Trạng thái', ghi_chu: 'Ghi chú', nhan_vien: 'Nhân viên', nv: 'NV', sale: 'Sale', noi_dung: 'Nội dung' };

const S = { tok: localStorage.getItem(K.tok) || '', toi: JSON.parse(localStorage.getItem(K.toi) || 'null'), pb: [], dang: null, man: 0 };

/* Apps Script MỚI "NemThanh-One-API" (URL công khai; quyền kiểm bằng phiên PIN). text/plain để trình duyệt không chặn CORS. */
const API_URL = 'https://script.google.com/macros/s/AKfycbzFxzRhl-Iw9CXEjLWrj80L5tDj1VVOfVZjJb11BA-E39fwcrph4JVk_SWYmuJuAhBabQ/exec';
const DOC_LAI_DUOC = new Set(['ping', 'gtr_ds', 'sg_xem', 'sg_tep', 'dl_ds', 'kh_ds', 'kng_xem', 'kng_lech', 'nt_xem', 'nt_anh', 'sq_anh', 'qt_xem', 'qt_anh', 'tt_xem', 'sll_thang', 'sll_ngay', 'ds_dang_nhap', 'toi', 'bang', 'hom_nay', 'chot_ngay', 'chot_thang', 'dm_doc', 'luong_cua_toi', 'vd_hom_nay', 'nv_cu', 'ch_note_doc', 'ho_so_cu', 'chdm_xem', 'kt_nay', 'kt_hd_xem', 'kt_soat', 'kt_cn']);
async function api(loai, d = {}) {
  let r = null;
  const lanToiDa = DOC_LAI_DUOC.has(loai) ? 3 : 1;
  for (let lan = 1; lan <= lanToiDa && !r; lan++) {
    try {
      const ac = new AbortController(), hen = setTimeout(() => ac.abort(), ['ghi', 'kh_ghi', 'kh_huy', 'kng_kiem', 'kng_lech', 'gtr_ghi', 'gtr_lai', 'sq_gui', 'hd_anh', 'gt_gui', 'ch_moi_gui', 'don_gui', 'td_gui', 'vd_hoan', 'ghim_toa_do', 'ghim_sai', 'ghim_sai_duyet', 'sl_sua', 'dl_ghi', 'dl_sua', 'sll_bao', 'sll_xl', 'tt_xl', 'tt_ph', 'tt_them', 'nt_nop', 'nt_nhan', 'nt_huy', 'qt_ghi', 'qt_dem', 'qt_huy'].includes(loai) || /^(sg_(?!xem)|chdm_|kt_)/.test(loai) ? 90000 : 30000); // không chờ mãi khi mạng / máy chủ treo
      try { const res = await fetch(API_URL, { method: 'POST', redirect: 'follow', signal: ac.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ loai, token: S.tok, ...d }) });
        r = await res.json(); } finally { clearTimeout(hen); }
    } catch (e) { if (lan < lanToiDa) await new Promise((ok) => setTimeout(ok, 500 * lan)); }
  }
  if (!r) r = { ok: false, loi: 'Không kết nối được máy chủ dữ liệu. Kiểm tra mạng rồi thử lại.' };
  if (r.can_dang_nhap) { thoat(true); }
  return r;
}
/* ---------- CHUÔNG ĐẨY (anh 22/12): báo lên điện thoại cả khi không mở app. Máy chủ chuông ở Cloudflare (dùng chung với app giao hàng cũ). ---------- */
const CHUONG = 'https://nemthanh.dovantoan-ai.workers.dev/api/push';
const coChuongDay = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const laIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent);
const chuongGoi = (duong, body) => fetch(CHUONG + duong, body ? { method: 'POST', body: JSON.stringify(body) } : {}).then((r) => r.json());
async function chuongSub() { const r = await navigator.serviceWorker.getRegistration('./'); return r ? r.pushManager.getSubscription() : null; }
async function chuongDangKy() {
  const reg = await navigator.serviceWorker.register('./sw.js'); await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const k = await chuongGoi('/khoa'); if (!k.ok) throw new Error(k.msg || 'Máy chủ chuông chưa sẵn sàng');
    const khoa = Uint8Array.from(atob(k.khoa.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: khoa });
  }
  const r = await chuongGoi('/one/dang-ky', { token: S.tok, sub: sub.toJSON() }); if (!r.ok) throw new Error(r.msg || 'Chưa đăng ký được máy này');
  return sub;
}
async function chuongBat() {
  if (!coChuongDay()) return bao(laIOS() ? 'iPhone: bấm nút Chia sẻ → "Thêm vào MH chính", mở app từ biểu tượng đó rồi bấm lại.' : 'Trình duyệt này không hỗ trợ. Hãy mở bằng Chrome.');
  try {
    if ((await Notification.requestPermission()) !== 'granted') return bao('Máy đang chặn thông báo. Vào cài đặt trang web, bật Thông báo rồi bấm lại.');
    bao('Đang bật thông báo…');
    const sub = await chuongDangKy(); S.chuongOn = true; veChuongNhac();
    await chuongGoi('/one/thu', { endpoint: sub.endpoint }); bao('Đã bật thông báo trên máy này');
  } catch (e) { bao('Chưa bật được: ' + (e.message || e)); }
}
async function chuongHuy() {
  try { if (!coChuongDay()) return; const s = await chuongSub(); if (s) await chuongGoi('/one/huy', { endpoint: s.endpoint }); } catch (e) {}
}
/* Mỗi lần mở app: đã cho phép thì đăng ký lại cho đúng người đang đăng nhập; chưa bật thì hiện dải nhắc. */
function veChuongNhac() {
  const cu = $('#chuongnhac'); if (cu) cu.remove();
  if (!S.toi || S.toi.xem_thay || S.chuongOn || sessionStorage.getItem('one_chuong_sau')) return;
  if (coChuongDay() ? Notification.permission !== 'default' : !laIOS()) return;
  const d = document.createElement('div'); d.id = 'chuongnhac'; d.className = 'chuongnhac';
  d.innerHTML = '<span>🔔 Bật thông báo để máy kêu khi có việc mới, kể cả lúc không mở app.</span><button class="btn nho p" data-bat>Bật</button><button class="btn nho" data-sau>Để sau</button>';
  d.querySelector('[data-bat]').onclick = chuongBat;
  d.querySelector('[data-sau]').onclick = () => { sessionStorage.setItem('one_chuong_sau', '1'); d.remove(); };
  document.body.appendChild(d);
}
function chuongKhoiDong() {
  if (!S.toi || S.toi.xem_thay || S.chuongXong) return veChuongNhac();
  S.chuongXong = true;
  if (coChuongDay() && Notification.permission === 'granted') chuongDangKy().then(() => (S.chuongOn = true)).catch(() => {});
  else veChuongNhac();
}

/* Hiện ngay kết quả lần trước (lưu trên máy), đồng thời hỏi máy chủ bản mới rồi vẽ lại. */
async function apiDem(loai, d, ve) {
  const k = 'one_dem|' + ((S.toi && S.toi.id) || '') + '|' + loai + '|' + JSON.stringify(d);
  let cu = null; try { cu = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
  if (cu) ve(cu, true);
  const r = await api(loai, d);
  if (r.ok) { try { localStorage.setItem(k, JSON.stringify(r)); } catch (e) { donDem(); } }
  if (r.ok || !cu) ve(r, false); else bao(r.loi || 'Chưa cập nhật được, đang hiện số lần trước.');
  return r;
}
function donDem() { Object.keys(localStorage).filter((x) => x.startsWith('one_dem|')).forEach((x) => localStorage.removeItem(x)); }
function bao(t) { const b = $('#bao'); b.textContent = t; b.hidden = false; clearTimeout(bao._t); bao._t = setTimeout(() => (b.hidden = true), 3200); }
/* Khóa trang nền khi mở hộp trên điện thoại (anh 22/12: màn nhập hóa đơn bị trôi). iPhone bỏ qua overflow:hidden nên phải ghim body. */
let _nenY = null;
function khoaNen(bat) {
  const b = document.body.style;
  if (bat && _nenY === null && innerWidth <= 760) { _nenY = window.scrollY; b.position = 'fixed'; b.top = -_nenY + 'px'; b.left = b.right = '0'; }
  if (!bat && _nenY !== null) { const y = _nenY; _nenY = null; b.position = b.top = b.left = b.right = ''; window.scrollTo(0, y); }
}
// Bàn phím bật lên: hộp bám đúng phần màn hình còn nhìn thấy
function khopHop() { const v = window.visualViewport, h = $('#hop'); if (!v || !h || h.hidden || v.scale > 1.01) return; h.style.top = v.offsetTop + 'px'; h.style.height = v.height + 'px'; h.style.setProperty('--cao', v.height + 'px'); }
if (window.visualViewport) ['resize', 'scroll'].forEach((e) => window.visualViewport.addEventListener(e, khopHop));
function hop(html) { khoaNen(true); const h = $('#hop'); h.innerHTML = `<div class="k2">${html}</div>`; h.hidden = false; h.onclick = (e) => { if (e.target === h) dongHop(); }; khopHop(); }
function dongHop() { $('#hop').hidden = true; $('#hop').innerHTML = ''; khoaNen(false); }
function thoat(hetHan) { if (!hetHan) chuongHuy(); S.chuongXong = S.chuongOn = false; const cn = $('#chuongnhac'); if (cn) cn.remove(); localStorage.removeItem('one_goc'); if (!hetHan) localStorage.removeItem('one_man'); donDem(); localStorage.removeItem(K.tok); localStorage.removeItem(K.toi); S.tok = ''; S.toi = null; veDaiThay(); if (hetHan) bao('Phiên đã hết, mời đăng nhập lại.'); manDangNhap(); }

/* ---------- ĐĂNG NHẬP ---------- */
async function manDangNhap(khoiTao) {
  localStorage.removeItem('one_pb');
  $('#app').innerHTML = `<div class="lg"><div class="l"><div class="logo"><i>NT</i>NemThanh One</div>
    <div><h1>Một app cho cả công ty.</h1><p>Điều hành · Kinh doanh · Giao vận · Kho &amp; Sản xuất · Kế toán · CSKH — chung một chỗ đăng nhập, chung một bộ dữ liệu.</p></div>
    <p class="mut" style="color:#7fa892"></p></div>
    <div class="r"><div class="form" id="f"><div class="tai">Đang tải danh sách…</div></div></div></div>`;
  // Danh sách tên nhớ trên máy: hiện ngay, hỏi máy chủ bản mới ở nền (lần đầu mới phải chờ)
  let luu = null; try { luu = JSON.parse(localStorage.getItem('one_ds_dn') || 'null'); } catch (e) {}
  const r = luu && !khoiTao ? { ok: true, ds: luu, co_chu: true } : await api('ds_dang_nhap');
  if (r.ok && r.co_chu && !luu) localStorage.setItem('one_ds_dn', JSON.stringify(r.ds || []));
  const f = $('#f');
  if (!r.ok) { f.innerHTML = `<h2>Chưa kết nối được</h2><p class="loi">${esc(r.loi)}</p><button class="cta" onclick="manDangNhap()">Thử lại</button>`; return; }
  const ds = r.ds || [];
  const kt = khoiTao || !r.co_chu;
  if (luu && !khoiTao) api('ds_dang_nhap').then((m) => { if (!m.ok || !m.co_chu) return; localStorage.setItem('one_ds_dn', JSON.stringify(m.ds || [])); ds.splice(0, ds.length, ...(m.ds || []));
    const sel = $('#nv'); if (sel) { const v = sel.value; sel.innerHTML = '<option value=""></option>' + ds.map((x) => `<option value="${esc(x.id)}">${esc(x.ten_day || x.ten)}</option>`).join(''); sel.value = v; } });
  const opts = ds.map((x) => `<option value="${esc(x.id)}">${esc(x.ten_day || x.ten)}${x.chuc_vu ? ' — ' + esc(x.chuc_vu) : ''}</option>`).join('');
  f.innerHTML = `<h2>${kt ? 'Khởi tạo tài khoản Chủ' : 'Đăng nhập'}</h2>
    <p class="mut">${kt ? 'Chọn tên anh, nhập mã khởi tạo (chạy hàm caiDat / taoMaKhoiTao trong Apps Script để lấy) rồi đặt PIN mới.' : 'Chọn tên và nhập PIN cá nhân.'}</p>
    <label for="nvtim">Tên</label><div class="nvg"><input id="nvtim" class="o" placeholder="Gõ vài chữ đầu của tên…" autocomplete="off"><div id="nvgy" class="nvgy" hidden></div></div><select id="nv" hidden><option value=""></option>${opts}</select>
    ${kt ? '<label for="ma">Mã khởi tạo</label><input id="ma" class="o" autocomplete="off">' : ''}
    <label>${kt ? 'PIN mới (4–6 số)' : 'PIN'}</label>
    <div class="dots" id="dots"></div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="x" aria-label="Xóa">⌫</button><button data-k="0">0</button><button data-k="ok" aria-label="Xong">✓</button></div>
    <button class="cta" id="vao">${kt ? 'Khởi tạo và vào' : 'Vào hệ thống'}</button><div class="loi" id="loi"></div>
    ${!kt && r.co_chu ? '' : ''}`;
  const nhoNV = localStorage.getItem('one_nv'); if (nhoNV) $('#nv').value = nhoNV;
  // Gõ tên: gợi ý người có chữ nào trong tên bắt đầu bằng ký tự đã gõ (không cần dấu)
  const nhan = (x) => `${x.ten_day || x.ten}${x.chuc_vu ? ' — ' + x.chuc_vu : ''}`, gy = $('#nvgy'), tim = $('#nvtim');
  const chon = (x) => { $('#nv').value = x.id; tim.value = nhan(x); gy.hidden = true; $('#loi').textContent = ''; };
  const goiY = () => { const q = boDauJ(tim.value).trim(); $('#nv').value = '';
    const ten = (x) => boDauJ(x.ten_day || x.ten), kq = ds.filter((x) => !q || ten(x).split(/\s+/).some((w) => w.startsWith(q)) || ten(x).startsWith(q) || boDauJ(x.ten).startsWith(q));
    gy.innerHTML = kq.map((x) => `<button type="button" data-id="${esc(x.id)}">${esc(nhan(x))}</button>`).join('') || '<p class="mut">Không thấy tên này.</p>'; gy.hidden = false;
    gy.querySelectorAll('[data-id]').forEach((b) => (b.onmousedown = (e) => { e.preventDefault(); chon(ds.find((y) => y.id === b.dataset.id)); })); };
  tim.oninput = goiY; tim.onfocus = goiY; tim.onblur = () => setTimeout(() => (gy.hidden = true), 150);
  tim.onkeydown = (e) => { if (e.key === 'Enter') { const b = gy.querySelector('[data-id]'); if (b) chon(ds.find((y) => y.id === b.dataset.id)); } };
  if (nhoNV) { const x = ds.find((y) => y.id === nhoNV); if (x) tim.value = nhan(x); }
  let pin = '';
  const ve = () => { $('#dots').innerHTML = Array.from({ length: Math.max(4, pin.length) }, (_, i) => `<b class="${i < pin.length ? 'f' : ''}"></b>`).join(''); };
  ve();
  const vao = async () => {
    const nv = $('#nv').value; if (!nv) return ($('#loi').textContent = 'Gõ tên rồi chọn trong danh sách gợi ý.');
    if (pin.length < 4) return ($('#loi').textContent = 'PIN ít nhất 4 số.');
    $('#vao').disabled = true; $('#loi').textContent = '';
    const kq = kt ? await api('khoi_tao', { nv_id: nv, ma: $('#ma').value, pin }) : await api('dang_nhap', { nv_id: nv, pin });
    $('#vao').disabled = false;
    if (!kq.ok) { pin = ''; ve(); $('#loi').textContent = kq.loi || 'Lỗi'; return; }
    localStorage.setItem('one_nv', nv);
    S.tok = kq.token; S.toi = kq.toi; localStorage.setItem(K.tok, S.tok); localStorage.setItem(K.toi, JSON.stringify(S.toi)); if (kq.phong_ban) localStorage.setItem('one_pb', JSON.stringify(kq.phong_ban));
    if (kq.phai_doi) return doiPin(true);
    batDau();
  };
  f.querySelector('.pad').onclick = (e) => { const k = e.target.dataset.k; if (!k) return; if (k === 'x') pin = pin.slice(0, -1); else if (k === 'ok') return vao(); else if (pin.length < 6) pin += k; ve(); };
  document.onkeydown = (e) => { if (!$('#dots') || e.target.tagName === 'INPUT') return; if (/^\d$/.test(e.key) && pin.length < 6) { pin += e.key; ve(); } else if (e.key === 'Backspace') { pin = pin.slice(0, -1); ve(); } else if (e.key === 'Enter') vao(); };
  $('#vao').onclick = vao;
}

function doiPin(batBuoc) {
  hop(`<h3>${batBuoc ? 'Đặt PIN mới (bắt buộc lần đầu)' : 'Đổi PIN'}</h3>
    <label>PIN hiện tại</label><input id="p0" class="o" inputmode="numeric" type="password" maxlength="6">
    <label>PIN mới (4–6 số)</label><input id="p1" class="o" inputmode="numeric" type="password" maxlength="6">
    <label>Nhập lại PIN mới</label><input id="p2" class="o" inputmode="numeric" type="password" maxlength="6">
    <div class="loi" id="pl"></div><div class="hang">${batBuoc ? '' : '<button class="btn" onclick="dongHop()">Hủy</button>'}<button class="btn p" id="pok">Lưu</button></div>`);
  $('#pok').onclick = async () => {
    if ($('#p1').value !== $('#p2').value) return ($('#pl').textContent = 'Hai lần nhập PIN mới không khớp.');
    const b = $('#pok'); if (b.disabled) return; b.disabled = true; // chặn bấm 2 lần (lần 2 đổi dấu PIN → phiên của lần 1 hết hiệu lực)
    const r = await api('doi_pin', { pin_cu: $('#p0').value, pin_moi: $('#p1').value });
    b.disabled = false;
    if (!r.ok) return ($('#pl').textContent = r.loi);
    if (r.token) { S.tok = r.token; localStorage.setItem(K.tok, S.tok); } // đổi PIN là phiên cũ hết hiệu lực → giữ phiên mới
    dongHop(); bao('Đã đổi PIN.'); if (batBuoc) batDau();
  };
}

/* ---------- CỔNG PHÒNG BAN ---------- */
async function batDau() {
  veDaiThay();
  document.onkeydown = null;
  if (!S.tok) return manDangNhap();
  const pbLuu = JSON.parse(localStorage.getItem('one_pb') || 'null');
  if (S.toi && pbLuu) { S.pb = pbLuu; veCong(); api('toi').then((r) => { if (r.ok) { giuPhien(r); S.toi = r.toi; S.pb = r.phong_ban || []; localStorage.setItem(K.toi, JSON.stringify(S.toi)); localStorage.setItem('one_pb', JSON.stringify(S.pb)); if (S.dang && $('#body') && !$('#fab')) $('#app').insertAdjacentHTML('beforeend', nutNhanh()); } }); return; }
  const r = await api('toi');
  if (!r.ok) { if (S.tok) manLoiMo(r.loi); return; }
  giuPhien(r); S.toi = r.toi; S.pb = r.phong_ban || []; localStorage.setItem(K.toi, JSON.stringify(S.toi)); localStorage.setItem('one_pb', JSON.stringify(S.pb));
  veCong();
}
/* Mở app = máy chủ cấp phiên 30 ngày mới → còn dùng thì không phải đăng nhập lại (V-261215-12) */
function giuPhien(r) { if (r.token && !localStorage.getItem('one_goc')) { S.tok = r.token; localStorage.setItem(K.tok, S.tok); } }
/* Mở app không được: báo rõ + Thử lại / Đăng nhập lại (trước đây đứng im ở "Đang mở NemThanh One…") */
function manLoiMo(loi) {
  $('#app').innerHTML = `<div class="tai"><p><b>Chưa mở được NemThanh One</b></p><p class="mut">${esc(loi || 'Máy chủ chưa trả lời.')}</p>
    <p><button class="btn p" onclick="location.reload()">Thử lại</button> <button class="btn" onclick="thoat()">Đăng nhập lại</button></p></div>`;
}
window.addEventListener('unhandledrejection', (e) => { if ($('#app') && /Đang mở NemThanh One/.test($('#app').textContent)) manLoiMo('Lỗi app: ' + ((e.reason && e.reason.message) || e.reason || '') + ' — chụp màn hình gửi em Claude.'); });
window.addEventListener('error', (e) => { if ($('#app') && /Đang mở NemThanh One/.test($('#app').textContent)) manLoiMo('Lỗi app: ' + (e.message || '') + ' — chụp màn hình gửi em Claude.'); });
setTimeout(() => { if (/Đang mở NemThanh One/.test(($('#app') || {}).textContent || '')) manLoiMo('Mở quá 20 giây — mạng chậm hoặc máy chủ bận.'); }, 20000);
function veCong() {
  const cua = S.pb.filter((p) => p.trang_thai !== 'dong' && S.toi.phong_ban.includes(p.id));
  taiNgam(cua);
  if (!S.toi.sg_rieng) api('viec_moi').then((r) => { if (!r.ok) return; S.viecMoi = r.so; document.querySelectorAll('.vmoi').forEach((x) => { x.textContent = r.so || ''; x.hidden = !r.so; }); document.querySelectorAll('.vmoi-p').forEach((x) => (x.hidden = !r.so)); });
  const nho = S.daMo ? null : docNhoMan(cua); S.daMo = true;
  if (cua.length === 1 && S.toi.vai !== 'chu') moPB(cua[0].id, nho && nho.nhan);
  else if (nho) moPB(nho.pb, nho.nhan);
  else manCong(cua);
  if (S.mo) { const m = S.mo; S.mo = ''; moTuChuong(m); }
}
/* Nhớ màn đang xem (anh 22/12): điện thoại tự tải lại app trong 30 phút thì mở lại đúng màn, không về Tổng quan */
function nhoMan(o) { try { const c = o || JSON.parse(localStorage.getItem('one_man') || 'null'); if (c) localStorage.setItem('one_man', JSON.stringify(Object.assign(c, { luc: Date.now() }))); } catch (e) {} }
function docNhoMan(cua) {
  try { const c = JSON.parse(localStorage.getItem('one_man') || 'null'); return c && c.nv === S.toi.id && Date.now() - c.luc < 1800000 && cua.some((p) => p.id === c.pb) ? c : null; } catch (e) { return null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') nhoMan(); });
/* Mở 1 mục từ bất kỳ đâu; phòng đang đứng không có mục đó thì sang phòng có */
function diMan(k) {
  const i = $('#body') && S.menuDang ? S.menuDang.menu.findIndex((m) => m[1] === k) : -1;
  if (i >= 0) return chonMan(S.menuDang.menu, i);
  const co = (id) => (MENU[id] || []).find((m) => m[1] === k && xemMuc(m) && (!m[3] || S.toi.vai === 'chu'));
  const p = S.pb.find((x) => x.trang_thai !== 'dong' && S.toi.phong_ban.includes(x.id) && co(x.id));
  if (!p) return bao('Phòng của anh/chị không có mục này.');
  moPB(p.id, co(p.id)[0]);
}
/* Mở thẳng 1 việc từ thông báo / báo cáo (anh 22/12) */
function moViec(ma) { VIEC_S.loc = { ten: 'Việc đang mở', ma, f: (d) => d.ma === ma }; VIEC_S.tab = 'loc'; diMan('viec_toi'); }
function moLien(l) {
  const [k, a, b] = String(l || '').split(':'); if (!k) return;
  dongHop();
  if (k === 'viec') return moViec(l.slice(5));
  if (k === 'no_phieu') return moNoPhieu();
  if (k === 'ch_dm') { CM.tab = 'ds'; return diMan('ch_moi'); }
  if (k === 'kho_lech' || k === 'giai_trinh') { GX.chi = k === 'kho_lech' ? 'kho' : ''; GX.nhom = k === 'kho_lech' ? 'kho' : a || ''; GX.ngay = k === 'kho_lech' ? a || '' : ''; GX.loai = ''; GX.tab = k === 'giai_trinh' && !a ? 'tra' : 'mo'; }
  if (k === 'chot_ngay') { S.cnNgay = a || ''; return diMan('hom_nay'); } // tin thu luôn mà ghi nợ (V-261225-05)
  if (k === 'bc') { BC_S.nv = ''; BC_S.xem = 'mot'; BC_S.loai = a || 'ngay'; if (a === 'tuan' && b) BC_S.kyT = b; if (a === 'thang' && b) BC_S.kyM = b; if (BC_S.loai === 'ngay') BC_S.ngay = b || homNay(); }
  diMan(k);
}
/* Chạm thông báo ngoài màn hình điện thoại: sw.js gửi mã v-<việc> / t-<tin> / d-<đơn> */
async function moTuChuong(tag) {
  if (!S.tok || !S.toi || !S.pb.length) { S.mo = tag; return; }
  const ma = String(tag).slice(2);
  if (/^v-/.test(tag)) return moLien('viec:' + ma);
  if (/^d-/.test(tag)) return moLien('van_don');
  if (/^t-/.test(tag)) { await taiTB(true); const x = TB_S.ds.find((y) => y.ma === ma); moTB(x ? x.muc : 'cn'); }
}
function manCong(cua) {
  localStorage.removeItem('one_man');
  const gio = new Date().getHours();
  const chao = gio < 11 ? 'Chào buổi sáng' : gio < 14 ? 'Chào buổi trưa' : gio < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  $('#app').innerHTML = `<div class="pt"><div class="hd"><div class="row"><div class="logo"><i>NT</i>NemThanh One</div><span class="sp"></span>
      ${nutXemThay('hbtn')}${chuong('hbtn')}<button class="hbtn" onclick="doiPin()">Đổi PIN</button><button class="hbtn" onclick="thoat()">Thoát</button></div>
      <h1>${chao}, ${esc(S.toi.ten_goi)}</h1><p class="sub">${esc(vaiTen(S.toi.vai))} · chọn phòng ban để làm việc</p>
      <p class="sub vmoi-p" ${S.viecMoi ? '' : 'hidden'}>🔔 Bạn có <b class="vmoi">${S.viecMoi || ''}</b> việc mới chờ nhận — mở phòng ban → "Việc"</p><div class="gtnhac" hidden></div></div>
    <div class="grid">${cua.map((p) => `<button class="card" onclick="moPB('${esc(p.id)}')"><div class="ic">${svg(p.id)}</div><b>${esc(p.ten)}</b><span>${esc(p.mo_ta || '')}</span></button>`).join('') || '<div class="panel">Tài khoản chưa được gán phòng ban. Nhờ anh Toàn gán ở Danh mục.</div>'}</div>
    ${S.toi.vai === 'chu' || S.toi.vai === 'ql' ? '<div id="ks" class="ks"><div class="tai">Đang tải bảng kiểm soát…</div></div>' : ''}
    <div class="chan">Dữ liệu đọc từ 8 sổ NemThanh One, đồng bộ từ hệ cũ mỗi 10–30 phút.</div></div>`;
  if ($('#ks')) apiDem('kiem_soat', {}, (r, cu) => { const el = $('#ks'); if (el) veKS(el, r, cu); });
}
/* ---------- BẢNG KIỂM SOÁT trang chủ (Chủ / Quản lý) — khung Dashboard Kinh doanh HN, so cùng kỳ ---------- */
const ptKS = (v) => (v == null ? '<td class="so mut">—</td>' : `<td class="so" style="color:${v < 0 ? '#d64545' : '#1e9e5a'};font-weight:600">${v > 0 ? '+' : ''}${String(v).replace('.', ',')}%</td>`);
const trKS = (v) => (Math.abs(v) >= 1e6 ? (Math.round(v / 1e5) / 10).toLocaleString('vi-VN') + ' tr' : soVN(v));
function veBangKS(t) {
  const mx = t.thanh != null ? Math.max(1, ...t.dong.map((d) => Number(d[t.thanh]) || 0)) : 0;
  const o = (v, j) => {
    if (t.cot[j] === '±%') return ptKS(v);
    if (/^% /.test(t.cot[j])) return `<td class="so">${v}%</td>`;
    if (typeof v !== 'number') return `<td title="${esc(v)}">${esc(v)}</td>`;
    const tien = /Tháng này|Cùng kỳ|Mở mới|DT /.test(t.cot[j]);
    return j === t.thanh ? `<td class="so tb"><i style="width:${Math.max(0, Math.round((v / mx) * 100))}%"></i><span>${trKS(v)}</span></td>` : `<td class="so">${tien ? trKS(v) : soVN(v)}</td>`;
  };
  return `<div class="panel ${t.rong || t.cot.length > 6 ? 'rong' : ''}"><h3>${esc(t.t)}</h3>${t.dong.length ? `<div class="cuon" style="max-height:420px"><table><thead><tr>${t.cot.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.dong.map((d) => `<tr>${d.map(o).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="trong">Không có.</div>'}</div>`;
}
function veKS(el, r, cu) {
  if (!r.ok) { el.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const n = r.ngay, mx = Math.max(1, ...n.C, ...n.P), h = r.hom_nay || { cc: [], tre: [] };
  const the = r.the.map((t) => {
    const pct = t.mt && typeof t.v === 'number' ? Math.round((t.v * 100) / t.mt) : null;
    return `<div class="k"><small>${esc(t.n)}</small><b style="font-size:21px">${t.v == null ? '—' : t.k === 'tien' ? trKS(t.v) + (Math.abs(t.v) >= 1e6 ? '' : ' đ') : typeof t.v === 'number' ? soVN(t.v) : esc(t.v)}</b>
      ${t.so != null ? `<div style="color:${t.so < 0 ? '#d64545' : '#1e9e5a'};font-weight:600">${t.so > 0 ? '▲ +' : '▼ '}${String(t.so).replace('.', ',')}% cùng kỳ</div>` : ''}
      ${pct != null ? `<div class="kpib"><i style="width:${Math.min(100, pct)}%;background:${pct >= 100 ? '#1e9e5a' : pct >= 70 ? '#f0a020' : '#d64545'}"></i></div><span class="mut">${pct}% mục tiêu</span>` : ''}
      ${t.ghi ? `<div class="mut" style="font-size:12px">${esc(t.ghi)}</div>` : ''}</div>`;
  }).join('');
  el.innerHTML = `<div class="loc" style="margin:22px 0 0"><h2 class="t" style="margin:0">Bảng kiểm soát · ${esc(r.thang.slice(5))}/${esc(r.thang.slice(0, 4))} (ngày 1→${r.N})</h2><span class="sp"></span><span class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}tính lúc ${esc(String(r.tinh_luc || '').replace('T', ' ').slice(11, 16))}</span></div>
    ${r.canh.length ? `<div class="panel" style="border-left:4px solid #f0a020"><h3>Cần để mắt</h3>${r.canh.map((x) => `<div style="padding:3px 0">${esc(x)}</div>`).join('')}</div>` : ''}
    <div class="kpis">${the}</div>
    <div class="panel"><h3>Doanh số theo ngày — ${esc(r.thang.slice(5))} (xanh đậm) so ${esc(r.thang_truoc.slice(5))} (xám) cùng ngày</h3>
      <div class="bars2">${n.nhan.map((d, i) => `<div title="Ngày ${d}: ${soVN(n.C[i])} đ / tháng trước ${soVN(n.P[i])} đ"><i class="p" style="height:${Math.round((n.P[i] / mx) * 100)}%"></i><i class="c" style="height:${Math.round((n.C[i] / mx) * 100)}%"></i><span>${d}</span></div>`).join('')}</div></div>
    <div class="tq-l">
      ${(() => { const cc = h.cc || [], vao = cc.filter((x) => x.vao).length, ld = cc.filter((x) => !x.vao && x.ld).length, chua = cc.length - vao - ld, muon = cc.filter((x) => x.muon).length, mT = cc.reduce((a, x) => a + (x.muon_thang || 0), 0), vT = cc.reduce((a, x) => a + (x.vang_thang || 0), 0);
        return `<div class="panel"><h3>Chấm công hôm nay · ${esc(h.gio || '')}</h3><div class="cc4"><div><b>${vao}/${cc.length}</b><small>đã vào ca</small></div><div><b class="${chua ? 'warn' : ''}">${chua}</b><small>chưa chấm</small></div><div><b class="${muon ? 'warn' : ''}">${muon}</b><small>đi muộn</small></div><div><b>${ld}</b><small>nghỉ / có lý do</small></div></div><p class="mut">Tháng này: ${mT} lượt đi muộn · ${vT} ngày vắng (cả công ty). Chi tiết từng người ở Điều hành → Chấm công.</p></div>`; })()}
      <div class="panel"><h3>Việc trễ hạn theo người</h3>${h.tre.length ? `<table><thead><tr><th>Người</th><th>Trễ</th><th>Việc giao</th><th>Nộp BC ngày</th></tr></thead><tbody>${h.tre.map((x) => `<tr><td>${esc(x.ten)}</td><td class="so" style="color:#d64545;font-weight:600">${x.tre}</td><td class="so">${x.viec}</td><td class="so">${esc(x.nop)}</td></tr>`).join('')}</tbody></table>` : '<div class="trong">Không ai trễ hạn. 👍</div>'}</div>
      ${r.bang.map(veBangKS).join('')}
    </div><p class="mut">${esc(r.gc)}</p>`;
}
/* Tải ngầm số tổng quan các phòng có quyền (lần bấm vào phòng hiện ngay). Mỗi phiên chỉ 1 lần / 5 phút. */
let _taiNgamLuc = 0;
function taiNgam(cua) {
  if (Date.now() - _taiNgamLuc < 300000) return; _taiNgamLuc = Date.now();
  cua.forEach((p) => { if (p.id === 'dieu-hanh') apiDem('hom_nay', {}, () => {}); else if (p.id === 'ke-toan') apiDem('kt_nay', {}, () => {}); else if ((MENU[p.id] || []).some((m) => m[1] === 'tong_quan')) apiDem('tong_quan', p.id === 'kho' ? { pb: 'kho', kho: S.toi.kho || KHO_XEM } : { pb: p.id }, () => {}); });
}
const vaiTen = (v) => ({ chu: 'Chủ', ql: 'Quản lý', nv: 'Nhân viên' }[v] || 'Nhân viên');

/* ---------- KHUNG PHÒNG BAN ---------- */
function moPB(id, nhan) {
  S.dang = id; S.man = 0;
  const p = S.pb.find((x) => x.id === id) || { ten: id };
  const goc = (MENU[id] || []).filter((m) => xemMuc(m) && (!m[3] || S.toi.vai === 'chu' || m[4] === 'moi_nguoi')); // m[4] 'moi_nguoi': mục nhập mới mở cho mọi vai (Kiểm tồn, V-261219-07)
  // 5 mục hay dùng lên đầu (anh chốt 15/12): Tổng quan · Báo cáo · Chấm công · KPI · Lương; còn lại gom vào "Thêm ▾"
  // Mỗi người tự sắp xếp được (anh duyệt 15/12): thứ tự lưu máy chủ ở S.toi.menu[phòng] = { o: [nhãn], n: số mục trên thanh }
  const xep = (S.toi.menu || {})[id]; let chinh = [], menu;
  if (xep && Array.isArray(xep.o)) {
    const theo = []; xep.o.forEach((t) => { const m = goc.find((x) => x[0] === t && !theo.includes(x)); if (m) theo.push(m); });
    menu = theo.concat(goc.filter((m) => !theo.includes(m))); chinh = menu.slice(0, Math.min(xep.n || 5, theo.length) || 1);
  } else {
    if (id === 'sai-gon') chinh = goc.slice(0, 6); else if (id === 'ke-toan') ['tong_quan', 'kt_hd', 'kt_misa', 'kt_cn'].forEach((k) => { const m = goc.find((x) => x[1] === k); if (m) chinh.push(m); }); else ['tong_quan', 'hom_nay', 'sg_nhap', 'bc', 'cham_cong', 'kpi', 'luong'].forEach((k) => { const m = goc.find((x) => x[1] === k && !chinh.includes(x)); if (m) chinh.push(m); });
    menu = chinh.concat(goc.filter((m) => !chinh.includes(m)));
  }
  S.nChinh = chinh.length; S.menuDang = { id, ten: p.ten, menu, n: chinh.length };
  const nutM = (m, i) => `<button data-i="${i}">${esc(m[0] === 'Chấm công & bảng công' ? 'Chấm công' : m[0] === 'KPI của tôi' ? 'KPI' : m[0])}${m[1] === 'viec_toi' ? ` <b class="vmoi bad-n" ${S.viecMoi ? '' : 'hidden'}>${S.viecMoi || ''}</b>` : /^(giai_trinh|kho_lech)$/.test(m[1]) ? ` <b class="bad-n" data-gts="${m[1]}" hidden></b>` : ''}</button>`;
  const nhieu = S.toi.vai === 'chu' || S.toi.phong_ban.length > 1;
  $('#app').innerHTML = `<div class="sh"><nav class="side"><div class="logo"><i>NT</i>NemThanh One</div><h4>${esc(p.ten)}</h4>
      ${chinh.map(nutM).join('')}${menu.length > chinh.length ? `<button class="sthem" onclick="this.classList.toggle('mo');this.nextElementSibling.hidden=!this.nextElementSibling.hidden">Mục khác (${menu.length - chinh.length}) ▾</button><div class="sx" hidden>${menu.slice(chinh.length).map((m, j) => nutM(m, j + chinh.length)).join('')}</div>` : ''}
      <h4>Tài khoản</h4><button onclick="xepMenu()">Sắp xếp menu</button><button onclick="doiPin()">Đổi PIN</button><button onclick="thoat()">Thoát</button></nav>
    <div class="main"><div class="top">${nhieu ? '<button class="btn" onclick="batDau()">← Phòng ban</button>' : ''}<span class="pill">${esc(p.ten)}</span><span class="sp"></span>
      ${nutXemThay('btn')}${chuong('btn')}<span class="mut">${esc(S.toi.ten_goi)} · ${esc(vaiTen(S.toi.vai))}</span></div>
      <div class="tabs">${chinh.map(nutM).join('')}<button class="them" onclick="const x=document.querySelector('.tabsx');x.hidden=!x.hidden">Thêm ▾</button></div>
      <div class="tabsx" hidden>${menu.slice(chinh.length).map((m, j) => nutM(m, j + chinh.length)).join('')}<div class="tktk"><button class="xepm" onclick="xepMenu()">⚙ Sắp xếp menu</button><button class="xepm" onclick="doiPin()">🔑 Đổi PIN</button><button class="xepm ra" onclick="if (confirm('Đăng xuất khỏi NemThanh One?')) thoat()">Đăng xuất</button></div></div>
      <div class="gtnhac" data-pb="1" hidden></div><div class="body" id="body"></div></div></div>${nutNhanh()}`;
  veNhacAnh(); taiThieuAnh();
  document.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { if (VIEC_S.loc && VIEC_S.loc.ma) VIEC_S.loc = null; chonMan(menu, Number(b.dataset.i)); }));
  chonMan(menu, nhan ? Math.max(0, menu.findIndex((m) => m[0] === nhan)) : 0);
}
/* Nút nổi góc phải (anh 22/12, V-261222-01): nhập Hóa đơn + Kiểm tồn từ màn nào cũng được — người phòng kinh doanh / giao vận + chủ */
function nutNhanh() {
  const ql = S.toi.vai === 'chu' || S.toi.vai === 'ql', ban = S.toi.vai === 'chu' || (S.toi.phong_ban || []).some((x) => x === 'kinh-doanh' || x === 'giao-van');
  // phòng Kho: 4 nút phiếu kho Hà Nội (V-261226-22)
  const kho = S.dang === 'kho' && S.toi.kho_hn_ghi && !chiXem() ? [['giao', '🚚 Hàng giao'], ['nhap', '📦 Nhập kho, hủy'], ['le', '🛍️ Đơn lẻ'], ['tang', '🎁 Hàng tặng']].filter((x) => x[0] !== 'le' || S.toi.don_le).map((x) => `<button type="button" onclick="nhanhKho('${x[0]}')">${x[1]}</button>`).join('') : '';
  const ld = ban || S.toi.len_don; if ((!ql && !ban) || S.dang === 'sai-gon') return kho ? `<div class="fab" id="fab">${kho}</div>` : '';
  if (kho) return `<div class="fab" id="fab">${kho}${ql ? `<button type="button" onclick="moFormGhi('viec_one')">📝 Giao việc</button>` : ''}</div>`;
  // 2 nút riêng luôn hiện (anh 22/12: "tách 2 nút riêng, không cho vào chung")
  return `<div class="fab" id="fab">${ql ? `<button type="button" onclick="moFormGhi('viec_one')">📝 Giao việc</button>` : ''}${ld ? `<button type="button" onclick="diMan('len_don')">🛒 Lên đơn</button>` : ''}${xemMuc(['', 'ch_moi']) && !chiXem() ? `<button type="button" onclick="CM.tab='dm';CM.f=null;diMan('ch_moi')">🏪 Cửa hàng mới</button>` : ''}${ban ? `<button type="button" onclick="vaoHoaDon()">🧾 Hóa đơn<b id="fabta" class="fabso" hidden></b></button><button type="button" onclick="moFormGhi('kiem_ton_one')">📦 Kiểm tồn</button>` : ''}</div>`;
}
/* Mở thẳng phiếu kho Hà Nội từ màn nào của phòng Kho cũng được; lưu xong vẫn ở màn đang xem */
let nhanhDang = false;
async function nhanhKho(k) {
  const body = $('#body'); if (!body || nhanhDang) return; nhanhDang = true;
  try {
    if (k === 'le') { if (!DL_S.r) { bao('Đang mở phiếu…'); const th = DL_S.thang || homNay().slice(0, 7), r = await api('dl_ds', { thang: th }); if (!r.ok) return bao(r.loi); DL_S.thang = th; DL_S.r = r; } if ($('#body') === body) await moDonLe(body); return; }
    if (!body.querySelector('#khng')) { // hàng giao luôn đọc lại: cần biết ai đã có phiếu hôm nay
      const nay = homNay(); if (k === 'giao' || !KH_S.r || KH_S.r.ngay !== nay) { bao('Đang mở phiếu…'); const r = await api('kh_ds', { ngay: nay }); if (!r.ok) return bao(r.loi); if ($('#body') !== body) return; KH_S.r = r; }
      KH_S.ngay = nay;
    }
    await moKhoHN(body, null, k);
  } finally { nhanhDang = false; }
}
/* Vào chức năng hóa đơn: còn phiếu thiếu ảnh thì nhắc trước rồi mới tới form (V-261222-04). */
async function vaoHoaDon() {
  if (dsThieu().length) { moThieuAnh(() => moFormHD(null)); taiThieuAnh(); return; }
  await moFormHD(null); taiThieuAnh();
}
/* Sắp xếp menu: kéo thả (máy tính) hoặc ↑ ↓ (điện thoại). Vạch '§' chia: trên = thanh (tối đa 5), dưới = "Thêm ▾". */
function xepMenu() {
  const md = S.menuDang; if (!md) return;
  const ds = md.menu.map((m) => m[0]); ds.splice(md.n, 0, '§');
  const ten = (t) => (t === 'Chấm công & bảng công' ? 'Chấm công' : t === 'KPI của tôi' ? 'KPI' : t);
  const luu = async (d) => {
    const r = await api('menu_luu', Object.assign({ pb: md.id }, d)); if (!r.ok) { $('#xmok').disabled = false; return ($('#xml').textContent = r.loi || 'Lỗi'); }
    S.toi.menu = r.menu; localStorage.setItem(K.toi, JSON.stringify(S.toi)); dongHop(); moPB(md.id); bao('Đã lưu thứ tự menu.');
  };
  const ve = () => {
    const nTr = ds.indexOf('§');
    hop(`<h3>Sắp xếp menu — ${esc(md.ten)}</h3><p class="mut">Kéo thả hoặc bấm ↑ ↓. Trên vạch: hiện trên thanh (tối đa 5 mục). Dưới vạch: nằm trong "Thêm ▾".</p>
      <div class="xm">${ds.map((t, i) => (t === '§' ? `<div class="xmv" draggable="true" data-x="${i}">Trong "Thêm ▾"</div>`
        : `<div class="xmi" draggable="true" data-x="${i}"><span class="mut">⠿</span><b>${esc(ten(t))}</b><button class="btn" data-u="${i}" aria-label="Lên">↑</button><button class="btn" data-d="${i}" aria-label="Xuống">↓</button></div>`)).join('')}</div>
      <div class="loi" id="xml">${nTr > 5 ? 'Trên thanh tối đa 5 mục — đưa bớt xuống dưới vạch.' : nTr < 1 ? 'Cần ít nhất 1 mục trên thanh.' : ''}</div>
      <div class="hang"><button class="btn" id="xmmd">Về mặc định</button><span class="sp"></span><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="xmok" ${nTr > 5 || nTr < 1 ? 'disabled' : ''}>Lưu</button></div>`);
    const doi = (a, b) => { if (b < 0 || b >= ds.length || a === b) return; const [x] = ds.splice(a, 1); ds.splice(b, 0, x); ve(); };
    document.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => doi(+b.dataset.u, +b.dataset.u - 1)));
    document.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => doi(+b.dataset.d, +b.dataset.d + 1)));
    document.querySelectorAll('.xm [data-x]').forEach((el) => {
      el.ondragstart = (e) => { e.dataTransfer.setData('text/plain', el.dataset.x); el.classList.add('keo'); };
      el.ondragover = (e) => { e.preventDefault(); el.classList.add('tren'); };
      el.ondragleave = () => el.classList.remove('tren');
      el.ondrop = (e) => { e.preventDefault(); doi(+e.dataTransfer.getData('text/plain'), +el.dataset.x); };
    });
    $('#xmok').onclick = () => { $('#xmok').disabled = true; luu({ o: ds.filter((t) => t !== '§'), n: ds.indexOf('§') }); };
    $('#xmmd').onclick = () => luu({ mac_dinh: 1 });
  };
  ve();
}
function chonMan(menu, i) {
  S.man = i;
  document.querySelectorAll('[data-i]').forEach((b) => b.classList.toggle('on', Number(b.dataset.i) === i));
  const th = document.querySelector('.tabs .them'); if (th) { th.classList.toggle('on', i >= S.nChinh); th.textContent = 'Thêm ▾'; }
  const tx = document.querySelector('.tabsx'); if (tx) tx.hidden = true;
  const sx = document.querySelector('.side .sx'); if (sx && i >= S.nChinh) { sx.hidden = false; }
  nhoMan({ nv: S.toi.id, pb: S.dang, nhan: menu[i][0] }); veGTNhac();
  // Khung mới mỗi lần đổi mục: màn trước tải chậm không ghi đè lên màn vừa mở
  const m = menu[i], cu = $('#body'), body = cu.cloneNode(false); cu.replaceWith(body);
  body.innerHTML = '<div class="tai">Đang tải…</div>';
  if (SG_MUC[m[1]]) return manSaiGon(body, m[1]);
  if (m[1] === 'hom_nay') return manHomNay(body);
  if (m[1] === 'danh_muc') return manDanhMuc(body);
  if (KT_MAN[m[1]]) return KT_MAN[m[1]](body);
  if (m[1] === 'tong_quan' && S.dang === 'ke-toan') return manKtNay(body);
  if (m[1] === 'tong_quan') return S.dang === 'kho' ? manTQKho(body) : manTongQuan(body, S.dang);
  if (m[1] === 'tong_quan_kho') return manTQKho(body);
  if (m[1] === 'nhap') return manNhap(body, m[0], m[2], m[3]);
  if (m[1] === 'de_xuat') return manDeXuat(body);
  if (m[1] === 'viec_toi') return manViecToi(body);
  if (m[1] === 'so_ngay') return manSoNgay(body);
  if (m[1] === 'crm') return manCrm(body);
  if (m[1] === 'ha_tang') return manHaTang(body);
  if (m[1] === 'bo_may') return manBoMay(body);
  if (m[1] === 'ky_luat') return manKyLuat(body);
  if (m[1] === 'bao_cao') return manBaoCao(body, m[0], m[2]);
  if (m[1] === 'van_hanh') return manVanHanh(body);
  if (m[1] === 'doi_chieu') return manDoiChieu(body);
  if (m[1] === 'cham_cong') return manChamCong(body);
  if (m[1] === 'bc') return manBC(body);
  if (m[1] === 'kpi') return manKPI(body);
  if (m[1] === 'thieu_ma') return manThieuMa(body);
  if (m[1] === 'mat_khau') return manMatKhau(body);
  if (m[1] === 'len_don') return manLenDon(body);
  if (m[1] === 'kho_lech') return manGiaiTrinh(body, 'kho');
  if (m[1] === 'giai_trinh') return manGiaiTrinh(body, '');
  if (m[1] === 'don_le_hn') return manDonLe(body);
  if (m[1] === 'nhap_kho_hn') return manKhoHN(body);
  if (m[1] === 'sl_luong') return manSanLuong(body);
  if (m[1] === 'thuong_tru') return manThuongTru(body);
  if (m[1] === 'nop_tien') return manQuy(body);
  if (m[1] === 'ban_do') return manBanDo(body);
  if (m[1] === 'van_don') return manVanDon(body);
  if (m[1] === 'viec_day') { body.innerHTML = '<h2 class="t">Việc &amp; đơn được đẩy</h2><div id="vdday"><div class="tai">Đang tải…</div></div>'; return veViecDay($('#vdday'), 'Chưa có việc hay đơn nào được đẩy cho bạn.'); }
  if (m[1] === 'ghe_tham_gui') return manGheTham(body);
  if (m[1] === 'ch_moi') return manChMoi(body);
  if (m[1] === 'ch_misa') return manChMisa(body);
  if (m[1] === 'ho_so') return manHoSo(body);
  if (m[1] === 'crm_viec') return manCrmViec(body);
  if (m[1] === 'luong') return manLuong(body);
  return manBang(body, m[0], m[2]);
}

/* ---------- MÀN BẢNG CHUNG ---------- */
const boDauJ = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
const homNay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const truNgay = (n) => new Date(Date.now() + 7 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
async function manBang(body, ten, bang, loc) {
  loc = loc || { tu: '', den: '', tim: '' };
  body.innerHTML = `<h2 class="t">${esc(ten)}</h2><div class="loc">
     <label>Từ ngày<input type="date" class="o" id="tu" value="${loc.tu}"></label>
     <label>Đến ngày<input type="date" class="o" id="den" value="${loc.den}"></label>
     <label>Tìm<input class="o" id="tim" placeholder="tên, cửa hàng, mã…" value="${esc(loc.tim)}"></label>
     <button class="btn p" id="loc">Lọc</button><button class="btn" id="l7">7 ngày</button><button class="btn" id="lhn">Hôm nay</button></div><div id="kq" class="panel"><div class="tai">Đang tải…</div></div>`;
  const chay = () => manBang(body, ten, bang, { tu: $('#tu').value, den: $('#den').value, tim: $('#tim').value });
  $('#loc').onclick = chay; $('#tim').onkeydown = (e) => { if (e.key === 'Enter') chay(); };
  $('#l7').onclick = () => { $('#tu').value = truNgay(6); $('#den').value = homNay(); chay(); };
  $('#lhn').onclick = () => { $('#tu').value = $('#den').value = homNay(); chay(); };
  await apiDem('bang', { bang, tu: loc.tu, den: loc.den, tim: loc.tim, gioi_han: 200 }, (r, cu) => veBang(r, cu));
}
function veBang(r, cu) {
  const kq = $('#kq'); if (!kq) return;
  if (!r.ok) { kq.innerHTML = `<div class="trong bad">${esc(r.loi)}</div>`; return; }
  if (!r.dong.length) { kq.innerHTML = '<div class="trong">Chưa có dòng nào. Nếu vừa cài, đợi lượt đồng bộ đầu (≤ 10 phút).</div>'; return; }
  const cot = Object.keys(r.dong[0]).filter((c) => !c.startsWith('_'));
  const laSo = (c) => /tien|so_luong|^sl|gia|tong/.test(c);
  kq.innerHTML = `<p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${soVN(r.tong)} dòng${r.tong > r.dong.length ? ` · hiện ${soVN(r.dong.length)} dòng mới nhất` : ''}${r.loc_theo_nguoi ? ' · chỉ dòng của anh/chị' : ''}</p>
    <div class="cuon"><table><thead><tr>${cot.map((c) => `<th>${esc(NHAN_COT[c] || c.replace(/_/g, ' '))}</th>`).join('')}</tr></thead>
    <tbody>${r.dong.map((d) => `<tr>${cot.map((c) => (laSo(c) && d[c] !== '' && !isNaN(d[c]) ? `<td class="so">${soVN(d[c])}</td>` : `<td title="${esc(d[c])}">${esc(d[c])}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- HÔM NAY (Điều hành) ---------- */
async function manHomNay(body) {
  body.innerHTML = '<div id="cngay"><div class="panel"><div class="tai">Đang chốt số ngày…</div></div></div><div id="cthang"></div><div id="hnay"><div class="tai">Đang tải…</div></div>';
  const cn = $('#cngay'), hn = $('#hnay'), ng = S.cnNgay || ''; S.cnNgay = ''; taiChotNgay(cn, ng); taiChotThang($('#cthang'), '');
  await apiDem('hom_nay', {}, (r, cu) => { if (hn.isConnected && S.dang === 'dieu-hanh') veHomNay(hn, r, cu); });
}
/* ---------- CHỐT NGÀY (V-261223-07): doanh số · hàng · đổi trả · đủ số liệu ---------- */
function taiChotNgay(o, ngay) {
  o.dataset.n = ngay; // bấm nhanh nhiều ngày: chỉ vẽ ngày bấm sau cùng
  const ve = (r, cu) => { if (o.isConnected && o.dataset.n === ngay) veChotNgay(o, r, cu, ngay); };
  return apiDem('chot_ngay', { ngay, nhanh: 1 }, ve).then(async (r) => { // sổ kho về sau (~15 giây)
    if (!r.cho_kho || o.dataset.n !== ngay || !o.isConnected) return;
    const d = await api('chot_ngay', { ngay }); if (d.ok) ve(d, false); else { r.cho_kho = false; ve(r, false); }
  });
}
/** Kết luận 1 ngày, dùng chung cho màn chi tiết và bảng tháng. kho: dang | cho | loi | chua | thieu | du */
function cnKet(x) {
  if (!x.phieu) return [null, x.kho === 'dang' ? 'Chưa có phiếu nào' : 'Không có phiếu nào'];
  if (x.kho === 'dang') return [null, 'Đang trong ngày'];
  if (x.kho === 'cho') return [null, 'Đang so sổ kho'];
  if (x.kho === 'chua') return [false, 'Chưa trọn vẹn: kho chưa nhập sổ'];
  if (x.kho === 'thieu') return [false, 'Chưa trọn vẹn: kho nhập thiếu sổ'];
  if (!x.du) return [false, 'Chưa trọn vẹn'];
  return x.lech ? ['canh', 'Đủ số, còn chỗ lệch'] : [true, 'Trọn vẹn'];
}
/* Bảng từng ngày trong tháng (V-261223-08) */
function taiChotThang(o, thang) {
  o.dataset.t = thang; if (!o.innerHTML) o.innerHTML = '<div class="panel"><div class="tai">Đang tải bảng tháng…</div></div>';
  return apiDem('chot_thang', { thang }, (r, cu) => { if (o.isConnected && o.dataset.t === thang) veChotThang(o, r, cu, thang); });
}
function veChotThang(o, r, cu, thang) {
  if (!r.ok) { o.innerHTML = `<div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="ctLai">Thử lại</button></div>`; $('#ctLai').onclick = () => { o.innerHTML = ''; taiChotThang(o, thang); }; return; }
  const pt = (x) => (x.giao ? (Math.round((x.doi / x.giao) * 1000) / 10).toLocaleString('vi-VN') + '%' : '—');
  const the = (ok, t) => `<span class="st ${ok === null ? 's4' : ok === 'canh' ? 's2' : ok ? 's1' : 's3'}">${esc(t)}</span>`;
  const L = (n) => (n ? `<b class="bad">${n} lệch</b>` : 'khớp');
  const NGAN = { 'Chưa trọn vẹn: kho chưa nhập sổ': 'Kho chưa nhập', 'Chưa trọn vẹn: kho nhập thiếu sổ': 'Kho nhập thiếu', 'Đủ số, còn chỗ lệch': 'Còn lệch', 'Đang so sổ kho': 'Chờ đọc sổ kho', 'Không có phiếu nào': 'Không có phiếu', 'Chưa có phiếu nào': 'Chưa có phiếu' };
  const dem = { tron: 0, lech: 0, kho: 0, khac: 0, cho: 0 };
  const dong = r.ds.map((x) => {
    const k = cnKet({ ...x, lech: x.ban + x.l_giao + x.l_doi + x.l_thu }), khoOk = x.kho === 'du' || x.kho === 'thieu';
    if (x.phieu) { if (x.kho === 'chua' || x.kho === 'thieu') dem.kho++; else if (x.kho === 'cho') dem.cho++; else if (k[0] === false) dem.khac++; else if (k[0] === 'canh') dem.lech++; else if (k[0]) dem.tron++; }
    const kho = (n, y) => (!x.phieu ? '—' : khoOk ? L(n) + (y || '') : x.kho === 'chua' ? '<span class="bad">chưa nhập</span>' : '…');
    const thu = khoOk && x.l_thu ? `, thu hồi ${L(x.l_thu)}` : '', ly = [x.kho === 'thieu' ? 'thiếu ' + x.thieu.join(', ') : ''].concat(x.phieu && x.kho !== 'dang' ? x.ly : []).filter(Boolean).join(', ');
    const tien = x.phieu ? L(x.ban) : '—', g = kho(x.l_giao), d = kho(x.l_doi, thu), thu7 = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(x.ngay + 'T00:00:00Z').getUTCDay()];
    return `<button class="ctd" data-ngay="${esc(x.ngay)}"><b>${thu7} ${ddmmJ(x.ngay)}</b><span class="so">${x.phieu ? soVN(x.tien) : '—'}</span><span class="r" data-p="tien">${tien}</span><span class="r" data-p="giao">${g}</span><span class="r" data-p="doi">${d}</span><span class="so r" data-p="pt">${pt(x)}</span><span class="ke">${the(k[0], NGAN[k[1]] || k[1])}${ly ? `<small>${esc(ly)}</small>` : ''}</span>${x.phieu ? `<span class="ph"><span data-p="tien">Tiền ${tien}</span> · <span data-p="giao">Giao ${g}</span> · <span data-p="doi">Đổi ${d}</span> · <span data-p="pt">Đổi trả ${pt(x)}</span></span>` : ''}</button>`;
  }).join('');
  const tom = [[dem.tron, 'ngày trọn vẹn'], [dem.lech, 'ngày còn lệch'], [dem.kho, 'ngày kho chưa nhập đủ sổ'], [dem.khac, 'ngày thiếu số liệu khác'], [dem.cho, 'ngày chờ đọc sổ kho']].filter(([n], i) => n || i < 3).map(([n, t]) => `<b>${n}</b> ${t}`).join(' · ');
  o.innerHTML = `<div class="panel ct"><div class="cndau"><button class="btn" id="ctL" aria-label="Tháng trước" ${r.truoc ? '' : 'disabled'}>‹</button><div><h3>Từng ngày trong tháng ${esc(r.thang.split('-').reverse().join('/'))}</h3><span class="mut">${cu ? 'đang cập nhật…' : 'Bấm vào chỗ lệch hoặc một ngày để xem chi tiết'}</span></div><button class="btn" id="ctT" aria-label="Tháng sau" ${r.sau ? '' : 'disabled'}>›</button></div>
    <div class="cttom">${tom}<br>Doanh số <b>${soVN(r.tong.tien)} đ</b> · Đổi trả <b>${pt(r.tong)}</b> (đổi ${soVN(r.tong.doi)} / giao ${soVN(r.tong.giao)} gói)</div>
    <div class="ctd ctdau"><span>Ngày</span><span class="so">Doanh số</span><span>Tiền</span><span>Hàng giao</span><span>Hàng đổi</span><span class="so">Đổi trả</span><span>Kết luận</span></div>${dong}</div>`;
  const di = (t) => { o.firstElementChild.style.opacity = '.45'; taiChotThang(o, t); };
  $('#ctL').onclick = () => di(r.truoc); $('#ctT').onclick = () => di(r.sau);
  const N = {}; r.ds.forEach((x) => { N[x.ngay] = { ...x.r, sua: r.sua }; });
  o.querySelectorAll('button.ctd').forEach((b) => { b.onclick = (ev) => { const x = N[b.dataset.ngay], p = ev.target.closest('[data-p]'); if (x) cnHop(x, p && p.dataset.p); else bao('Đang cập nhật, bấm lại sau vài giây.'); }; });
}
/** Link ảnh của phiếu: cột Link ảnh trên HoaDon có thể gồm nhiều link, hoặc lý do không chụp. */
function anhPhieu(s, ngan) {
  if (s === undefined) return ''; // số cũ lưu trên máy, chưa có link
  const l = String(s || '').match(/https:\/\/\S+/g) || [], a = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
  if (ngan) return l.length ? ' ' + l.map((u, i) => a(u, l.length > 1 ? 'ảnh ' + (i + 1) : 'ảnh')).join(' ') : '';
  return `<div class="anhp">${l.length ? '📷 ' + l.map((u, i) => a(u, l.length > 1 ? 'Ảnh phiếu ' + (i + 1) : 'Xem ảnh phiếu')).join(' · ') : s ? esc(s) : 'Phiếu chưa có ảnh'}</div>`;
}
/** Các ô của 1 ngày. mo: mở sẵn danh sách (hộp bấm từ bảng tháng); phan: 'giao' | 'doi' chỉ hiện đúng phần hàng đó. */
function cnO(r, mo, phan) {
  const b = r.ban, h = r.hang, d = r.doi, chay = r.dang_chay, pt = (x) => (x.giao ? (Math.round((x.doi / x.giao) * 1000) / 10).toLocaleString('vi-VN') + '%' : '—');
  const the = (ok, t) => `<span class="st ${ok === null ? 's4' : ok === 'canh' ? 's2' : ok ? 's1' : 's3'}">${esc(t)}</span>`;
  const bang = (dong) => dong.map(([ten, so, phu, nut]) => `<div class="cni"><div><b>${ten}</b><span>${so}</span></div>${phu ? `<small>${phu}</small>` : ''}${nut || ''}</div>`).join(''); // danh sách, không dùng bảng: điện thoại khỏi kéo ngang
  const nut = (ds, i, x, a) => anhPhieu(x.anh) + (r.sua && (x.id || (ds === 'sai_thu' && x.hd)) ? `<div class="slnut">${a.map(([v, t]) => `<button class="btn nho" data-sl="${v}" data-ds="${ds}" data-i="${i}">${t}</button>`).join('')}</div>` : ''), BQ = ['bo_qua', 'Không phải lỗi'];
  const nutH = (x) => (r.sua && x.khoa ? `<div class="slnut">${[['dong', 'Tìm chỗ sửa']].concat(S.toi.vai === 'chu' ? [BQ] : []).map(([v, t]) => `<button class="btn nho" data-sl="${v}" data-ds="hang" data-i="${h.ds.indexOf(x)}">${t}</button>`).join('')}</div>` : '');
  const nhom = (t, n, trong) => (n ? `<details class="cnd"${mo ? ' open' : ''}><summary>${t}</summary>${trong()}</details>` : '');
  const muc = (ten, nhan, tom, ct) => `<div class="cnm"><div class="cnh"><b>${ten}</b>${nhan}</div><div class="cnt">${tom}</div>${ct}</div>`;
  const lechG = b.gia_lech.reduce((a, x) => a + x.lech, 0), banLoi = b.gia_lech.length + b.gia_thieu.length + b.sai_thu.length, dau = (n) => (n > 0 ? '+' : '') + soVN(n);
  const m1 = muc('Doanh số', the(!banLoi, banLoi ? banLoi + ' chỗ lệch' : 'khớp'), `${soVN(b.tien)} đ · ${soVN(r.so_phieu)} phiếu`,
    nhom(`${b.gia_lech.length} dòng khác bảng giá (${dau(lechG)} đ)`, b.gia_lech.length, () => bang(b.gia_lech.map((x, i) => [`${esc(x.nv)} · ${esc(x.ch)}`, dau(x.lech) + ' đ', `${esc(x.sp)}: phiếu ${soVN(Math.round(x.gia))}, bảng giá ${soVN(x.chuan)}`, nut('gia_lech', i, x, [['gia', 'Sửa giá phiếu'], ['bang_gia', 'Sửa bảng giá']].concat(S.toi.vai === 'chu' ? [BQ] : []))])))
    + nhom(`${b.gia_thieu.length} dòng chưa có trong bảng giá`, b.gia_thieu.length, () => bang(b.gia_thieu.map((x, i) => [`${esc(x.nv)} · ${esc(x.ch)}`, soVN(Math.round(x.gia)) + ' đ', esc(x.sp), nut('gia_thieu', i, x, [['bang_gia', 'Thêm vào bảng giá'], ['gia', 'Sửa giá phiếu'], BQ])])))
    + nhom(`${b.sai_thu.length} phiếu sai kiểu thu tiền`, b.sai_thu.length, () => bang(b.sai_thu.map((x, i) => [`${esc(x.nv)} · ${esc(x.ch)}`, soVN(x.tien) + ' đ', esc(x.ly), nut('sai_thu', i, x, (x.sang ? [['thu', x.sang === 'da' ? 'Đổi thành Đã thu' : 'Đổi thành Chưa thu']] : []).concat(x.sang && S.toi.vai !== 'chu' ? [] : [BQ]))])))
    + (b.bo_qua ? `<div class="mut">${b.bo_qua} chỗ quản lý đã ghi "Không phải lỗi"</div>` : ''));
  const LO = [['Kho lệch', 'Hàng giao'], ['Đổi khác kho', 'Hàng đổi'], ['Thu hồi khác kho', 'Hàng thu hồi']].filter((x, i) => !phan || (phan === 'giao') === !i);
  const nl = h ? h.ds.filter((x) => LO.some((l) => l[0] === x.loai)).length : 0;
  const m2 = r.cho_kho ? muc('Hàng', the(null, 'đang so'), mo ? 'Máy đang đọc sổ kho của ngày này, mở lại sau ít phút.' : 'Đang đọc sổ kho, khoảng 15 giây…', '') : !h ? muc('Hàng', the(chay ? null : 'canh', chay ? 'đang trong ngày' : 'lỗi đọc sổ'), chay ? 'So với sổ kho sau khi hết ngày.' : 'App chưa đọc được sổ kho, không phải lỗi của kho. Mở lại sau ít phút.', '')
    : !h.co_so ? muc('Hàng', the(false, 'kho chưa nhập'), `Kho Hà Nội <b>chưa nhập sổ</b> ngày ${ddmmJ(r.ngay)}${h.thieu.length ? ': thiếu ' + esc(h.thieu.join(', ')) : ''}. Kho nhập xong mới so được.`, '')
    : muc('Hàng', the(!nl && !h.thieu.length ? true : nl ? false : 'canh', nl ? nl + ' dòng lệch' : h.thieu.length ? 'kho nhập thiếu' : 'khớp'),
      LO.map(([l, t]) => { const n = h.ds.filter((x) => x.loai === l).length; return `${t}: ${n ? `<b class="bad">lệch ${n}</b>` : 'khớp'}`; }).join(' · ') + (h.thieu.length ? `<br><b class="bad">Kho chưa nhập sổ của ${esc(h.thieu.join(', '))}</b>` : '') + (h.bo_qua ? `<br>${h.bo_qua} dòng quản lý đã đóng "Không phải lỗi"` : ''),
      LO.map(([l, t]) => { const ds = h.ds.filter((x) => x.loai === l); return nhom(`${t} lệch ở đâu, do ai`, ds.length, () => bang(ds.map((x) => [`${esc(x.nv)} · ${esc(x.sp)}`, dau(x.chenh) + ' gói', `Kho ${soVN(x.kho)}, vận đơn ${soVN(x.vd)}.${x.gt ? ' Giải trình: ' + esc(x.gt) : ''}${x.ch.length ? ' Cửa hàng để dò: ' + x.ch.map((c) => esc(c[0]) + ' (' + soVN(c[1]) + anhPhieu(c[2], 1) + ')').join(', ') : x.gc ? ' ' + esc(x.gc[0].toUpperCase() + x.gc.slice(1)) : ''}`, nutH(x)]))); }).join(''));
  const m3 = muc('Đổi trả', `<b class="cnp">${pt(d)}</b>`, `Đổi ${soVN(d.doi)} / giao ${soVN(d.giao)} gói · thu hồi ${soVN(d.thu)} gói`, nhom('Theo từng người', d.nv.length, () => bang(d.nv.map((x) => [esc(x.nv), pt(x), `Đổi ${soVN(x.doi)} / giao ${soVN(x.giao)} gói`]))));
  const thieu = r.du.muc.filter((x) => !x.ok);
  const m4 = muc('Trọn vẹn số liệu', the(chay || r.cho_kho ? null : r.du.ok, chay ? 'đang trong ngày' : r.cho_kho ? 'đang xem' : r.du.ok ? 'đủ' : 'chưa đủ'), chay ? 'Hết ngày mới chốt được.' : r.cho_kho ? 'Chờ sổ kho để chốt.' : thieu.length ? thieu.map((x) => `✕ ${esc(x.n)}${x.ct ? ': ' + esc(x.ct) : ''}`).join('<br>') : 'Đủ sổ kho, ảnh, hóa đơn và đã cập nhật xong.', '');
  const lech = banLoi || (h && h.ds.length);
  const ket = cnKet({ phieu: r.so_phieu, kho: chay ? 'dang' : r.cho_kho ? 'cho' : !h ? 'loi' : !h.co_so ? 'chua' : h.thieu.length ? 'thieu' : 'du', du: r.du.ok, lech });
  return { tien: m1, hang: m2, doi: m3, du: m4, ket: the(ket[0], ket[1]), chay };
}
function veChotNgay(o, r, cu, xin) {
  if (!r.ok) { o.innerHTML = `<div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="cnLai">Thử lại</button></div>`; $('#cnLai').onclick = () => { o.innerHTML = '<div class="panel"><div class="tai">Đang chốt số ngày…</div></div>'; taiChotNgay(o, xin); }; return; }
  const c = cnO(r), cong = (n) => { const x = new Date(r.ngay + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  o.innerHTML = `<div class="panel cn"><div class="cndau"><button class="btn" id="cnL" aria-label="Ngày trước" ${r.ngay <= r.dau ? 'disabled' : ''}>‹</button><div><h3>Chốt ngày ${esc(r.ngay.split('-').reverse().join('/'))}</h3>${c.ket}${cu ? ' <span class="mut">đang cập nhật…</span>' : ''}</div><button class="btn" id="cnT" aria-label="Ngày sau" ${c.chay ? 'disabled' : ''}>›</button></div>${r.so_phieu ? `<div class="cnl">${c.tien}${c.hang}${c.doi}${c.du}</div>` : ''}${r.sua ? '<button class="btn nho" id="slNK" style="margin-top:10px">Nhật ký sửa</button>' : ''}<div id="cnTien" class="cntien"></div></div>`; ntOTien($('#cnTien'), r.ngay);
  const di = (n) => { const ng = cong(n); o.firstElementChild.style.opacity = '.45'; taiChotNgay(o, ng); };
  $('#cnL').onclick = () => di(-1); $('#cnT').onclick = () => di(1);
  if ($('#slNK')) $('#slNK').onclick = slNhatKy; slGan(o, r, dongHop, dongHop);
}
/** Bấm 1 chỗ trong bảng tháng → hộp mở ngay tại chỗ, không tải lại, không cuộn trang (anh 23/12). */
function cnHop(r, p) {
  const c = cnO(r, true, p), o = { tien: [c.tien], giao: [c.hang], doi: [c.hang], pt: [c.doi] }[p];
  hop(`<div class="cndau"><div style="text-align:left"><h3>Ngày ${esc(r.ngay.split('-').reverse().join('/'))}</h3>${c.ket}</div><button class="btn" id="chDong" aria-label="Đóng">✕</button></div>${r.so_phieu ? `<div class="cnl mot">${(o || [c.tien, c.hang, c.doi, c.du]).join('')}</div>` : '<p class="mut">Ngày này không có phiếu giao hàng.</p>'}${o && r.so_phieu ? '<button class="btn" id="chHet" style="margin-top:12px;width:100%">Xem cả ngày</button>' : ''}`);
  $('#chDong').onclick = dongHop; if ($('#chHet')) $('#chHet').onclick = () => cnHop(r);
  slGan($('#hop'), r, () => cnHop(r, p), (moi) => cnHop(moi, p));
}
/* ---------- SỬA CHỖ LỆCH NGAY TRÊN APP (V-261223-10): sửa ở đây = sửa ô trên Sheet, nhật ký ghi tên người đăng nhập ---------- */
function slGan(o, r, lui, xong) { o.querySelectorAll('[data-sl]').forEach((b) => { b.onclick = () => {
  if (b.dataset.ds !== 'hang') return slHop(r, b.dataset.sl, r.ban[b.dataset.ds][b.dataset.i], b.dataset.ds, lui, xong);
  const x = r.hang.ds[b.dataset.i]; if (b.dataset.sl === 'dong') slDong(r, x, lui, xong); else slHop(r, 'bo_qua', { ...x, ch: 'Lệch với sổ kho' }, 'hang', lui, xong);
}; }); }
const KHO_TT = { 'mang di': 'Mang đi', 'mang ve': 'Mang về', 'thu hoi': 'Thu hồi' }, khoTen = (k) => KHO_TT[k.tt] + (k.tt === 'mang ve' ? (k.mc === 'Cu' ? ' · hàng cũ' : ' · hàng mới') : '');
/** Hàng lệch với kho: bày các phiếu và các dòng sổ kho của đúng người × sản phẩm đó, bấm dòng sai để sửa. */
async function slDong(r, x, lui, xong) {
  const dau = `<div class="cndau"><div style="text-align:left"><h3>${esc(x.nv)} · ${esc(x.sp)}</h3><span class="mut">Ngày ${ddmmJ(r.ngay)} · kho ${soVN(x.kho)}, vận đơn ${soVN(x.vd)}, chênh ${x.chenh > 0 ? '+' : ''}${soVN(x.chenh)} gói</span></div><button class="btn" id="slH" aria-label="Quay lại">✕</button></div>`;
  hop(`${dau}<div class="tai">Đang đọc phiếu và sổ kho, khoảng 7 giây…</div>`); $('#slH').onclick = lui;
  const h = $('#hop').firstElementChild, k = await api('sl_dong', { ngay: r.ngay, nv: x.nv, sp: x.sp, muc: x.loai }); if (!h.isConnected) return;
  const cpt = x.cpt || 0, goi = (n) => (cpt > 1 ? `${soVN(n)} cái = ${soVN(Math.round((n / cpt) * 100) / 100)} gói` : cpt === 1 ? soVN(n) + ' gói' : soVN(n) + ' cái');
  const ds = (a, l) => a.map((y, i) => `<div class="cni"><div><b>${l === 'p' ? esc(y.ch) + (/tang/i.test(y.tt) ? ' · hàng tặng' : '') : khoTen(y)}</b><span>${l === 'p' ? soVN(y.q) + ' gói' : goi(y.sl)}</span></div>${l === 'p' ? anhPhieu(y.anh) : ''}<div class="slnut"><button class="btn nho" data-${l}="${i}">Sửa số này</button></div></div>`).join('');
  hop(`${dau}${!k.ok ? `<p class="bad">${esc(k.loi)}</p>` : `<h4 class="slde">Sổ kho Hà Nội</h4>${ds(k.kho, 'k') || '<p class="mut">Kho chưa ghi dòng nào. Kho nhập thêm trong app kho, ở đây chỉ sửa dòng đã có.</p>'}<h4 class="slde">${{ 'Đổi khác kho': 'Phiếu có hàng đổi', 'Thu hồi khác kho': 'Phiếu có thu hồi' }[x.loai] || 'Phiếu giao, tặng'}: ${soVN(k.phieu.reduce((a, y) => a + y.q, 0))} gói</h4>${ds(k.phieu, 'p') || '<p class="mut">Không có phiếu nào.</p>'}`}`);
  $('#slH').onclick = lui; const ve = () => slDong(r, x, lui, xong);
  $('#hop').querySelectorAll('[data-p]').forEach((b) => { const y = k.phieu[b.dataset.p]; b.onclick = () => slHop(r, 'sl', { ...y, nv: x.nv, sp: x.sp, so: y.q }, '', ve, xong); });
  $('#hop').querySelectorAll('[data-k]').forEach((b) => { const y = k.kho[b.dataset.k]; b.onclick = () => slHop(r, 'kho', { id: y.id, nv: x.nv, sp: x.sp, so: y.sl, mc: y.mc, tt: y.tt, cpt, ch: 'Sổ kho · ' + khoTen(y) }, '', ve, xong); });
}
const slO = (o) => o.map((y) => `<div class="slo"><span>${esc(y.ten)}</span><span>${esc(y.cu)} → <b>${esc(y.moi)}</b></span></div>`).join('');
/** Bước 1 nhập số mới (nếu là giá) → bước 2 xem đúng các ô sẽ đổi, ghi lý do, bấm sửa. */
function slHop(r, viec, x, ds, lui, xong) {
  const laSL = viec === 'sl' || viec === 'kho', laGia = laSL || viec === 'gia' || viec === 'bang_gia', ten = { sl: 'Sửa số gói trên phiếu', kho: 'Sửa sổ kho', gia: 'Sửa đơn giá trên phiếu', bang_gia: x.chuan ? 'Sửa bảng giá cửa hàng' : 'Thêm giá vào bảng giá', thu: 'Đổi kiểu thu tiền', bo_qua: 'Không phải lỗi' }[viec];
  const dau = `<h3>${ten}</h3><p class="mut">${esc(x.ch)}${x.sp ? ' · ' + esc(x.sp) : ''}<br>${viec === 'kho' || ds === 'hang' ? 'Ngày' : 'Phiếu ngày'} ${ddmmJ(r.ngay)} của ${esc(x.nv)}</p>${anhPhieu(x.anh)}`;
  const p = { viec, inv_id: x.hd, row_id: x.id, cua_hang: x.ch, san_pham: x.sp, thu: x.sang, khoa: ds === 'hang' ? 'hang|' + x.khoa : ds === 'sai_thu' ? 'thu|' + x.hd : 'gia|' + x.id };
  const loi = (k, nut, t) => { if (k.can_pin) return slPin(lui); $('#slL').textContent = k.loi || ''; nut.disabled = false; nut.textContent = t; };
  const b1 = () => {
    if (laSL) {
      const kho = viec === 'kho', cai = kho && x.cpt !== 1, veKho = kho && x.tt === 'mang ve', doc = () => { const v = $('#slG').value.trim().replace(/\./g, '').replace(',', '.'); return v === '' ? NaN : Number(v); };
      hop(`${dau}<label>Số ${cai ? 'cái' : 'gói'} đúng</label><input class="o" id="slG" inputmode="decimal" value="${soVN(p.sl === undefined ? x.so : p.sl)}"><div class="mut" id="slQ" style="margin-top:6px"></div>
        ${veKho ? `<label>Loại hàng mang về</label><select class="o" id="slM"><option value="Moi">Hàng mới (chưa bán)</option><option value="Cu">Hàng cũ (đổi về)</option></select>` : ''}
        <div class="loi" id="slL"></div><div class="hang"><button class="btn" id="slH">Quay lại</button><button class="btn p" id="slT">Xem trước</button></div>`);
      const q = () => { const n = doc(); $('#slQ').textContent = `Đang ghi ${soVN(x.so)} ${cai ? 'cái' : 'gói'}.${cai && x.cpt > 1 && n >= 0 ? ` Số mới bằng ${soVN(Math.round((n / x.cpt) * 100) / 100)} gói (1 gói ${x.cpt} cái).` : ''}`; };
      if (veKho) $('#slM').value = p.mc || x.mc; $('#slG').oninput = q; q();
      $('#slH').onclick = lui; $('#slT').onclick = () => { p.sl = doc(); if (!(p.sl >= 0)) { p.sl = undefined; return ($('#slL').textContent = 'Nhập số lượng.'); } if (veKho) p.mc = $('#slM').value; xem($('#slT'), 'Xem trước'); };
      return;
    }
    hop(`${dau}<label>${viec === 'gia' ? 'Đơn giá đúng trên phiếu (đ)' : 'Giá bán đúng của cửa hàng (đ)'}</label><input class="o" id="slG" inputmode="numeric" value="${soVN(p.gia || Math.round(viec === 'gia' && x.chuan ? x.chuan : x.gia))}">
      <div class="mut" style="margin-top:6px">Phiếu đang ghi ${soVN(Math.round(x.gia))} đ${x.chuan ? `, bảng giá ${soVN(x.chuan)} đ` : ', bảng giá chưa có'}.</div><div class="loi" id="slL"></div><div class="hang"><button class="btn" id="slH">Hủy</button><button class="btn p" id="slT">Xem trước</button></div>`);
    $('#slH').onclick = lui; $('#slT').onclick = () => { p.gia = +$('#slG').value.replace(/\D/g, ''); if (!p.gia) return ($('#slL').textContent = 'Nhập giá.'); xem($('#slT'), 'Xem trước'); };
  };
  const xem = async (nut, t) => {
    if (nut) { nut.disabled = true; nut.textContent = 'Đang đọc Sheet…'; } else hop(`${dau}<div class="tai">Đang đọc Sheet…</div>`);
    const h = $('#hop').firstElementChild, k = await api('sl_sua', { ...p, xem: 1 }); if (!h.isConnected) return; // đã đóng hộp trong lúc chờ
    if (k.can_pin) return slPin(lui);
    if (!k.ok) { if (nut) return loi(k, nut, t); hop(`${dau}<p class="bad">${esc(k.loi)}</p><div class="hang"><button class="btn" id="slH">Đóng</button></div>`); $('#slH').onclick = lui; return; }
    b2(k);
  };
  const b2 = (k) => {
    hop(`${dau}${viec === 'bo_qua' ? '<p>Chỗ này sẽ không tính là lệch nữa. Số trên Sheet giữ nguyên.</p>' : `<div class="slhop">${slO(k.o)}</div>${k.canh.map((c) => `<div class="mut">• ${esc(c)}</div>`).join('')}`}
      <label>Lý do (bắt buộc)</label><textarea class="o" id="slY" rows="2" maxlength="300" placeholder="${viec === 'bo_qua' ? 'Vì sao không phải lỗi?' : 'Vì sao sửa?'}">${esc(p.ly_do || '')}</textarea>
      <div class="mut">Nhật ký ghi tên: <b>${esc(S.toi.ten_goi || S.toi.ten)}</b></div><div class="loi" id="slL"></div><div class="hang"><button class="btn" id="slH">${laGia ? 'Sửa lại số' : 'Hủy'}</button><button class="btn p" id="slS">${viec === 'bo_qua' ? 'Ghi nhận' : 'Sửa trên Sheet'}</button></div>`);
    $('#slH').onclick = laGia ? b1 : lui;
    $('#slS').onclick = async () => {
      p.ly_do = $('#slY').value.trim(); if (p.ly_do.length < 5) return ($('#slL').textContent = 'Ghi rõ lý do (ít nhất 5 chữ).');
      const nut = $('#slS'), t = nut.textContent, h = $('#hop').firstElementChild; nut.disabled = $('#slH').disabled = true; nut.textContent = 'Đang ghi vào Sheet…'; $('#slL').textContent = '';
      const g = await api('sl_sua', { ...p, dau: k.dau });
      if (!g.ok) { if (!h.isConnected) return bao(g.loi || 'Chưa sửa được.'); $('#slH').disabled = false; if (g.doi) return xem(); return loi(g, nut, t); }
      bao(viec === 'bo_qua' ? 'Đã ghi nhận' : 'Đã sửa trên Sheet'); slXong(r.ngay, h, xong, g.doc_lai);
    };
  };
  if (laGia) b1(); else if (viec === 'bo_qua') b2({ o: [], canh: [], dau: '' }); else xem();
}
/** Sửa xong: hộp đang mở hiện số mới của ngày đó; màn phía sau tải lại, không cuộn. */
async function slXong(ngay, h, xong, lai) { // lai: đổi số gói / sổ kho → so lại với kho
  if (h.isConnected) hop(`<div class="tai">Đã ghi vào Sheet. ${lai ? 'Đang so lại với sổ kho, khoảng 15 giây…' : 'Đang tính lại ngày này…'}</div>`);
  const h2 = $('#hop').firstElementChild, k = ngay ? await api('chot_ngay', lai ? { ngay, lai: 1 } : { ngay, nhanh: 1 }) : null;
  if (h2 && h2.isConnected) { if (k && !k.ok) dongHop(); else xong(k); }
  const a = $('#cngay'), t = $('#cthang'); if (a) taiChotNgay(a, a.dataset.n); if (t) taiChotThang(t, t.dataset.t);
}
function slPin(lui) {
  hop('<h3>Đặt PIN riêng trước khi sửa</h3><p>Nhật ký ghi tên người sửa theo tài khoản đăng nhập. Dùng PIN chung thì không biết chắc ai đã sửa, nên cần PIN chỉ mình bạn biết.</p><div class="hang"><button class="btn" id="slH">Để sau</button><button class="btn p" id="slP">Đặt PIN riêng</button></div>');
  $('#slH').onclick = lui; $('#slP').onclick = () => doiPin(false);
}
async function slNhatKy() {
  hop('<h3>Nhật ký sửa</h3><div class="tai">Đang tải…</div>'); const h = $('#hop').firstElementChild, r = await api('sl_nhat_ky'); if (!h.isConnected) return;
  if (!r.ok) { hop(`<h3>Nhật ký sửa</h3><p class="bad">${esc(r.loi)}</p>`); return; }
  const L = { ai: '', ngay: '' }, duy = (f) => [...new Set(r.ds.map(f))], TV = { sl: 'Số gói phiếu', kho: 'Sổ kho', thu: 'Kiểu thu tiền', gia: 'Đơn giá phiếu', bang_gia: 'Bảng giá', bo_qua: 'Không phải lỗi', hoan: 'Hoàn lại' };
  const chon = (id, dau, ds, v, ten) => `<select class="o" id="${id}"><option value="">${dau}</option>${ds.map((d) => `<option value="${esc(d)}" ${d === v ? 'selected' : ''}>${esc(ten ? ten(d) : d)}</option>`).join('')}</select>`;
  const ve = () => {
    const ds = r.ds.filter((x) => (!L.ai || x.nguoi === L.ai) && (!L.ngay || x.luc.startsWith(L.ngay)));
    hop(`<div class="cndau"><h3>Nhật ký sửa</h3><button class="btn" id="slD" aria-label="Đóng">✕</button></div><div class="slloc">${chon('slA', 'Mọi người', duy((x) => x.nguoi), L.ai)}${chon('slN', 'Mọi ngày', duy((x) => x.luc.slice(0, 10)), L.ngay, ddmmJ)}</div>
      ${ds.map((x) => `<div class="cni"><div><b>${esc(x.nguoi)}</b><span class="mut">${esc(ddmmJ(x.luc.slice(0, 10)))} ${esc(x.luc.slice(11))}</span></div><small>${esc(TV[x.viec] || x.viec)} · ${esc(x.ch)}${x.sp ? ' · ' + esc(x.sp) : ''}${x.ngay ? ' · phiếu ' + ddmmJ(x.ngay) : ''}<br>Lý do: ${esc(x.ly)}</small>${slO(x.o)}${x.tt === 'da_hoan' ? '<span class="st s4">đã hoàn lại</span>' : x.tt !== 'ok' ? '<span class="st s3">chưa ghi xong, kiểm tra Sheet</span>' : x.viec !== 'hoan' ? `<div class="slnut"><button class="btn nho" data-ho="${esc(x.ma)}">Hoàn lại</button></div>` : ''}</div>`).join('') || '<p class="mut">Chưa có lần sửa nào.</p>'}`);
    $('#slD').onclick = dongHop; $('#slA').onchange = (e) => { L.ai = e.target.value; ve(); }; $('#slN').onchange = (e) => { L.ngay = e.target.value; ve(); };
    $('#hop').querySelectorAll('[data-ho]').forEach((b) => { b.onclick = () => slHoan(r.ds.find((x) => x.ma === b.dataset.ho), ve); });
  };
  ve();
}
async function slHoan(x, lui) {
  const dau = `<h3>Hoàn lại lần sửa</h3><p class="mut">${esc(x.nguoi)} · ${esc(x.ch)}${x.sp ? ' · ' + esc(x.sp) : ''}</p>`; hop(`${dau}<div class="tai">Đang đọc Sheet…</div>`);
  const h = $('#hop').firstElementChild, k = await api('sl_sua', { viec: 'hoan', ma: x.ma, xem: 1 }); if (!h.isConnected) return;
  if (k.can_pin) return slPin(lui);
  hop(`${dau}${k.ok ? `<div class="slhop">${slO(k.o) || 'Chỗ này sẽ tính là lệch trở lại.'}</div><label>Lý do (bắt buộc)</label><textarea class="o" id="slY" rows="2" maxlength="300"></textarea>` : `<p class="bad">${esc(k.loi)}</p>`}<div class="loi" id="slL"></div><div class="hang"><button class="btn" id="slH">Quay lại</button>${k.ok ? '<button class="btn p" id="slS">Hoàn lại</button>' : ''}</div>`);
  $('#slH').onclick = lui; if (!k.ok) return;
  $('#slS').onclick = async () => {
    const ly_do = $('#slY').value.trim(); if (ly_do.length < 5) return ($('#slL').textContent = 'Ghi rõ lý do (ít nhất 5 chữ).');
    const nut = $('#slS'), h2 = $('#hop').firstElementChild; nut.disabled = true; nut.textContent = 'Đang ghi vào Sheet…';
    const g = await api('sl_sua', { viec: 'hoan', ma: x.ma, dau: k.dau, ly_do });
    if (!g.ok) { if (!h2.isConnected) return bao(g.loi || 'Chưa hoàn được.'); nut.disabled = false; nut.textContent = 'Hoàn lại'; $('#slL').textContent = g.loi; return; }
    bao('Đã hoàn lại'); slXong(g.doc_lai ? g.ngay : '', h2, slNhatKy, g.doc_lai);
  };
}
function veHomNay(body, r, cu) {
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const bay = r.bay_ngay || []; const nay = bay[bay.length - 1] || {};
  const max = Math.max(1, ...bay.map((x) => x.tien_giao));
  body.innerHTML = `<h2 class="t">Hôm nay · ${esc(r.ngay.split('-').reverse().join('/'))}</h2><p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}Đồng bộ lần cuối: ${esc(r.dong_bo_cuoi || 'chưa có')}</p>
   <div class="kpis"><div class="k"><small>Hóa đơn hôm nay</small><b>${soVN(nay.so_hd)}</b></div>
     <div class="k"><small>Cửa hàng được giao</small><b>${soVN(nay.so_ch)}</b></div>
     <div class="k"><small>Đã chấm công</small><b>${soVN(r.cham_cong.so_nguoi)}</b></div>
     <div class="k"><small>Việc mở / quá hạn</small><b>${soVN(r.viec_mo)} <span class="${r.viec_qua_han ? 'bad' : 'ok'}" style="font-size:18px">/ ${soVN(r.viec_qua_han)}</span></b></div>
     <div class="k"><small>Lỗi hóa đơn chưa sửa</small><b class="${r.loi_hd_mo ? 'warn' : 'ok'}">${soVN(r.loi_hd_mo)}</b></div></div>
   <div class="two"><div class="panel"><h3>Tiền hàng giao 7 ngày (đ)</h3><div class="bars">${bay.map((x) => `<div style="height:${Math.round((x.tien_giao / max) * 100)}%"><em>${x.tien_giao ? soVN(Math.round(x.tien_giao / 1e6)) + 'tr' : ''}</em><span>${x.ngay.slice(8)}/${x.ngay.slice(5, 7)}</span></div>`).join('')}</div>
      <p class="mut">Cộng thành tiền các dòng tình trạng “giao” trong hóa đơn. Số để so với hệ cũ khi chạy song song.</p></div>
     <div class="panel"><h3>Đề xuất chờ anh quyết (${soVN(r.de_xuat_cho.length)})</h3>${r.de_xuat_cho.length ? `<table><tbody>${r.de_xuat_cho.map((d) => `<tr><td>${esc(d.nguoi)}</td><td title="${esc(d.noi_dung)}">${esc(d.noi_dung)}</td></tr>`).join('')}</tbody></table>` : '<div class="trong">Không có đề xuất chờ.</div>'}</div></div>`;
}

/* ---------- TỔNG QUAN PHÒNG (tính sẵn ở máy chủ) ---------- */
let KHO_XEM = 'HN';
async function manTQKho(body) { // NV kho: chỉ kho mình; quản lý + anh: nút chuyển Hà Nội / Thanh Hóa (V-261223-05)
  const kho = S.toi.kho || KHO_XEM;
  await apiDem('tong_quan', { pb: 'kho', kho }, (r, cu) => {
    if ($('#body') !== body || kho !== (S.toi.kho || KHO_XEM)) return;
    veTongQuan(body, kho === 'HN' ? 'Kho Hà Nội' : 'Kho Thanh Hóa', r, cu); if (S.toi.kho) return;
    body.insertAdjacentHTML('afterbegin', `<div class="seg">${[['HN', 'Hà Nội'], ['TH', 'Thanh Hóa']].map((x) => `<button data-kx2="${x[0]}" class="${x[0] === kho ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`);
    body.querySelectorAll('[data-kx2]').forEach((b) => (b.onclick = () => { if (b.dataset.kx2 === kho) return; KHO_XEM = b.dataset.kx2; body.innerHTML = '<div class="tai">Đang tải…</div>'; manTQKho(body); }));
  });
}
async function manTongQuan(body, pb) {
  const ten = (S.pb.find((p) => p.id === pb) || {}).ten || pb;
  await apiDem('tong_quan', { pb }, (r, cu) => { if ($('#body') === body && S.dang === pb) veTongQuan(body, ten, r, cu); });
}
function veBieu(b) { const mx = Math.max(1, ...b.cot); return `<div class="panel"><h3>${esc(b.t)}</h3><div class="bars">${b.cot.map((v, i) => `<div style="height:${Math.round((v / mx) * 100)}%"><em>${v ? soVN(v) : ''}</em><span>${esc(b.nhan[i])}</span></div>`).join('')}</div></div>`; }
/* Bảng tổng quan; t.thanh = chỉ số cột số vẽ thanh so sánh ngay trong ô. */
function veBangTQ(t) {
  const mx = t.thanh != null ? Math.max(1, ...t.dong.map((d) => Number(d[t.thanh]) || 0)) : 0;
  const o = (v, j) => (typeof v === 'number' ? (j === t.thanh ? `<td class="so tb"><i style="width:${Math.round((v / mx) * 100)}%"></i><span>${soVN(v)}</span></td>` : `<td class="so">${soVN(v)}</td>`) : `<td title="${esc(v)}">${esc(v)}</td>`);
  return `<div class="panel ${t.thanh != null && !t.rong ? 'nho2' : 'rong'}"><h3>${esc(t.t)}</h3>${t.dong.length ? `<div class="cuon"><table><thead><tr>${t.cot.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.dong.map((d) => `<tr>${d.map(o).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="trong">Chưa có số.</div>'}${t.gc ? `<p class="mut">${esc(t.gc)}</p>` : ''}</div>`;
}
const gtri = (v, k) => (k === 'tien' ? soVN(v) + ' đ' : typeof v === 'number' ? soVN(v) : esc(v));
function veTongQuan(body, ten, r, cu) {
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const b = r.bieu;
  body.innerHTML = `<h2 class="t">Tổng quan · ${esc(ten)}</h2>
   <p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}Tính lúc ${esc(String(r.tinh_luc || '').replace('T', ' ').slice(0, 16))} từ sổ NemThanh One${r.chi_cua_toi ? ' · chỉ khu vực của anh/chị' : ''}</p>
   <div class="kpis">${(r.the || []).map((t) => `<div class="k"><small>${esc(t.n)}</small><b class="${t.k === 'warn' ? 'warn' : t.k === 'ok' ? 'ok' : ''}" style="${t.k === 'tien' ? 'font-size:21px' : ''}">${gtri(t.v, t.k)}</b></div>`).join('')}</div>
   ${[b].concat(r.bieu_ds || []).filter((x) => x && x.cot.length).length ? `<div class="bieu-l">${[b].concat(r.bieu_ds || []).filter((x) => x && x.cot.length).map(veBieu).join('')}</div>` : ''}
   <div class="tq-l">${(r.bang || []).map(veBangTQ).join('')}</div>
   ${r.gc ? `<p class="mut">${esc(r.gc)}</p>` : ''}`;
}

/* ---------- NHẬP LIỆU (ghi vào bảng riêng của One) ---------- */
const FORM = {
  viec_one: { nut: '+ Giao việc', ai: ['chu', 'ql'],
    them: [['viec', 'Việc cần làm', 'vb'], ['nguoi_nhan', 'Người nhận (chọn được nhiều người)', 'nguoi_nhieu'], ['bo_phan', 'Phòng / bộ phận', 'pb?'], ['khoi', 'Khối', ['Sản xuất', 'Vận hành', 'Kinh doanh', 'Khác']], ['bat_dau', 'Bắt đầu', 'ngay?'], ['han', 'Hạn', 'ngay'], ['uu_tien', 'Ưu tiên', ['Thường', 'Gấp']], ['bao_cao', 'Báo cáo tiến độ', ['Không', 'Hằng ngày', 'Hằng tuần']], ['ghi_chu', 'Ghi chú', 'chu?'], ['tep', 'Đính kèm file', 'tep?']],
    sua: [['trang_thai', 'Trạng thái', ['Chờ nhận', 'Đang làm', 'Xin gia hạn', 'Hoàn thành', 'Đã hủy']], ['bat_dau', 'Bắt đầu', 'ngay?'], ['han', 'Hạn', 'ngay'], ['nguoi_nhan', 'Người nhận', 'nguoi'], ['ghi_chu', 'Ghi chú', 'chu?']] },
  phieu_kho_one: { nut: '+ Phiếu kho', ai: ['chu', 'ql', 'nv'],
    them: [['kho', 'Kho', ['Thanh Hóa']], ['ngay', 'Ngày', 'ngay'], ['loai', 'Loại', ['Nhập kho', 'Xuất giao', 'Nhận về', 'Gửi Hà Nội', 'Bán lẻ', 'Tặng', 'Hủy']],
      ['san_pham', 'Sản phẩm', 'sp'], ['so_luong', 'Số lượng', 'so'], ['nguoi_lien_quan', 'Người giao / nhận', 'nguoi?'], ['ghi_chu', 'Ghi chú', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Hiệu lực', 'Đã hủy']], ['ghi_chu', 'Ghi chú', 'chu?']] },
  so_quy_one: { nut: '+ Thu / chi quỹ', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['quy', 'Quỹ', ['Tiền mặt HN', 'Tiền mặt TH', 'Ngân hàng']], ['loai', 'Loại', ['Thu', 'Chi']], ['so_tien', 'Số tiền (đ)', 'tien'], ['noi_dung', 'Nội dung', 'chu'], ['doi_tuong', 'Người nộp / nhận', 'chu?'], ['ghi_chu', 'Ghi chú', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Hiệu lực', 'Đã hủy']], ['ghi_chu', 'Ghi chú', 'chu?']] },
  thu_tien_ch_one: { nut: '+ Thu tiền cửa hàng', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['cua_hang', 'Cửa hàng', 'ch'], ['so_tien', 'Số tiền (đ)', 'tien'], ['hinh_thuc', 'Hình thức', ['Tiền mặt', 'Chuyển khoản']], ['ghi_chu', 'Ghi chú', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Chờ kế toán xác nhận', 'Đã xác nhận', 'Đã hủy']], ['ghi_chu', 'Ghi chú', 'chu?']], suaPb: ['ke-toan'] },
  de_xuat_chi_one: { nut: '+ Đề xuất chi', ai: ['chu', 'ql', 'nv'],
    them: [['ngay_can', 'Cần chi ngày', 'ngay'], ['so_tien', 'Số tiền (đ)', 'tien'], ['noi_dung', 'Chi cho việc gì', 'vb'], ['ly_do', 'Lý do', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Chờ duyệt', 'Duyệt', 'Từ chối', 'Đã chi']], ['ghi_chu_duyet', 'Ghi chú duyệt', 'chu?']], suaPb: ['ke-toan'] },
  don_dat_one: { nut: '+ Đơn đặt', ai: ['chu', 'ql', 'nv'],
    them: [['ngay_giao', 'Ngày giao', 'ngay'], ['cua_hang', 'Cửa hàng', 'ch'], ['ghi_chu', 'Ghi chú', 'chu?']], dongSP: [['so_luong', 'SL', 'so'], ['mo_moi', 'Mở mã mới?', ['Không', 'Có']]],
    sua: [['trang_thai', 'Trạng thái', ['Mới', 'Đã giao', 'Hủy']], ['ghi_chu', 'Ghi chú', 'chu?']], suaPb: ['kinh-doanh', 'giao-van'] },
  ghe_tham_one: { nut: '+ Ghé thăm', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['cua_hang', 'Cửa hàng', 'ch'], ['ket_qua', 'Kết quả', ['Có đơn', 'Không đơn', 'Đóng cửa', 'Khác']], ['ton_ke', 'Tồn trên kệ', 'chu?'], ['ghi_chu', 'Ghi chú', 'chu?']] },
  hoa_don_one: { nut: '+ Hóa đơn giao', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['cua_hang', 'Cửa hàng', 'ch'], ['tep', 'Ảnh hóa đơn', 'anh'], ['thanh_toan', 'Thanh toán', ['Chưa thanh toán', 'Đã thanh toán']], ['ghi_chu', 'Ghi chú', 'chu?']],
    dongSP: [['tinh_trang', 'Loại', ['Giao', 'Đổi', 'Tặng', 'Thu hồi']], ['so_luong', 'SL', 'so']],
    suaVai: ['chu', 'ql'], sua: [['trang_thai', 'Trạng thái', ['Hiệu lực', 'Đã hủy']], ['thanh_toan', 'Thanh toán', ['Chưa thanh toán', 'Đã thanh toán', 'Một phần']], ['ghi_chu', 'Ghi chú', 'chu?']] },
  phan_hoi_one: { nut: '+ Phản hồi khách', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['khach', 'Khách (tên / SĐT)', 'chu'], ['kenh', 'Kênh', ['Điện thoại', 'Zalo', 'Messenger', 'Tại cửa hàng', 'Khác']], ['noi_dung', 'Nội dung', 'vb'], ['muc_do', 'Mức độ', ['Thường', 'Gấp']], ['xu_ly', 'Đã xử lý thế nào', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Mới', 'Đang xử lý', 'Đã xong']], ['xu_ly', 'Đã xử lý thế nào', 'chu?']] },
  khach_one: { nut: '+ Khách mới', ai: ['chu', 'ql', 'nv'],
    them: [['sdt', 'Số điện thoại', 'sdt'], ['ten_goi', 'Tên gọi', 'chu'], ['xung_ho', 'Xưng hô', ['anh/chị', 'anh', 'chị']], ['dia_chi', 'Địa chỉ', 'chu?'], ['khu_vuc', 'Khu vực', ['Hà Nội', 'Thanh Hóa', 'Khác']],
      ['nguon', 'Biết đến qua', ['Messenger', 'Zalo', 'Điện thoại', 'TikTok', 'Shopee', 'Giới thiệu', 'Khác']], ['ghi_chu', 'Ghi chú', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Hiệu lực', 'Đã hủy']], ['ten_goi', 'Tên gọi', 'chu'], ['dia_chi', 'Địa chỉ', 'chu?'], ['ghi_chu', 'Ghi chú', 'chu?']] },
  don_le_one: { nut: '+ Đơn khách lẻ', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['sdt', 'SĐT khách', 'sdt'], ['kenh', 'Kênh chốt', ['Messenger', 'Zalo', 'Điện thoại', 'Tại cửa hàng', 'Khác']], ['tong_tien', 'Tổng tiền đơn (đ)', 'tien'],
      ['thanh_toan', 'Thanh toán', ['Chưa thanh toán', 'Chuyển khoản', 'Tiền mặt / COD']], ['dia_chi_giao', 'Địa chỉ giao', 'chu?'], ['ghi_chu', 'Ghi chú', 'chu?']],
    dongSP: [['so_luong', 'SL', 'so']],
    sua: [['trang_thai', 'Trạng thái', ['Mới', 'Đã giao', 'Hủy']], ['thanh_toan', 'Thanh toán', ['Chưa thanh toán', 'Chuyển khoản', 'Tiền mặt / COD']], ['ghi_chu', 'Ghi chú', 'chu?']] },
  cham_soc_one: { nut: '+ Ghi chăm sóc', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['sdt', 'SĐT khách', 'sdt'], ['kenh', 'Kênh', ['Zalo', 'Điện thoại', 'Messenger', 'Khác']], ['ket_qua', 'Kết quả', ['Đã liên hệ', 'Có đơn', 'Hẹn lại', 'Không nghe máy', 'Không mua nữa', 'Bỏ qua']],
      ['y_kien', 'Khách nói gì', 'vb?'], ['hen_ngay', 'Hẹn ngày (nếu có)', 'ngay?']],
    sua: [['trang_thai', 'Trạng thái', ['Hiệu lực', 'Đã hủy']], ['y_kien', 'Khách nói gì', 'chu?']] },
  /* Kiểm tồn tại quầy (V-261219-07): chỉ số tồn từng SP → máy chủ đổ về tab Kiem_ton Sheet "Lên đơn máy" (máy lên đơn tự căn cứ số lượng) */
  kiem_ton_one: { nut: '+ Kiểm tồn', ai: ['chu', 'ql', 'nv'], checkDon: true,
    them: [['cua_hang', 'Cửa hàng', 'ch'], ['ngay', 'Ngày kiểm', 'ngay'], ['tep', 'Ảnh quầy', 'anh'], ['ghi_chu', 'Ghi chú', 'chu?']],
    dongSP: [['ton', 'Tồn', 'so']],
    sua: [['trang_thai', 'Trạng thái', ['Hiệu lực', 'Đã hủy']], ['ghi_chu', 'Ghi chú', 'chu?']] }
};
function dongSPHtml(f, x) {
  return `<div class="dsp">${oNhapGon(['san_pham', 'Sản phẩm', 'sp'], x && x.san_pham)}${f.dongSP.map((c) => oNhapGon(c, x && x[c[0]])).join('')}<button class="btn nho" type="button" onclick="this.parentNode.remove()">✕</button></div>`;
}
function oNhapGon(f, v) { return oNhap(f, v).replace(/^<label>.*?<\/label>/, '').replace('class="o"', `class="o" title="${esc(f[1])}" data-sp="1"`).replace(/data-k=/, 'data-c='); }
let DS_CHON = null;
async function dsChon() { if (DS_CHON) return DS_CHON; await apiDem('ds_chon', {}, (r) => { if (r.ok) DS_CHON = r; }); return DS_CHON || { san_pham: [], nguoi: [] }; }
function oNhap(f, gt) {
  const [k, nhan, kieu] = f; const v = gt == null ? '' : gt;
  let o;
  if (Array.isArray(kieu)) o = `<select class="o" data-k="${k}">${kieu.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  else if (kieu === 'sp' || kieu === 'nguoi' || kieu === 'nguoi?') { const ds = kieu === 'sp' ? DS_CHON.san_pham : DS_CHON.nguoi; o = `<select class="o" data-k="${k}">${kieu === 'nguoi?' ? '<option value="">—</option>' : '<option value="">— chọn —</option>'}${ds.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`; }
  else if (kieu === 'nguoi_nhieu') o = `<input type="hidden" data-k="${k}" value="${esc(v)}"><div class="loc" data-phong="${k}"></div><div class="loc" data-chon="${k}"></div><input class="o" data-gynv="${k}" data-nhieu="1" placeholder="Gõ tên người nhận, không cần dấu…" autocomplete="off">`;
  else if (kieu === 'nguoi_ct') o = `<input type="hidden" data-k="${k}" value="${esc(v)}"><input class="o" data-gynv="${k}" value="${esc(nhanNV(v))}" placeholder="Gõ tên người nhận, không cần dấu…" autocomplete="off">`;
  else if (kieu === 'pb?') o = `<select class="o" data-k="${k}"><option value="">—</option>${((DS_CHON && DS_CHON.phong_ban) || S.pb || []).map((b) => `<option ${b.ten === v ? 'selected' : ''}>${esc(b.ten)}</option>`).join('')}</select>`;
  else if (kieu === 'tep?') o = `<div><label class="btn nho">📎 Chọn file<input type="file" data-tep hidden></label> <span class="mut" data-tepn>Ảnh, PDF, Excel… tối đa 8 MB</span></div>`;
  else if (kieu === 'anh') o = `<div><label class="btn nho">📷 Chụp / chọn ảnh<input type="file" accept="image/*" capture="environment" data-tep data-batbuoc hidden></label> <span class="mut" data-tepn>Bắt buộc</span></div>`;
  else if (kieu === 'ch') o = `<input class="o" data-gych="1" data-k="${k}" value="${esc(v)}" placeholder="Gõ vài chữ tên cửa hàng…" autocomplete="off">`;
  else if (kieu === 'tien') o = `<input class="o" inputmode="numeric" data-k="${k}" value="${esc(v)}" placeholder="vd 1500000" oninput="this.nextElementSibling&&(this.nextElementSibling.textContent=(Number(this.value.replace(/\\D/g,''))||0).toLocaleString('vi-VN')+' đ')"><small class="mut"></small>`;
  else if (kieu === 'ngay') o = `<input type="date" class="o" data-k="${k}" value="${esc(String(v).slice(0, 10) || homNay())}">`;
  else if (kieu === 'so') o = `<input type="number" inputmode="decimal" min="0" step="any" class="o" data-k="${k}" value="${esc(v)}">`;
  else if (kieu === 'sdt') o = `<input class="o" type="tel" inputmode="tel" data-k="${k}" value="${esc(v)}" placeholder="09xx xxx xxx">`;
  else if (kieu === 'ngay?') o = `<input type="date" class="o" data-k="${k}" value="${esc(String(v).slice(0, 10))}">`;
  else if (kieu === 'vb' || kieu === 'vb?') o = `<textarea class="o" rows="3" data-k="${k}">${esc(v)}</textarea>`;
  else o = `<input class="o" data-k="${k}" value="${esc(v)}">`;
  return `<label>${esc(nhan)}${String(kieu).endsWith('?') ? '' : ' *'}</label>${o}`;
}
const layForm = () => {
  const o = Object.fromEntries([...document.querySelectorAll('#hop [data-k]')].map((x) => [x.dataset.k, x.value]));
  const dsp = [...document.querySelectorAll('#hop .dsp')];
  if (dsp.length) o.chi_tiet = dsp.map((d) => Object.fromEntries([...d.querySelectorAll('[data-c]')].map((x) => [x.dataset.c, x.value]))).filter((x) => x.san_pham);
  return o;
};
/* Người nhận việc (V-261216-13): họ tên — chức vụ, gõ không dấu; chọn xong tự điền Phòng / bộ phận + Khối (sửa được). Lưu vẫn là tên gọi. */
const nvCT = (g) => ((DS_CHON && DS_CHON.nguoi_ct) || []).find((x) => x.g === g);
const tenPB = (id) => { const b = ((DS_CHON && DS_CHON.phong_ban) || S.pb || []).find((x) => x.id === id); return b ? b.ten : id; };
function nhanNV(g) { const x = nvCT(g); return x ? `${x.ten}${x.cv ? ' — ' + x.cv : ''}` : (g || ''); }
function ganGoiYNV(root) {
  const ds = (DS_CHON && DS_CHON.nguoi_ct) || [];
  root.querySelectorAll('input[data-gynv]').forEach((inp) => {
    const an = root.querySelector(`[data-k="${inp.dataset.gynv}"]`);
    const bo = document.createElement('div'); bo.className = 'nvg'; inp.parentNode.insertBefore(bo, inp); bo.appendChild(inp);
    const gy = document.createElement('div'); gy.className = 'nvgy'; gy.hidden = true; bo.appendChild(gy);
    let kq = [];
    const nhieu = !!inp.dataset.nhieu, daChon = () => an.value.split('|').filter(Boolean);
    const veChon = () => { const o = root.querySelector(`[data-chon="${inp.dataset.gynv}"]`); if (!o) return;
      o.innerHTML = daChon().map((g) => `<button type="button" class="btn nho p" data-bo="${esc(g)}">${esc(g)} ✕</button>`).join('');
      o.querySelectorAll('[data-bo]').forEach((b) => (b.onclick = () => { an.value = daChon().filter((g) => g !== b.dataset.bo).join('|'); veChon(); })); };
    if (nhieu) veChon();
    // Cả phòng (anh 22/12): thêm mọi người của phòng, trừ Giám đốc và người đang giao; bỏ ai thì bấm ✕
    const oPhong = nhieu && root.querySelector(`[data-phong="${inp.dataset.gynv}"]`);
    if (oPhong) {
      const trong = (id) => ds.filter((x) => x.pb.includes(id) && x.cv !== 'Giám đốc' && x.g !== (S.toi || {}).ten_goi).map((x) => x.g);
      const phong = ((DS_CHON && DS_CHON.phong_ban) || S.pb || []).filter((b) => trong(b.id).length);
      oPhong.innerHTML = phong.length ? '<span class="mut">Cả phòng:</span>' + phong.map((b) => `<button type="button" class="btn nho" data-pb="${esc(b.id)}">${esc(b.ten)} (${trong(b.id).length})</button>`).join('') : '';
      oPhong.querySelectorAll('[data-pb]').forEach((b) => (b.onclick = () => { an.value = [...new Set([...daChon(), ...trong(b.dataset.pb)])].join('|'); veChon(); }));
    }
    const chon = (x) => { if (nhieu) { an.value = [...new Set([...daChon(), x.g])].join('|'); inp.value = ''; veChon(); } else { an.value = x.g; inp.value = nhanNV(x.g); } gy.hidden = true;
      const pb = root.querySelector('[data-k="bo_phan"]'), kh = root.querySelector('[data-k="khoi"]');
      if (pb && x.pb.length) pb.value = tenPB(x.pb[0]);
      if (kh && x.khoi && [...kh.options].some((o) => o.value === x.khoi)) kh.value = x.khoi; };
    const goiY = () => { const tu = boDauJ(inp.value).split(/\s+/).filter(Boolean); if (!nhieu) an.value = '';
      kq = ds.filter((x) => !(nhieu && daChon().includes(x.g))).filter((x) => { const t = boDauJ(x.ten + ' ' + x.g + ' ' + x.cv).split(/\s+/); return tu.every((w) => t.some((y) => y.startsWith(w))); }).slice(0, 40);
      gy.innerHTML = kq.map((x) => `<button type="button">${esc(nhanNV(x.g))} <span class="mut">· ${esc(x.pb.map(tenPB).join(', '))}</span></button>`).join('') || '<p class="mut">Không thấy người này.</p>';
      gy.querySelectorAll('button').forEach((b, i) => (b.onmousedown = (e) => { e.preventDefault(); chon(kq[i]); }));
      gy.hidden = false; };
    inp.addEventListener('input', goiY); inp.addEventListener('focus', goiY); inp.addEventListener('blur', () => setTimeout(() => (gy.hidden = true), 150));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !gy.hidden && kq.length) { e.preventDefault(); chon(kq[0]); } });
  });
  root.querySelectorAll('input[data-tep]').forEach((fi) => (fi.onchange = () => { const n = root.querySelector('[data-tepn]'); if (n) n.textContent = fi.files[0] ? fi.files[0].name : ''; }));
}
/* Ô cửa hàng: gợi ý gõ không dấu, khớp mọi chữ đã gõ (thay datalist — trước phải gõ đúng dấu; Lên đơn còn gắn sai mã nên không ra gì). V-261215-13 */
function ganGoiYCH(root, dsRieng) {
  const ds = dsRieng || (DS_CHON && DS_CHON.cua_hang) || [];
  root.querySelectorAll('input[data-gych]').forEach((inp) => {
    const bo = document.createElement('div'); bo.className = 'nvg'; inp.parentNode.insertBefore(bo, inp); bo.appendChild(inp);
    const gy = document.createElement('div'); gy.className = 'nvgy'; gy.hidden = true; bo.appendChild(gy);
    let kq = [];
    const chon = (t) => { inp.value = t; gy.hidden = true; inp.dispatchEvent(new Event('change')); };
    const goiY = () => { const tu = boDauJ(inp.value).split(/\s+/).filter(Boolean);
      kq = ds.filter((x) => { const b = boDauJ(x); return tu.every((w) => b.includes(w)); }).slice(0, 40);
      gy.innerHTML = kq.map((x) => `<button type="button">${esc(x)}</button>`).join('') || '<p class="mut">Không thấy cửa hàng này.</p>';
      gy.querySelectorAll('button').forEach((b, i) => (b.onmousedown = (e) => { e.preventDefault(); chon(kq[i]); }));
      gy.hidden = false; };
    inp.addEventListener('input', goiY); inp.addEventListener('focus', goiY); inp.addEventListener('blur', () => setTimeout(() => (gy.hidden = true), 150));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !gy.hidden && kq.length) { e.preventDefault(); e.stopImmediatePropagation(); chon(kq[0]); } });
  });
}
async function manNhap(body, ten, bangDoc, bangGhi) {
  const f = FORM[bangGhi];
  const duocGhi = f && f.ai.includes(S.toi.vai);
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">${esc(ten)}</h2><span class="sp"></span>${bangDoc === 'viec' ? `<div class="xem">${[['bang', 'Bảng'], ['kanban', 'Kanban'], ['lich', 'Lịch tháng'], ['gantt', 'Gantt'], ['tk', 'Thống kê']].map(([k, n]) => `<button class="btn nho ${(S.viecXem || 'bang') === k ? 'p' : ''}" data-xem="${k}">${n}</button>`).join('')}</div>` : ''}${duocGhi ? `<button class="btn o" id="them">${esc(f.nut)}</button>` : ''}</div>${bangGhi === 'hoa_don_one' ? '<div id="hdta"></div>' : ''}<div id="ds"><div class="tai">Đang tải…</div></div>`;
  const moForm = (gt, loi) => moFormGhi(bangGhi, gt, loi, () => { if ($('#ds')) veDsNhap(bangDoc, bangGhi); });
  if (duocGhi) $('#them').onclick = () => moForm();
  body.querySelectorAll('[data-xem]').forEach((b) => (b.onclick = () => { S.viecXem = b.dataset.xem; manNhap(body, ten, bangDoc, bangGhi); }));
  veDsNhap(bangDoc, bangGhi);
  if (bangGhi === 'hoa_don_one' && dsThieu().length) moThieuAnh();
}
/* Form ghi mới dùng chung (màn nhập + hồ sơ khách). gt = giá trị điền sẵn; xong = gọi sau khi lưu được. */
async function moFormGhi(bangGhi, gt, loi, xong) {
  if (bangGhi === 'hoa_don_one') return moFormHD(gt, loi, xong);
  let f = FORM[bangGhi];
  await dsChon();
  const ct = (gt && gt.chi_tiet && gt.chi_tiet.length) ? gt.chi_tiet : [null, null, null];
  const msk = (gt && gt._msk) || taoMsk(); let tepGiu = (gt && gt._tep) || null; // V-261222-03: bấm lại không ghi đôi, lỗi không mất ảnh
  hop(`<h3>${esc(f.nut.replace('+ ', ''))}</h3>${f.them.map((x) => oNhap(x, gt && gt[x[0]])).join('')}
    ${f.dongSP ? `<label>Sản phẩm *</label><div id="dsps">${ct.map((x) => dongSPHtml(f, x)).join('')}</div><button class="btn nho" type="button" id="themsp">+ Thêm dòng</button>` : ''}
    ${(gt && gt._an) ? Object.keys(gt._an).map((k) => `<input type="hidden" data-k="${esc(k)}" value="${esc(gt._an[k])}">`).join('') : ''}
    <div class="loi" id="hl">${esc(loi || '')}</div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="hok">Lưu</button></div>`);
  ganGoiYCH($('#hop')); ganGoiYNV($('#hop')); if (f.checkDon) ganCheckDon(f);
  if (tepGiu && $('#hop input[data-tep]')) $('#hl').insertAdjacentHTML('beforebegin', `<p class="mut">✓ Đã giữ lại file / ảnh vừa chọn (${esc(tepGiu.ten)})</p>`);
  if (f.dongSP) $('#themsp').onclick = () => $('#dsps').insertAdjacentHTML('beforeend', dongSPHtml(f));
  $('#hok').onclick = async () => {
    const dong = layForm();
    if ([...document.querySelectorAll('#hop input[data-gynv]')].some((x) => x.value.trim() && (x.dataset.nhieu || !dong[x.dataset.gynv]))) return ($('#hl').textContent = 'Gõ tên rồi chọn người trong danh sách gợi ý.');
    let tep = null; const fi = $('#hop input[data-tep]');
    if (fi && fi.dataset.batbuoc != null && !fi.files[0] && !tepGiu) return ($('#hl').textContent = 'Chụp ảnh trước rồi mới lưu.');
    if (fi && fi.files[0]) { $('#hok').disabled = true; try { tep = await docTep(fi.files[0]); } catch (x) { $('#hok').disabled = false; return ($('#hl').textContent = x.message || 'Không đọc được file'); } }
    else tep = tepGiu;
    const nhieuNguoi = bangGhi === 'viec_one' ? String(dong.nguoi_nhan || '').split('|').filter(Boolean) : [];
    if (bangGhi === 'viec_one' && !nhieuNguoi.length) { $('#hok').disabled = false; return ($('#hl').textContent = 'Chọn người nhận.'); }
    if (nhieuNguoi.length > 1 && !confirm(`Giao việc này cho ${nhieuNguoi.length} người: ${nhieuNguoi.join(', ')}?`)) { $('#hok').disabled = false; return; }
    dongHop(); bao(tep ? 'Đang lưu (kèm file)…' : 'Đang lưu…'); // đóng ngay, lưu ngầm; lỗi thì mở lại form kèm dữ liệu
    if (nhieuNguoi.length) return giaoNhieu(dong, nhieuNguoi, msk, tep, gt, xong);
    const r = await api('ghi', Object.assign({ bang: bangGhi, dong, ma_su_kien: msk }, tep ? { tep } : {}));
    if (!r.ok) { const an = gt && gt._an; return moFormGhi(bangGhi, Object.assign({}, dong, an ? { _an: an } : {}, { _msk: r.da_luu ? '' : msk, _tep: tep }), r.loi, xong); }
    bao('Đã lưu ' + r.ma + (r.so_dong > 1 ? ` (${r.so_dong} dòng)` : '') + (r.tong_tien ? ` · ${soVN(r.tong_tien)} đ` : '') + (r.thieu_gia && r.thieu_gia.length ? ` · CHƯA có giá: ${r.thieu_gia.join(', ')}` : '') + (r.day_len_don ? ` · ${r.day_len_don}` : '') + (r.cu_tt ? ` · Sheet cũ: ${r.cu_tt}${r.cu_tt === 'Đã lên Sheet cũ' ? ' ✅' : /^Lỗi/.test(r.cu_tt) ? '' : ' (máy tự gửi trong ~1 phút)'}` : '') + (r.cu_canh_bao ? ` · ⚠️ ${r.cu_canh_bao}` : ''));
    if (bangGhi === 'don_dat_one') guiDonKho(r.ma);
    if (xong) xong(r);
  };
}
/* Một việc giao nhiều người (anh 22/12): mỗi người một dòng riêng, tự nhận / báo xong. Mã sự kiện theo người → bấm lại không ghi đôi. */
async function giaoNhieu(dong, ds, msk, tep, gt, xong) {
  const hong = []; let loi = '';
  for (const g of ds) {
    const x = nvCT(g), d = Object.assign({}, dong, { nguoi_nhan: g });
    // nhiều người khác phòng: mỗi dòng mang phòng / khối của người đó
    if (ds.length > 1 && x) { if (x.pb.length) d.bo_phan = tenPB(x.pb[0]); if (x.khoi && FORM.viec_one.them.some((f) => f[0] === 'khoi' && f[2].includes(x.khoi))) d.khoi = x.khoi; }
    const r = await api('ghi', Object.assign({ bang: 'viec_one', dong: d, ma_su_kien: `${msk}-${g}` }, tep ? { tep } : {}));
    if (!r.ok) { hong.push(g); loi = r.loi; }
  }
  if (hong.length) return moFormGhi('viec_one', Object.assign({}, gt, dong, { nguoi_nhan: hong.join('|'), _msk: msk, _tep: tep }), `Chưa giao được cho ${hong.join(', ')}: ${loi}`, xong);
  bao(ds.length > 1 ? `Đã giao việc cho ${ds.length} người: ${ds.join(', ')}` : `Đã giao việc cho ${ds[0]}`);
  if (xong) xong({ ok: true });
}
/* Đơn đặt → tab Don_bo_sung Sheet "Lên đơn máy" (V-261226-15). */
async function guiDonKho(ma) {
  const k = await api('don_gui', { ma });
  if (!k.ok) return bao(k.tam_thoi || k.loi.startsWith('Không kết nối') ? `${ma} chưa sang Sheet Lên đơn máy, máy sẽ tự gửi lại.` : `⚠️ ${ma} KHÔNG lên được: ${k.loi}`);
  if (k.da_gui) return;
  bao(`${ma} đã vào Sheet Lên đơn máy ✅ ${k.tinh ? '· cửa hàng tỉnh: báo CSKH gửi xe' : k.can_bam ? '· giao hôm nay: báo vận đơn bấm "Lên đơn bổ sung"' : `· vào phiếu sáng ${ddmmJ(k.ngay_giao)}`}`);
}
/* ---------- HÓA ĐƠN GIAO: form như app giao hàng cũ (V-261221-09) ----------
   Cửa hàng · dòng SP (SL · Giá · KL · Giao/Đổi/Tặng/Thu hồi/Hủy, cảnh báo lệch giá danh mục) · Tổng SP · CK % · VAT % · Thành tiền
   · Hình thức + trạng thái thanh toán · Ghi chú · Ảnh phiếu (bắt buộc) hoặc "Không chụp được" + lý do. Máy chủ tính lại tiền khi lưu. */
const HD_TT = ['Giao', 'Đổi', 'Tặng', 'Thu hồi', 'Hủy'];
let HD_GIA = { ch: '', gia: {} };
const hdCoGia = (tt) => tt === 'Giao' || tt === 'Thu hồi';
function hdDong(x) {
  x = x || {}; const tt = x.tinh_trang || 'Giao';
  return `<div class="hdr" data-tt="${esc(tt)}"><div class="hdr1">${oNhapGon(['san_pham', 'Sản phẩm', 'sp'], x.san_pham)}<button class="btn nho" type="button" data-xoa>✕</button></div>
    <div class="hdr2"><input class="o" data-c="so_luong" inputmode="decimal" placeholder="SL" title="Số lượng" value="${esc(x.so_luong || '')}"><input class="o" data-c="don_gia" inputmode="numeric" placeholder="Giá" title="Đơn giá" value="${esc(x.don_gia || '')}"><input class="o" data-c="kl" inputmode="decimal" placeholder="KL" title="Khối lượng" value="${esc(x.kl || '')}"></div>
    <div class="hdtt">${HD_TT.map((t) => `<button type="button" class="${t === tt ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div><div class="hdgia"></div></div>`;
}
/* Nháp hóa đơn đang nhập dở (V-261222-03): đóng app / mất mạng vẫn còn, kèm ảnh nếu máy đủ chỗ. */
const taoMsk = () => 'M' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const khoaNhap = () => 'one_nhap_hd|' + ((S.toi && S.toi.id) || '');
function docNhap() { try { const n = JSON.parse(localStorage.getItem(khoaNhap()) || 'null'); return n && Date.now() - n.luc < 2 * 864e5 ? n : null; } catch (e) { return null; } }
function xoaNhap() { try { localStorage.removeItem(khoaNhap()); } catch (e) {} }
function ghiNhap(n) {
  n.luc = Date.now();
  try { localStorage.setItem(khoaNhap(), JSON.stringify(n)); } catch (e) { try { localStorage.setItem(khoaNhap(), JSON.stringify(Object.assign({}, n, { tep: null }))); } catch (x) {} }
}
async function moFormHD(gt, loi, xong) {
  await dsChon();
  let khoiPhuc = false;
  if (!gt || !Object.keys(gt).length) {
    const n = docNhap();
    if (n && !(n.dang && Date.now() - n.dang < 100000)) { gt = Object.assign({}, n.dong, { _msk: n.msk, _tep: n.tep }); khoiPhuc = true;
      if (n.dang) loi = 'Phiếu này đã bấm Lưu nhưng chưa nhận phản hồi. Bấm Lưu lại sẽ không bị ghi đôi.'; }
  }
  gt = gt || {};
  const msk = gt._msk || taoMsk(); let tepGiu = gt._tep || null;
  // Dòng đầu để sẵn Nem chua — mã bán nhiều nhất (anh 22/12, V-261222-01); tên lấy từ danh mục MasterData
  const nemChua = ((DS_CHON && DS_CHON.san_pham) || []).find((x) => boDauJ(x) === 'nem chua');
  const ct = gt.chi_tiet && gt.chi_tiet.length ? gt.chi_tiet : [nemChua ? { san_pham: nemChua } : null];
  const chon = (k, ds, v) => `<select class="o" data-k="${k}">${ds.map((x) => `<option value="${esc(x[0])}" ${x[0] === (v || '') ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select>`;
  hop(`<h3>Hóa đơn giao</h3><div id="hdtaf"></div>
    ${khoiPhuc ? '<p class="mut">↺ Đã mở lại phiếu đang nhập dở. <button class="btn nho" type="button" id="hdmoi">Bỏ, nhập phiếu mới</button></p>' : ''}
    <label>Ngày *</label><input type="date" class="o" data-k="ngay" value="${esc(String(gt.ngay || '').slice(0, 10) || homNay())}">
    <label>🏪 Cửa hàng *</label><input class="o" data-gych="1" data-k="cua_hang" value="${esc(gt.cua_hang || '')}" placeholder="Gõ vài chữ tên cửa hàng…" autocomplete="off">
    <label>📦 Sản phẩm *</label><div id="hdds">${ct.map(hdDong).join('')}</div><button class="btn nho" type="button" id="hdthem">+ Thêm sản phẩm</button>
    <div class="hdtong"><div><span>Tổng sản phẩm</span><b id="hdsub">0 đ</b></div>
      <div><span>Chiết khấu</span><span><input class="o" data-k="ck_pt" inputmode="decimal" placeholder="0" value="${esc(gt.ck_pt || '')}"> % <b class="bad" id="hdck">- 0 đ</b></span></div>
      <div><label class="hdvat"><input type="checkbox" id="hdvatc" ${Number(gt.vat_pt) > 0 ? 'checked' : ''}> Cộng VAT 8%</label><input type="hidden" data-k="vat_pt" value="${Number(gt.vat_pt) > 0 ? 8 : ''}"><b id="hdvat">+ 0 đ</b></div>
      <div class="cuoi"><span>THÀNH TIỀN</span><b id="hdtot">0 đ</b></div></div>
    <label>💳 Hình thức thanh toán</label>${chon('hinh_thuc', [['', '— Chọn —'], ['Tiền mặt', 'Tiền mặt'], ['Chuyển khoản', 'Chuyển khoản'], ['Công nợ', 'Công nợ']], gt.hinh_thuc)}
    <label>Trạng thái thanh toán *</label>${chon('thanh_toan', [['Chưa thanh toán', 'Chưa thanh toán'], ['Đã thanh toán', 'Đã thanh toán'], ['Một phần', 'Một phần']], gt.thanh_toan || 'Chưa thanh toán')}
    <label>Ghi chú</label><input class="o" data-k="ghi_chu" value="${esc(gt.ghi_chu || '')}" placeholder="Ghi chú…">
    <label>📷 Ảnh phiếu hóa đơn * <span class="st s3">BẮT BUỘC</span></label>
    <div class="hdanh"><label class="btn p">📷 Chụp ảnh phiếu<input type="file" accept="image/*" capture="environment" data-tep hidden></label><button class="btn" type="button" id="hdkc">Không chụp được</button></div>
    <div class="mut" data-tepn></div><div id="hdkcb" ${gt.khong_anh ? '' : 'hidden'}><input class="o" data-k="khong_anh" value="${esc(gt.khong_anh || '')}" placeholder="Lý do không chụp được ảnh phiếu"></div>
    <div class="loi" id="hl">${esc(loi || '')}</div><div class="hang"><button class="btn" id="hdhuy">Hủy</button><button class="btn p" id="hok">Lưu hóa đơn</button></div>`);
  const h = $('#hop'), ds = $('#hdds'), chIn = h.querySelector('[data-k="cua_hang"]');
  ganGoiYCH(h);
  const so = (v) => Number(String(v || '').replace(/[.\s]/g, '').replace(',', '.')) || 0;
  const tinh = () => {
    let sub = 0, thu = 0, coGiao = false; // Thu hồi = số âm; phiếu chỉ có Thu hồi thì tổng âm, có Giao thì tổng chỉ tính Giao (V-261223-01)
    ds.querySelectorAll('.hdr').forEach((r) => {
      const tt = r.dataset.tt, sp = r.querySelector('[data-c="san_pham"]').value, g = so(r.querySelector('[data-c="don_gia"]').value), o = r.querySelector('.hdgia');
      const tien = Math.round(so(r.querySelector('[data-c="so_luong"]').value) * g); if (tt === 'Giao') { sub += tien; coGiao = true; } if (tt === 'Thu hồi') thu += tien;
      const dm = HD_GIA.ch === chIn.value.trim() ? HD_GIA.gia[sp] : null; o.innerHTML = '';
      if (tt === 'Giao' && sp && g > 0 && dm && Math.abs(g - dm) > 1) {
        o.innerHTML = `⚠ Danh mục: ${soVN(dm)} đ <button class="btn nho" type="button">Dùng giá danh mục</button>`;
        o.querySelector('button').onclick = () => { r.querySelector('[data-c="don_gia"]').value = dm; tinh(); };
      }
    });
    const ck = Math.round(sub * so(h.querySelector('[data-k="ck_pt"]').value) / 100), vat = Math.round((sub - ck) * so(h.querySelector('[data-k="vat_pt"]').value) / 100);
    $('#hdsub').textContent = soVN(sub) + ' đ'; $('#hdck').textContent = '- ' + soVN(ck) + ' đ'; $('#hdvat').textContent = '+ ' + soVN(vat) + ' đ'; $('#hdtot').textContent = soVN(coGiao || !thu ? sub - ck + vat : -Math.round(thu * (1 + so(h.querySelector('[data-k="vat_pt"]').value) / 100))) + ' đ';
  };
  const dienGia = (r) => { // giá trống → giá danh mục của cửa hàng (NV sửa được); Đổi / Tặng / Hủy không giá
    const sp = r.querySelector('[data-c="san_pham"]').value, gi = r.querySelector('[data-c="don_gia"]');
    if (!hdCoGia(r.dataset.tt)) { gi.value = ''; gi.disabled = true; return; } gi.disabled = false;
    if (!gi.value && sp && HD_GIA.ch === chIn.value.trim() && HD_GIA.gia[sp]) gi.value = HD_GIA.gia[sp];
  };
  const taiGia = async () => {
    const ch = chIn.value.trim(); if (!ch || HD_GIA.ch === ch) { ds.querySelectorAll('.hdr').forEach(dienGia); return tinh(); }
    const r = await api('gia_ch', { cua_hang: ch }); if (!r.ok || chIn.value.trim() !== ch) return;
    HD_GIA = { ch, gia: r.gia || {} }; ds.querySelectorAll('.hdr').forEach(dienGia); tinh();
  };
  const ganDong = (r) => {
    r.querySelector('[data-xoa]').onclick = () => { if (ds.querySelectorAll('.hdr').length > 1) { r.remove(); tinh(); } else bao('Cần ít nhất 1 sản phẩm'); };
    r.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { r.dataset.tt = b.dataset.t; r.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); dienGia(r); tinh(); }));
    r.querySelector('[data-c="san_pham"]').onchange = () => { r.querySelector('[data-c="don_gia"]').value = ''; dienGia(r); tinh(); };
    r.querySelectorAll('input').forEach((i) => (i.oninput = tinh));
    dienGia(r);
  };
  ds.querySelectorAll('.hdr').forEach(ganDong);
  $('#hdthem').onclick = () => { ds.insertAdjacentHTML('beforeend', hdDong()); ganDong(ds.lastElementChild); };
  h.querySelector('[data-k="ck_pt"]').oninput = tinh;
  $('#hdvatc').onchange = () => { h.querySelector('[data-k="vat_pt"]').value = $('#hdvatc').checked ? 8 : ''; tinh(); }; // VAT tích chọn 8% (V-261222-01)
  chIn.addEventListener('change', taiGia); chIn.addEventListener('blur', () => setTimeout(taiGia, 200));
  const fi = h.querySelector('input[data-tep]'), khung = h.querySelector('.k2');
  const layDong = () => {
    const dong = Object.fromEntries([...h.querySelectorAll('[data-k]')].map((x) => [x.dataset.k, x.value]));
    dong.chi_tiet = [...ds.querySelectorAll('.hdr')].map((r) => Object.assign({ tinh_trang: r.dataset.tt }, Object.fromEntries([...r.querySelectorAll('[data-c]')].map((x) => [x.dataset.c, x.value])))).filter((x) => x.san_pham);
    return dong;
  };
  const luuNhap = () => { if (!khung.isConnected) return; const d = layDong(); if (d.cua_hang || tepGiu || d.chi_tiet.some((x) => x.so_luong)) ghiNhap({ dong: d, msk, tep: tepGiu }); };
  ['input', 'change', 'click'].forEach((ev) => khung.addEventListener(ev, (e) => { if (!e.target.closest('#hok, #hdhuy, #hdmoi')) setTimeout(luuNhap, 0); }));
  if (tepGiu) h.querySelector('[data-tepn]').textContent = '✓ Đã giữ ảnh vừa chụp';
  fi.onchange = async () => {
    if (!fi.files[0]) return;
    $('#hdkcb').hidden = true; h.querySelector('[data-k="khong_anh"]').value = ''; h.querySelector('[data-tepn]').textContent = 'Đang đọc ảnh…';
    try { tepGiu = await docTep(fi.files[0]); h.querySelector('[data-tepn]').textContent = '✓ ' + fi.files[0].name; luuNhap();
      const giu = tepGiu, xau = await kiemAnh(giu); if (!xau || tepGiu !== giu || !khung.isConnected) return;
      const o = h.querySelector('[data-tepn]'); o.innerHTML = `<div class="nhacanh"><b>⚠️ ${NHAC_ANH[xau]}</b> — chụp lại cho rõ số trên phiếu.<br><button class="btn nho p" type="button" data-cl>📷 Chụp lại</button> <button class="btn nho" type="button" data-vd>Vẫn dùng ảnh này</button></div>`;
      o.querySelector('[data-cl]').onclick = () => { fi.value = ''; fi.click(); }; o.querySelector('[data-vd]').onclick = () => { o.textContent = '✓ Đã giữ ảnh'; };
    }
    catch (x) { tepGiu = null; h.querySelector('[data-tepn]').textContent = x.message || 'Không đọc được ảnh — chụp lại.'; }
  };
  $('#hdkc').onclick = () => { $('#hdkcb').hidden = false; tepGiu = null; fi.value = ''; h.querySelector('[data-tepn]').textContent = ''; h.querySelector('[data-k="khong_anh"]').focus(); };
  $('#hdhuy').onclick = () => { xoaNhap(); dongHop(); };
  veNhacAnh();
  if ($('#hdmoi')) $('#hdmoi').onclick = () => { xoaNhap(); moFormHD(null, '', xong); };
  taiGia();
  $('#hok').onclick = async () => {
    const dong = layDong();
    if (!dong.cua_hang) return ($('#hl').textContent = 'Chọn cửa hàng.');
    if (!dong.chi_tiet.length) return ($('#hl').textContent = 'Chọn ít nhất 1 sản phẩm.');
    if (dong.chi_tiet.some((x) => !(so(x.so_luong) > 0))) return ($('#hl').textContent = 'Dòng sản phẩm nào cũng cần số lượng.');
    if (!tepGiu && !dong.khong_anh.trim()) return ($('#hl').textContent = 'Chụp ảnh phiếu, hoặc bấm "Không chụp được" và ghi lý do.');
    const tep = tepGiu;
    const gui = async (vanLuu) => {
    ghiNhap({ dong, msk, tep, dang: Date.now() });
    dongHop(); bao('Đang lưu hóa đơn…');
    const r = await api('ghi', Object.assign({ bang: 'hoa_don_one', dong, ma_su_kien: msk }, tep ? { tep } : {}, vanLuu ? { van_luu: 1 } : {}));
    if (!r.ok && r.trung) { // giống hệt đơn đã có → hỏi lại, không chặn (V-261223-01)
      ghiNhap({ dong, msk, tep }); const t = r.trung;
      hop(`<h3 class="bad">Có thể nhập trùng</h3><p><b>${esc(dong.cua_hang)}</b> ngày ${esc(ddmmJ(dong.ngay))} đã có đơn cùng sản phẩm và số lượng.</p>
        <div class="panel" id="hdtr" hidden><b>${esc(t.ma)}</b> · ${esc(t.nguoi)}${t.ds.map((x) => `<div>${esc(x.san_pham)} · ${esc(x.tinh_trang)} · ${esc(x.so_luong)}</div>`).join('')}${/^https:/.test(t.anh || '') ? `<a href="${esc(t.anh)}" target="_blank" rel="noopener">📷 Xem ảnh phiếu</a>` : ''}</div>
        <div class="hang" style="flex-wrap:wrap"><button class="btn" id="hdtrx">Xem đơn đã có</button><button class="btn" id="hdtrl">Vẫn lưu</button><button class="btn p" id="hdtrq">Quay lại</button></div>`);
      $('#hdtrx').onclick = () => { $('#hdtr').hidden = !$('#hdtr').hidden; }; $('#hdtrl').onclick = () => gui(true);
      $('#hdtrq').onclick = () => moFormHD(Object.assign({}, dong, { _msk: msk, _tep: tep }), '', xong); return;
    }
    if (!r.ok) {
      if (r.da_luu) xoaNhap(); else ghiNhap({ dong, msk, tep });
      return moFormHD(Object.assign({}, dong, { _msk: r.da_luu ? '' : msk, _tep: tep }), r.loi, xong);
    }
    const n = docNhap(); if (n && n.msk === msk) xoaNhap();
    bao('Đã lưu ' + r.ma + ` · ${soVN(r.tong_tien || 0)} đ` + (r.cu_tt ? ' · đang gửi sang Sheet cũ…' : ''));
    if (r.cu_tt) hdGuiNen(r.ma);
    taiThieuAnh();
    if (xong) xong(r);
    };
    gui(false);
  };
}
/* Ảnh tối / nhòe (V-261223-01): đo ngay trên máy, chỉ nhắc. Ngưỡng đo từ 90 ảnh phiếu thật: sáng 131–180, nét giữa 1.566; làm mờ thử còn < 14. */
function kiemAnh(tep) {
  return new Promise((ok) => {
    const img = new Image(); img.onerror = () => ok('');
    img.onload = () => {
      try {
        const k = Math.min(1, 800 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k), c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
        let tong = 0; for (let i = 0; i < g.length; i++) { g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; tong += g[i]; }
        if (tong / g.length < 60) return ok('toi');
        const o = Array.from({ length: 64 }, () => [0, 0, 0]); // độ nét từng ô 8×8, lấy mức ở 3/4: phiếu chỉ chiếm một phần ảnh vẫn đúng
        for (let y = 1; y < h - 1; y++) for (let z = 1; z < w - 1; z++) { const i = y * w + z, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w], q = o[((y * 8 / h) | 0) * 8 + ((z * 8 / w) | 0)]; q[0]++; q[1] += l; q[2] += l * l; }
        const v = o.map((q) => (q[0] ? q[2] / q[0] - (q[1] / q[0]) ** 2 : 0)).sort((a, b) => a - b);
        ok(v[48] < 60 ? 'nhoe' : '');
      } catch (e) { ok(''); }
    };
    img.src = `data:${tep.mime};base64,${tep.b64}`;
  });
}
const NHAC_ANH = { toi: 'Ảnh quá tối', nhoe: 'Ảnh bị nhòe' };
/* Phiếu thiếu ảnh (V-261222-03): danh sách + chụp bổ sung; nhắc trước khi kết ca. */
const nhanNo = (x) => 'Nợ phiếu · ' + (x.con < 0 ? `quá hạn ${-x.con} ngày` : x.con ? `còn ${x.con} ngày` : 'hạn hôm nay');
async function moNoPhieu() { // quản lý: đơn giao nợ phiếu quá hạn của mọi người
  const r = await api('hd_thieu_anh'); if (!r.ok) return bao(r.loi); const ds = r.qua_han || [];
  hop(`<h3>🧾 Đơn giao nợ phiếu quá hạn (${ds.length})</h3>${ds.map((x) => `<div style="margin:8px 0"><b>${esc(x.cua_hang)}</b> <span class="st s3">${nhanNo(x)}</span><br><span class="mut">${esc(x.nguoi)} · ${esc(ddmmJ(x.ngay))} · ${esc(x.ma)}${x.ly_do ? ' · ' + esc(x.ly_do) : ''}</span></div>`).join('') || '<p class="mut">Không còn đơn nào quá hạn.</p>'}<div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
}
function htmlThieuAnh(ds) {
  return ds.map((x) => `<div class="hang" style="justify-content:space-between;align-items:center;margin:6px 0"><span><b>${esc(x.cua_hang)}</b><br><span class="mut">${esc(ddmmJ(x.ngay))} · ${esc(x.ma)}${S.toi && S.toi.vai === 'chu' ? ' · ' + esc(x.nguoi) : ''}${x.ly_do ? ' · ' + esc(x.ly_do) : ''}</span>${x.no ? `<br><span class="st ${x.con < 0 ? 's3' : 's2'}">${nhanNo(x)}</span>` : ''}</span>
    <label class="btn nho p">📷 Chụp<input type="file" accept="image/*" capture="environment" data-ta="${esc(x.ma)}" hidden></label></div>`).join('');
}
function ganThieuAnh(goc, xong) {
  goc.querySelectorAll('[data-ta]').forEach((i) => (i.onchange = async () => {
    if (!i.files[0]) return;
    const ma = i.dataset.ta; bao('Đang gửi ảnh…');
    let tep; try { tep = await docTep(i.files[0]); } catch (x) { return bao(x.message || 'Không đọc được ảnh'); }
    const xau = await kiemAnh(tep); if (xau && !confirm(`${NHAC_ANH[xau]}. Bấm "Hủy" để chụp lại, "OK" để vẫn dùng ảnh này.`)) { i.value = ''; return bao('Bấm Chụp để chụp lại.'); }
    const r = await api('hd_anh', { ma, tep }); if (!r.ok) return bao(r.loi);
    THIEU.ds = dsThieu().filter((x) => x.ma !== ma); try { localStorage.setItem(khoaThieu(), JSON.stringify(THIEU.ds)); } catch (e) {}
    bao('Đã bổ sung ảnh ' + ma); veNhacAnh(); hdGuiNen(ma); xong(); taiThieuAnh();
  }));
}
/* Treo nhắc đến khi bổ sung đủ (V-261222-04): số đỏ trên nút 🧾, dải đỏ ở màn + form hóa đơn, hộp nhắc mỗi lần vào. */
let THIEU = { id: '', ds: [] };
const coHoaDon = () => !!S.toi && (S.toi.vai === 'chu' || (S.toi.phong_ban || []).some((x) => x === 'kinh-doanh' || x === 'giao-van'));
const khoaThieu = () => 'one_thieu|' + ((S.toi && S.toi.id) || '');
function dsThieu() { // bản đang nhớ trên máy — hiện ngay, không chờ máy chủ
  const id = (S.toi && S.toi.id) || '';
  if (THIEU.id !== id) { let ds = []; try { ds = JSON.parse(localStorage.getItem(khoaThieu()) || '[]'); } catch (e) {} THIEU = { id, ds }; }
  return THIEU.ds;
}
function moThieuAnh(tiep) { // tiep = làm gì khi bấm "Để sau" / đã bổ sung xong
  const ds = dsThieu(); if (!ds.length) { dongHop(); if (tiep) tiep(); return; }
  hop(`<h3 class="bad">⚠️ Còn ${ds.length} phiếu THIẾU ẢNH</h3><p class="mut">Chụp bổ sung ngay. Nhắc này còn treo đến khi đủ ảnh.</p>${htmlThieuAnh(ds)}<div class="hang"><button class="btn" id="tadesau">${tiep ? 'Để sau, nhập phiếu' : 'Để sau'}</button></div>`);
  $('#tadesau').onclick = () => { dongHop(); if (tiep) tiep(); };
  ganThieuAnh($('#hop'), () => moThieuAnh(tiep));
}
const htmlDaiThieu = (n) => `<button type="button" class="daido">⚠️ ${n} phiếu thiếu ảnh — bấm để bổ sung</button>`;
function veNhacAnh() {
  const n = dsThieu().length, so = $('#fabta'), o = $('#hdta'), f = $('#hdtaf');
  if (so) { so.textContent = n || ''; so.hidden = !n; }
  if (o) { o.innerHTML = n ? htmlDaiThieu(n) : ''; if (n) o.firstChild.onclick = () => moThieuAnh(); }
  if (f) f.innerHTML = n ? htmlDaiThieu(n) : ''; // trong form: bấm vào thì mở danh sách rồi quay lại form (nháp còn nguyên)
  if (f && n) f.firstChild.onclick = () => moThieuAnh(() => moFormHD(null));
}
async function taiThieuAnh() {
  if (!coHoaDon()) return [];
  const id = S.toi.id, r = await api('hd_thieu_anh');
  if (r.ok && S.toi && S.toi.id === id) { THIEU = { id, ds: r.ds }; try { localStorage.setItem(khoaThieu(), JSON.stringify(r.ds)); } catch (e) {} veNhacAnh(); }
  return dsThieu();
}
/* Gửi sang Sheet cũ NGAY sau khi lưu / sửa, chạy nền (V-261222-02). Không gọi được thì máy chủ vẫn tự gửi theo lịch. */
async function hdGuiNen(ma) {
  const r = await api('hd_gui', { ma });
  if (r.ok && r.cu_tt === 'Đã lên Sheet cũ') { bao(ma + ' đã lên Sheet cũ ✅' + (r.canh_bao ? ' · ⚠️ ' + r.canh_bao : '')); if ($('#ds') && DS_BANG === 'hoa_don_one') veDsNhap('hoa_don_one', 'hoa_don_one'); }
  else if (r.ok && /^Lỗi/.test(r.cu_tt || '')) bao(ma + ' · ' + r.cu_tt);
}
/** Bảng Hóa đơn giao: gộp 1 phiếu 1 dòng; bấm "Xem" ra chi tiết từng sản phẩm (V-261221-09). */
function hdGop(dong) {
  const m = new Map();
  dong.forEach((d) => { if (!m.has(d.ma)) m.set(d.ma, []); m.get(d.ma).push(d); });
  return [...m.values()].map((ds) => { const d = ds[0];
    return { ma: d.ma, ngay: d.ngay, cua_hang: d.cua_hang, nguoi_tao: d.nguoi_tao, san_pham: `${ds.length} SP: ${ds.map((x) => x.san_pham).join(', ')}`,
      tong_cuoi: d.tong_cuoi !== '' && d.tong_cuoi != null ? soVN(Number(d.tong_cuoi)) : soVN(ds.reduce((a, x) => a + (x.tinh_trang === 'Giao' ? Number(x.thanh_tien) || 0 : 0), 0)),
      thanh_toan: d.thanh_toan, hinh_thuc: d.hinh_thuc || '', trang_thai: d.trang_thai, cu_tt: d.cu_tt, anh: d.anh || (d.khong_anh ? 'Không chụp: ' + d.khong_anh : ''), ghi_chu: d.ghi_chu, _ds: ds,
      _goc: d }; });
}
function hdXem(g) {
  const ds = g._ds, d = ds[0], t = (v) => (v === '' || v == null ? '' : soVN(Number(v)));
  hop(`<h3>${esc(d.ma)} · ${esc(d.cua_hang)}</h3><p class="mut">${esc(ddmmJ(String(d.ngay).slice(0, 10)))} · ${esc(d.nguoi_tao)} · ${esc(d.trang_thai)} · Sheet cũ: ${esc(d.cu_tt || '')}</p>
    <div class="cuon"><table><thead><tr><th>Sản phẩm</th><th>Loại</th><th class="so">SL</th><th class="so">KL</th><th class="so">Giá</th><th class="so">Thành tiền</th></tr></thead><tbody>
    ${ds.map((x) => `<tr><td>${esc(x.san_pham)}</td><td>${esc(x.tinh_trang)}</td><td class="so">${esc(x.so_luong)}</td><td class="so">${esc(x.kl || '')}</td><td class="so">${t(x.don_gia)}</td><td class="so">${t(x.thanh_tien)}</td></tr>`).join('')}</tbody></table></div>
    <div class="hdtong"><div><span>Chiết khấu ${esc(d.ck_pt || 0)}%</span><b>- ${t(d.ck_tien || 0)} đ</b></div><div><span>VAT ${esc(d.vat_pt || 0)}%</span><b>+ ${t(d.vat_tien || 0)} đ</b></div><div class="cuoi"><span>THÀNH TIỀN</span><b>${esc(g.tong_cuoi)} đ</b></div></div>
    <p>Thanh toán: <b>${esc(d.thanh_toan)}</b>${d.hinh_thuc ? ' · ' + esc(d.hinh_thuc) : ''}${d.ghi_chu ? ' · ' + esc(d.ghi_chu) : ''}</p>
    ${d.anh ? `<p><a href="${esc(d.anh)}" target="_blank" rel="noopener">📷 Xem ảnh phiếu</a></p>` : d.khong_anh ? `<p class="mut">Không chụp được ảnh: ${esc(d.khong_anh)}</p>` : ''}
    <div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
}
/* Kiểm tồn: nút "Check đơn" — mã giao gần nhất của CH (ld_goi_y.ma_gan_nhat, 62 ngày) + đưa mã vào danh sách kiểm (V-261219-07) */
function ganCheckDon(f) {
  const inp = $('#hop [data-k="cua_hang"]'); if (!inp) return;
  (inp.closest('.nvg') || inp).insertAdjacentHTML('afterend', '<button class="btn nho" type="button" id="ckd" style="margin-top:6px">🔎 Check đơn</button><div id="ckdkq"></div>');
  $('#ckd').onclick = async () => {
    const ch = inp.value.trim(), o = $('#ckdkq'); if (!ch) { o.innerHTML = '<p class="mut">Chọn cửa hàng trước.</p>'; return; }
    o.innerHTML = '<p class="mut">Đang tải…</p>';
    const r = await api('ld_goi_y', { cua_hang: ch }); if (!$('#ckdkq')) return;
    if (!r.ok) { o.innerHTML = `<p class="loi">${esc(r.loi)}</p>`; return; }
    const ds = r.ma_gan_nhat || [], nay = homNay(), coDM = (sp) => ((DS_CHON && DS_CHON.san_pham) || []).includes(sp);
    if (!ds.length) { o.innerHTML = '<p class="mut">Chưa giao trong 62 ngày.</p>'; return; }
    const cach = (d) => Math.round((Date.parse(nay) - Date.parse(d)) / 864e5);
    o.innerHTML = `<div class="panel" style="margin:6px 0;padding:8px"><b>Mã giao gần nhất · 62 ngày qua</b>${ds.map((x) => `<div style="display:flex;flex-wrap:wrap;gap:2px 8px;padding:5px 0;border-bottom:1px solid #eef2ee"><span style="flex:1 1 100%;min-width:0">${esc(x.sp)}${coDM(x.sp) ? '' : ' <span class="mut">(ngoài danh mục)</span>'}</span><span class="mut">giao ${esc(ddmmJ(x.ngay))} · ${cach(x.ngay)} ngày trước · SL ${soVN(x.sl)}</span></div>`).join('')}<button class="btn nho p" type="button" id="ckdua" style="margin-top:6px">Đưa các mã này vào danh sách kiểm</button></div>`;
    $('#ckdua').onclick = () => {
      const box = $('#dsps'), co = new Set([...box.querySelectorAll('[data-c="san_pham"]')].map((x) => x.value).filter(Boolean));
      box.querySelectorAll('.dsp').forEach((d) => { if (!d.querySelector('[data-c="san_pham"]').value) d.remove(); });
      let n = 0; ds.forEach((x) => { if (coDM(x.sp) && !co.has(x.sp)) { box.insertAdjacentHTML('beforeend', dongSPHtml(f, { san_pham: x.sp })); n++; } });
      bao(n ? `Đã thêm ${n} mã — nhập tồn từng mã.` : 'Các mã đã có trong danh sách.');
    };
  };
}
let DS_BANG = ''; // bảng đang hiện ở #ds (để vẽ lại sau khi gửi nền xong)
async function veDsNhap(bangDoc, bangGhi) {
  const f = FORM[bangGhi]; DS_BANG = bangDoc; if (bangDoc === 'hoa_don_one') { veNhacAnh(); taiThieuAnh(); }
  await apiDem('bang', { bang: bangDoc, gioi_han: 200 }, (r, cu) => {
    const ds = $('#ds'); if (!ds) return;
    if (!r.ok) { ds.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    if (!r.dong.length) { ds.innerHTML = '<div class="panel trong">Chưa có dòng nào.</div>'; return; }
    if (bangDoc === 'viec' && ['lich', 'gantt', 'tk'].includes(S.viecXem)) { veViecKhac(ds, r.dong, S.viecXem); return; }
    if (bangDoc === 'viec' && S.viecXem === 'kanban') {
      const cotK = ['Chờ nhận', 'Đang làm', 'Xin gia hạn', 'Chờ duyệt', 'Xong'];
      const nhom = (t) => (/hoan thanh|xong/.test(boDauJ(t)) ? 'Xong' : /gia han/.test(boDauJ(t)) ? 'Xin gia hạn' : /cho duyet/.test(boDauJ(t)) ? 'Chờ duyệt' : /dang lam/.test(boDauJ(t)) ? 'Đang làm' : /huy/.test(boDauJ(t)) ? '' : 'Chờ nhận');
      const nay = homNay(), tuanTruoc = truNgay(7);
      ds.innerHTML = `<div class="kanban">${cotK.map((k) => { const the = r.dong.filter((d) => nhom(d.trang_thai) === k && (k !== 'Xong' || String(d.tao_luc).slice(0, 10) >= tuanTruoc));
        return `<div class="kcot"><h4>${k} <span class="mut">${the.length}</span></h4>${the.map((d) => { const han = String(d.han || '').slice(0, 10); return `<div class="kthe ${han && han < nay && k !== 'Xong' ? 'tre' : ''}"><b>${esc(d.viec)}</b><p class="mut">${esc(d.nguoi_nhan)}${han ? ' · hạn ' + esc(han.slice(5)) : ''} · ${esc(d._nguon)}</p></div>`; }).join('')}</div>`; }).join('')}</div>`;
      return;
    }
    if (bangDoc === 'hoa_don_one') r = Object.assign({}, r, { dong: hdGop(r.dong), hd: 1 });
    const an = new Set(['tao_luc', 'sua_luc', 'sua_boi', 'giaoviec_ma', 'tep', 'nguon', 'khoi', 'bat_dau', 'tep_id', 'tep_mime', 'cu_anh', 'cu_luc']);
    const cot = Object.keys(r.dong[0]).filter((c) => !c.startsWith('_') && !an.has(c));
    const coNguon = '_nguon' in r.dong[0];
    const suaDuoc = (d) => f && f.sua && (bangDoc === bangGhi || d._nguon === 'One') && (!f.suaVai || f.suaVai.includes(S.toi.vai)) && (S.toi.vai === 'chu' || (f.suaPb ? (S.toi.phong_ban || []).some((x) => f.suaPb.includes(x)) : f.ai.includes(S.toi.vai) && (S.toi.vai !== 'nv' || d.nguoi_tao === S.toi.ten_goi)));
    ds.innerHTML = `<div class="panel"><p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${r.hd ? soVN(r.dong.length) + ' phiếu (gần nhất) · bấm Xem để thấy từng sản phẩm' : soVN(r.tong) + ' dòng'}${coNguon ? ' · gộp việc hệ cũ và việc giao trên One' : ''}</p><div class="cuon"><table><thead><tr>${coNguon ? '<th>Nguồn</th>' : ''}${cot.map((c) => `<th>${esc((r.hd && NHAN_COT[c]) || c.replace(/_/g, ' '))}</th>`).join('')}<th></th></tr></thead><tbody>
      ${r.dong.map((d, i) => `<tr>${coNguon ? `<td><span class="st ${d._nguon === 'One' ? 's1' : 's4'}">${esc(d._nguon)}</span></td>` : ''}${cot.map((c) => `<td title="${esc(d[c])}">${esc(String(d[c]).replace(/^(\d{4}-\d\d-\d\d)T/, '$1 ').replace(/^(\d{4}-\d\d-\d\d \d\d:\d\d):00$/, '$1'))}</td>`).join('')}<td>${r.hd ? `<button class="btn nho" data-xemhd="${i}">Xem</button> ` : ''}${suaDuoc(d._goc || d) && (i === 0 || r.dong[i - 1].ma !== d.ma) ? `<button class="btn nho" data-s="${i}">Sửa</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
    ds.querySelectorAll('[data-xemhd]').forEach((b) => (b.onclick = () => hdXem(r.dong[Number(b.dataset.xemhd)])));
    ds.querySelectorAll('[data-s]').forEach((b) => (b.onclick = async () => {
      const d = r.dong[Number(b.dataset.s)]._goc || r.dong[Number(b.dataset.s)]; await dsChon();
      hop(`<h3>Sửa ${esc(d.ma)}</h3>${f.sua.map((x) => oNhap(x, d[x[0]])).join('')}<div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="hok">Lưu</button></div>`);
      $('#hok').onclick = async () => {
        const moi = layForm(); Object.keys(moi).forEach((k) => { if (moi[k] === String(d[k] == null ? '' : d[k])) delete moi[k]; });
        if (!Object.keys(moi).length) return dongHop();
        dongHop(); bao('Đang lưu…');
        const k = await api('sua', { bang: bangGhi, ma: d.ma, moi });
        if (!k.ok) return bao('Chưa sửa được: ' + k.loi);
        bao('Đã sửa.' + (k.cu_tt ? ' Sheet cũ: ' + k.cu_tt : '')); if ($('#ds')) veDsNhap(bangDoc, bangGhi);
        if (bangGhi === 'hoa_don_one' && k.cu_tt) hdGuiNen(d.ma);
      };
    }));
  });
}

/* ---------- ĐỀ XUẤT: QL gửi → anh quyết → QL báo xong → anh xác nhận; chuỗi nhận xét ---------- */
const stDx = (x) => (/Hoàn thành|^OK|Duyệt/.test(x) ? 's1' : /Bỏ|Không/.test(x) ? 's3' : /Báo xong/.test(x) ? 's4' : 's2');
async function manDeXuat(body) {
  const chu = S.toi.vai === 'chu', ql = S.toi.vai === 'ql';
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Đề xuất</h2><span class="sp"></span>
    <select class="o" id="dxloc" style="width:auto"><option value="mo">Đang mở</option><option value="het">Tất cả</option></select>
    ${chu || ql ? '<button class="btn o" id="dxgui">+ Gửi đề xuất</button>' : ''}</div><div id="ds"><div class="tai">Đang tải…</div></div>`;
  if ($('#dxgui')) $('#dxgui').onclick = () => {
    hop(`<h3>Gửi đề xuất lên anh</h3><label>Nội dung *</label><textarea class="o" rows="3" data-k="noi_dung"></textarea><label>Lý do</label><input class="o" data-k="ly_do"><label>Cần gì</label><input class="o" data-k="can_gi"><label>Hạn mong muốn</label><input type="date" class="o" data-k="han_mong_muon"><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="hok">Gửi</button></div>`);
    $('#hok').onclick = async () => { const d = layForm(); $('#hok').disabled = true; const r = await api('ghi', { bang: 'de_xuat_one', dong: d }); if (!r.ok) { $('#hok').disabled = false; return ($('#hl').textContent = r.loi); } dongHop(); bao('Đã gửi ' + r.ma); manDeXuat(body); };
  };
  $('#dxloc').onchange = () => veDx();
  const [cu, moi, qd, nx, nxCu] = await Promise.all(['de_xuat', 'de_xuat_one', 'quyet_de_xuat', 'nhan_xet_one', 'nhan_xet'].map((b) => api('bang', { bang: b, gioi_han: 1000 })));
  if (!$('#ds')) return;
  if (!cu.ok && !moi.ok) { $('#ds').innerHTML = `<div class="panel bad">${esc(cu.loi || moi.loi)}</div>`; return; }
  const qMoi = {}; (qd.dong || []).slice().reverse().forEach((q) => { qMoi[q.de_xuat_ma] = q; }); // quyết mới nhất
  const nxTheo = {}; [...(nxCu.dong || []).map((x) => ({ ma_goc: x.ma_goc, nguoi: x.nguoi, luc: x.luc, noi_dung: x.noi_dung })), ...(moi.ok ? nx.dong || [] : []).map((x) => ({ ma_goc: x.ma_goc, nguoi: x.nguoi_tao, luc: x.tao_luc, noi_dung: x.noi_dung }))]
    .forEach((x) => (nxTheo[x.ma_goc] = nxTheo[x.ma_goc] || []).push(x));
  const ds = [
    ...(moi.dong || []).map((d) => ({ ma: d.ma, mot: true, nguoi: d.nguoi_tao, luc: d.tao_luc, noi_dung: d.noi_dung, ly_do: d.ly_do, can_gi: d.can_gi, han: d.han_mong_muon, tt: d.trang_thai, gc: d.ghi_chu_anh })),
    ...(cu.dong || []).map((d) => { const q = qMoi[d.ma]; return { ma: d.ma, mot: false, nguoi: d.nguoi, luc: d.luc, khoi: d.khoi, noi_dung: d.noi_dung, ly_do: d.ly_do, can_gi: d.can_gi, han: d.han_mong_muon, tt: (q && q.quyet) || d.quyet || 'Chờ quyết', gc: (q && q.ghi_chu) || d.ghi_chu_anh, quaOne: !!q }; })
  ].sort((a, b) => String(b.luc).localeCompare(String(a.luc)));
  function veDx() {
    const mo = $('#dxloc').value === 'mo';
    const loc = ds.filter((d) => !mo || !/Hoàn thành|Bỏ/.test(d.tt));
    $('#ds').innerHTML = loc.length ? loc.map((d, i) => {
      const nut = [];
      if (chu && /Chờ quyết|Để sau/.test(d.tt)) ['Duyệt', 'Bỏ', 'Để sau'].forEach((x) => nut.push([x, x]));
      if (chu && /Báo xong|Duyệt|^OK/.test(d.tt)) nut.push(['Hoàn thành', 'Xác nhận hoàn thành']);
      if (ql && d.mot && d.tt === 'Duyệt' && d.nguoi === S.toi.ten_goi) nut.push(['Báo xong', 'Báo đã xong']);
      const n = nxTheo[d.ma] || [];
      return `<div class="panel"><div class="loc" style="margin:0 0 6px"><b>${esc(d.nguoi)}</b><span class="mut">${esc(String(d.luc).replace('T', ' ').slice(0, 16))}${d.khoi ? ' · ' + esc(d.khoi) : ''} · ${d.mot ? 'gửi trên One' : 'hệ cũ'}</span><span class="sp"></span><span class="st ${stDx(d.tt)}">${esc(d.tt)}</span></div>
        <div>${esc(d.noi_dung)}</div>${d.ly_do ? `<p class="mut">Lý do: ${esc(d.ly_do)}</p>` : ''}${d.can_gi ? `<p class="mut">Cần: ${esc(d.can_gi)}</p>` : ''}${d.han ? `<p class="mut">Hạn mong muốn: ${esc(String(d.han).slice(0, 10))}</p>` : ''}${d.gc ? `<p><b>Anh:</b> ${esc(d.gc)}</p>` : ''}
        ${n.length ? `<div class="nx">${n.map((x) => `<p><b>${esc(x.nguoi)}</b> <span class="mut">${esc(String(x.luc).replace('T', ' ').slice(5, 16))}</span> ${esc(x.noi_dung)}</p>`).join('')}</div>` : ''}
        <div class="hang" style="justify-content:flex-start">${nut.map(([v, t]) => `<button class="btn nho ${v === 'Duyệt' || v === 'Hoàn thành' ? 'p' : ''}" data-dx="${i}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}${chu || ql ? `<button class="btn nho" data-nx="${i}">Nhận xét</button>` : ''}</div></div>`;
    }).join('') : '<div class="panel trong">Không có đề xuất nào.</div>';
    $('#ds').querySelectorAll('[data-dx]').forEach((b) => (b.onclick = async () => {
      const d = loc[Number(b.dataset.dx)], v = b.dataset.v;
      const gc = /Bỏ|Để sau/.test(v) ? (prompt('Ghi chú cho người đề xuất (có thể bỏ trống):') || '') : '';
      b.disabled = true; bao('Đang lưu…');
      const r = d.mot ? await api('sua', { bang: 'de_xuat_one', ma: d.ma, moi: Object.assign({ trang_thai: v }, gc ? { ghi_chu_anh: gc } : {}) })
        : await api('ghi', { bang: 'quyet_de_xuat', dong: { de_xuat_ma: d.ma, quyet: v, ghi_chu: gc } });
      if (!r.ok) { b.disabled = false; return bao(r.loi); }
      d.tt = v; if (gc) d.gc = gc; bao('Đã lưu: ' + v); veDx();
    }));
    $('#ds').querySelectorAll('[data-nx]').forEach((b) => (b.onclick = async () => {
      const d = loc[Number(b.dataset.nx)]; const t = prompt('Nhận xét:'); if (!t) return;
      bao('Đang lưu…'); const r = await api('ghi', { bang: 'nhan_xet_one', dong: { ma_goc: d.ma, noi_dung: t } });
      if (!r.ok) return bao(r.loi);
      (nxTheo[d.ma] = nxTheo[d.ma] || []).push({ nguoi: S.toi.ten_goi, luc: new Date(Date.now() + 7 * 36e5).toISOString(), noi_dung: t }); bao('Đã ghi nhận xét'); veDx();
    }));
  }
  veDx();
}

/* ---------- VIỆC (gộp, anh chốt 16/12 V-261216-10): được giao + tôi giao trên 1 trang.
   Việc bắt đầu từ ai thì người đó (và Giám đốc) mới Xác nhận hoàn thành / Làm lại / Bổ sung / Hủy; người nhận: Nhận · Báo xong · Xin gia hạn · Phản hồi. Máy chủ kiểm lại quyền (25_viec.js). ---------- */
const VIEC_S = { tab: 'tat' };
const daDong = (t) => /Hoàn thành|Xong|hủy/i.test(t || '');
function noiGhiChu(cu, them) { const n = new Date(Date.now() + 7 * 36e5).toISOString(); return (cu ? cu + '\n' : '') + `[${n.slice(8, 10)}/${n.slice(5, 7)} ${S.toi.ten_goi || S.toi.ten}] ${them}`; }
async function manViecToi(body) {
  const giaoDuoc = FORM.viec_one.ai.includes(S.toi.vai);
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Việc</h2><span class="sp"></span>${giaoDuoc ? '<button class="btn nho" id="vkhac">Xem dạng bảng / Kanban…</button><button class="btn o" id="vgiao">+ Giao việc</button>' : ''}</div><div id="vtab" class="xem" style="margin:8px 0;flex-wrap:wrap"></div><div id="ds"><div class="tai">Đang tải…</div></div>`;
  if (giaoDuoc) { $('#vgiao').onclick = () => moFormGhi('viec_one', null, null, () => manViecToi(body)); $('#vkhac').onclick = () => manNhap(body, 'Việc', 'viec', 'viec_one'); }
  await apiDem('viec_trang', {}, (r, cu) => { if ($('#body') === body && $('#ds')) veViec(body, r, cu); });
}
function veViec(body, r, cu) {
  const ds = $('#ds');
  if (!r.ok) { ds.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const tabs = [['tat', 'Tất cả việc của tôi', (d) => d.toi_nhan || d.toi_giao], ['nhan', 'Được giao', (d) => d.toi_nhan], ['giao', 'Tôi giao', (d) => d.toi_giao]];
  if (r.chu) tabs.push(['cty', 'Toàn công ty', () => true]);
  const coTH = r.chu || r.dong.some((d) => d.toi_giao);
  if (coTH) tabs.push(['th', '📊 Tổng hợp', null]);
  if (VIEC_S.loc) tabs.push(['loc', '🔎 ' + VIEC_S.loc.ten, VIEC_S.loc.f]);
  if (!tabs.some((t) => t[0] === VIEC_S.tab)) VIEC_S.tab = 'tat';
  $('#vtab').innerHTML = tabs.map(([k, n, f]) => `<button class="btn nho ${VIEC_S.tab === k ? 'p' : ''}" data-tab="${k}">${esc(n)}${f ? ` (${r.dong.filter((d) => f(d) && (k === 'loc' || !daDong(d.trang_thai))).length})` : ''}</button>`).join('');
  $('#vtab').querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { VIEC_S.tab = b.dataset.tab; if (VIEC_S.tab !== 'loc') VIEC_S.loc = null; veViec(body, r, cu); }));
  if (VIEC_S.tab === 'th') return veTongHop(body, r, cu);
  const loc = tabs.find((t) => t[0] === VIEC_S.tab)[2];
  const nay = homNay(), ds1 = r.dong.filter(loc), choToi = (d) => (/Chờ duyệt/.test(d.trang_thai) && d.quyen_giao ? 1 : 0);
  const mo = ds1.filter((d) => !daDong(d.trang_thai)).sort((a, b) => choToi(b) - choToi(a) || String(a.han || '9').localeCompare(String(b.han || '9')));
  const dong = ds1.filter((d) => daDong(d.trang_thai)).slice(0, 15);
  const the = (d) => theViec(d, nay);
  if (VIEC_S.tab === 'loc' && VIEC_S.loc.ma) { // mở từ thông báo / báo cáo: hiện luôn thẻ có nút thao tác
    ds.innerHTML = ds1.length ? (cu ? '<p class="mut">đang cập nhật…</p>' : '') + ds1.map(the).join('') : cu ? '<div class="tai">Đang tải việc…</div>' : '<div class="panel trong">Không thấy việc này: có thể đã đóng lâu, hoặc không phải việc giao cho / giao bởi anh/chị.</div>';
    return ganTheViec(ds, r, body);
  }
  ds.innerHTML = `${cu ? '<p class="mut">đang cập nhật…</p>' : ''}<div id="vchon"></div>${mo.length ? bangViec(mo, nay) : '<div class="panel trong">Không có việc đang mở.</div>'}${dong.length ? `<h3 class="t">Đã đóng gần đây</h3>${bangViec(dong, nay)}` : ''}`;
  ganTheViec(ds, r, body);
  ganBang(ds, r, body);
}
/* ---------- BẢNG VIỆC kẻ ô + TÍCH HÀNG LOẠT (V-261218-06): bấm tên việc mở thẻ chi tiết ngay dưới dòng ---------- */
const tichDuoc = (d) => d.quyen_giao && !daDong(d.trang_thai);
function bangViec(l, nay, opt) {
  opt = opt || {}; const ai = opt.ai !== false, ch = VIEC_S.chon = VIEC_S.chon || new Set(), coTich = l.some(tichDuoc), nCot = 5 + (ai ? 1 : 0) + (coTich ? 1 : 0);
  const hang = (d) => {
    const han = String(d.han || '').slice(0, 10), dg = daDong(d.trang_thai), duyet = /Chờ duyệt/.test(d.trang_thai), tre = han && han < nay && !dg && !duyet;
    const ng = tre ? Math.round((new Date(nay) - new Date(han)) / 864e5) : 0, t = (d.td || [])[0], m = esc(d.ma);
    const ic = tre ? '🔴' : duyet ? '✅' : /Xin gia hạn/.test(d.trang_thai) ? '⏳' : /Chờ nhận/.test(d.trang_thai) ? '🆕' : '';
    const st = /Hoàn thành|Xong/i.test(d.trang_thai) ? 's1' : dg || duyet ? 's4' : tre ? 's3' : 's2';
    return `<tr data-v="${m}">${coTich ? `<td class="vtk">${tichDuoc(d) ? `<input type="checkbox" data-chon="${m}" ${ch.has(d.ma) ? 'checked' : ''}>` : ''}</td>` : ''}
      <td class="vten"><a href="#" data-mo="${m}">${ic ? ic + ' ' : ''}${esc(d.viec)}</a>${d.uu_tien === 'Gấp' ? ' <b class="bad">GẤP</b>' : ''}${d._nguon !== 'One' ? ' <span class="mut">· hệ cũ</span>' : ''}</td>
      ${ai ? `<td>${esc(d.nguoi_nhan || '—')}</td>` : ''}<td><span class="st ${st}">${esc(d.trang_thai)}</span></td>
      <td>${han ? esc(ddmmJ(han)) : '—'}${ng ? ` <b class="bad">trễ ${ng}n</b>` : ''}</td>
      <td>${t && t.pt !== '' && t.pt != null ? esc(t.pt) + '%' : ''}${d.td_ky && d.td_ky.can ? ' ⚠️' : ''}${!t && !(d.td_ky && d.td_ky.can) ? '—' : ''}</td><td class="so">${(d.ph || []).length || ''}</td></tr>
      <tr class="vct" data-ct="${m}" hidden><td colspan="${nCot}">${theViec(d, nay)}</td></tr>`;
  };
  return `<div class="cuon"><table class="vb"><thead><tr>${coTich ? '<th class="vtk"><input type="checkbox" data-tatca title="Chọn hết bảng này"></th>' : ''}<th>Việc</th>${ai ? '<th>Người nhận</th>' : ''}<th>Trạng thái</th><th>Hạn</th><th>Tiến độ</th><th>💬</th></tr></thead><tbody>${l.map(hang).join('')}</tbody></table></div>`;
}
function ganBang(ds, r, body) {
  const ch = VIEC_S.chon = VIEC_S.chon || new Set();
  const veThanh = () => {
    const tb = $('#vchon'); if (!tb) return;
    ds.querySelectorAll('[data-chon]').forEach((c) => (c.checked = ch.has(c.dataset.chon)));
    tb.innerHTML = ch.size ? `<div class="vthanh"><b>Đã chọn ${ch.size} việc</b><button class="btn nho p" data-hl="Hoàn thành">✅ Xác nhận hoàn thành</button><button class="btn nho bad" data-hl="Đã hủy">✖ Hủy</button><button class="btn nho" id="vboc">Bỏ chọn</button></div>` : '';
    tb.querySelectorAll('[data-hl]').forEach((bt) => (bt.onclick = async () => {
      const tt = bt.dataset.hl, n = ch.size; if (!n) return;
      if (!confirm(`${tt === 'Đã hủy' ? 'Hủy' : 'Xác nhận hoàn thành'} ${n} việc đã chọn?`)) return;
      bt.disabled = true; bao('Đang lưu…');
      const k = await api('viec_sua_nhieu', { ma: [...ch], moi: { trang_thai: tt } });
      if (!k.ok) { bt.disabled = false; return bao(k.loi); }
      ch.clear(); bao(`Đã cập nhật ${k.so} việc${(k.loi_mot || []).length ? ' · ' + k.loi_mot.length + ' việc không đổi được (không đủ quyền / đã đóng)' : ''}`);
      S.viecMoi = null; localStorage.removeItem('one_dem|' + S.toi.id + '|viec_trang|{}'); manViecToi(body);
    }));
    if ($('#vboc')) $('#vboc').onclick = () => { ch.clear(); veThanh(); };
  };
  ds.querySelectorAll('[data-chon]').forEach((c) => (c.onchange = () => { if (c.checked) ch.add(c.dataset.chon); else ch.delete(c.dataset.chon); veThanh(); }));
  ds.querySelectorAll('[data-tatca]').forEach((c) => (c.onchange = () => { c.closest('table').querySelectorAll('[data-chon]').forEach((x) => (c.checked ? ch.add(x.dataset.chon) : ch.delete(x.dataset.chon))); veThanh(); }));
  ds.querySelectorAll('[data-mo]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); const t = a.closest('tr').nextElementSibling; if (t) t.hidden = !t.hidden; }));
  veThanh();
}
/* Thẻ việc + nút thao tác — dùng chung cho danh sách Việc và tab Tổng hợp (V-261218-01). */
function theViec(d, nay) {
  const han = String(d.han || '').slice(0, 10), dg = daDong(d.trang_thai), duyet = /Chờ duyệt/.test(d.trang_thai), tre = han && han < nay && !dg && !duyet;
  const ngTre = tre ? Math.round((new Date(nay) - new Date(han)) / 864e5) : 0;
  const m = esc(d.ma), b = (cls, act, ten) => `<button class="btn nho ${cls}" data-act="${act}" data-m="${m}">${ten}</button>`;
  const ph = d.toi_nhan ? `<button class="btn nho" data-ph="${m}" data-ten="${esc(d.viec)}">Phản hồi</button>` : '';
  let nut = '';
  {
    if (d.quyen_nhan && !dg) nut += /Chờ nhận/.test(d.trang_thai) ? b('p', 'nhan', 'Nhận việc')
      : d.quyen_giao ? '' : duyet ? '<span class="mut">Đã báo xong — chờ người giao xác nhận.</span>' : b('p', 'baoxong', 'Báo xong') + b('', 'giahan', 'Xin gia hạn');
    if (!dg && /ngày|tuần/.test(d.bao_cao || '') && (d.toi_nhan || d.quyen_giao)) nut += b(d.toi_nhan ? 'p' : '', 'tiendo', 'Cập nhật tiến độ');
    nut += ph;
    if (d.quyen_giao) nut += dg ? b('', 'molai', 'Mở lại') : b('p', 'xong', 'Xác nhận hoàn thành') + (duyet ? b('', 'lamlai', 'Làm lại') : '') + b('', 'bosung', 'Bổ sung') + b('bad', 'huy', 'Hủy việc');
  }
  const st = /Hoàn thành|Xong/i.test(d.trang_thai) ? 's1' : dg || duyet ? 's4' : tre ? 's3' : 's2';
  const tich = ''; // ô tick hàng loạt nằm ở bảng việc (bangViec)
  return `<div class="panel"><div class="loc" style="margin:0 0 6px">${tich}<b>${esc(d.viec)}</b><span class="sp"></span><span class="st ${st}">${esc(d.trang_thai)}${tre ? ` · trễ ${ngTre} ngày` : ''}</span></div>
    <p class="mut">${esc(d.nguoi_tao || '—')} giao → ${esc(d.nguoi_nhan || '—')}${han ? ' · hạn ' + esc(ddmmJ(han)) : ''}${d.uu_tien === 'Gấp' ? ' · <b>GẤP</b>' : ''}${/ngày|tuần/.test(d.bao_cao || '') ? ' · 📅 Báo ' + esc(d.bao_cao.toLowerCase()) : ''}${d._nguon !== 'One' ? ` · hệ cũ${d.sua_one ? ' · sửa trên One: ' + esc(d.sua_one) : ''}` : ''}</p>${d.ghi_chu ? `<p style="white-space:pre-line">${esc(d.ghi_chu)}</p>` : ''}${d.tep_id ? `<p><a href="#" data-tepv="${esc(d.tep_id)}">📎 ${esc(d.tep_ten || 'File đính kèm')}</a></p>` : ''}${tdHtml(d)}${(d.ph || []).length ? `<details><summary>💬 Phản hồi (${d.ph.length}) · mới nhất ${esc(d.ph[d.ph.length - 1].nguoi)} ${esc(ddmmJ(d.ph[d.ph.length - 1].luc.slice(0, 10)))}</summary>${d.ph.map(bcTL).join('')}</details>` : ''}<div class="hang" style="justify-content:flex-start;flex-wrap:wrap">${nut}</div></div>`;
}
function ganTheViec(ds, r, body) {
  const sua = async (ma, moi, btn) => {
    if (btn) btn.disabled = true; bao('Đang lưu…');
    const d0 = r.dong.find((x) => x.ma === ma), cuL = d0 && d0._nguon !== 'One';
    const k = cuL ? await api('viec_cu_sua', { ma, moi }) : await api('sua', { bang: 'viec_one', ma, moi });
    if (!k.ok) { if (btn) btn.disabled = false; return bao(k.loi); }
    bao('Đã cập nhật'); S.viecMoi = null; localStorage.removeItem('one_dem|' + S.toi.id + '|viec_trang|{}'); manViecToi(body);
  };
  ds.querySelectorAll('[data-tepv]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); moTep(a.dataset.tepv, 'viec_tep'); }));
  ds.querySelectorAll('[data-tep]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); moTep(a.dataset.tep, 'bc_tep'); }));
  ds.querySelectorAll('[data-ph]').forEach((bt) => (bt.onclick = async () => {
    const nd = prompt('Phản hồi cho người giao việc:'); if (!nd || !nd.trim()) return;
    bt.disabled = true; bao('Đang gửi…');
    const k = await api('bc_gui', { kieu: 'tl', ma_viec: 'V:' + bt.dataset.ph, ten_viec: bt.dataset.ten, noi_dung: nd.trim() });
    bt.disabled = false; if (!k.ok) return bao(k.loi);
    bao('Đã gửi phản hồi — người giao việc đã được báo'); S.viecMoi = null; localStorage.removeItem('one_dem|' + S.toi.id + '|viec_trang|{}'); manViecToi(body);
  }));
  ds.querySelectorAll('[data-act]').forEach((bt) => (bt.onclick = () => {
    const d = r.dong.find((x) => x.ma === bt.dataset.m); if (!d) return;
    const a = bt.dataset.act, hoi = (t) => { const x = prompt(t); return x && x.trim(); };
    if (a === 'nhan') return sua(d.ma, { trang_thai: 'Đang làm' }, bt);
    if (a === 'baoxong') return formKetQua(d.ma, d.viec, () => sua(d.ma, { trang_thai: 'Chờ duyệt' }, bt));
    if (a === 'giahan') { const t = hoi('Xin gia hạn tới ngày nào, vì sao?'); return t && sua(d.ma, { trang_thai: 'Xin gia hạn', ghi_chu: noiGhiChu(d.ghi_chu, 'Xin gia hạn: ' + t) }, bt); }
    if (a === 'xong') return confirm('Xác nhận hoàn thành: ' + d.viec + '?') && sua(d.ma, { trang_thai: 'Hoàn thành' }, bt);
    if (a === 'lamlai') { const t = hoi('Lý do làm lại (người nhận sẽ thấy):'); return t && sua(d.ma, { trang_thai: 'Đang làm', ghi_chu: noiGhiChu(d.ghi_chu, 'Làm lại: ' + t) }, bt); }
    if (a === 'huy') return confirm('Hủy việc: ' + d.viec + '?\nViệc sẽ chuyển sang "Đã hủy".') && sua(d.ma, { trang_thai: 'Đã hủy' }, bt);
    if (a === 'molai') return confirm('Mở lại việc này?') && sua(d.ma, { trang_thai: 'Đang làm' }, bt);
    if (a === 'bosung') return boSungViec(d, sua);
    if (a === 'tiendo') return capNhatTienDo(d, body);
  }));
}
/* ---------- TỔNG HỢP việc giao theo khía cạnh kiểm soát (V-261217-08) — tính tại máy từ viec_trang, không thêm Sheet ---------- */
async function veTongHop(body, r, cu) {
  await dsChon();
  const ds = $('#ds'), nay = homNay(), mai = ngayCongJ(nay, 1), tuan = ngayCongJ(nay, 7), moc30 = ngayCongJ(nay, -30);
  const T = VIEC_S.th = VIEC_S.th || { pham: 'toi', khoi: '' };
  if (!r.chu) T.pham = 'toi';
  const ngay = (x) => String(x || '').slice(0, 10), han = (d) => ngay(d.han), khoi = (d) => d.khoi || 'Khác';
  const mo = (d) => !daDong(d.trang_thai), duyet = (d) => /Chờ duyệt/.test(d.trang_thai), xong = (d) => /Hoàn thành|Xong/i.test(d.trang_thai);
  const tre = (d) => mo(d) && !duyet(d) && han(d) && han(d) < nay;
  const xongLuc = (d) => ngay(d.xong_luc) || ngay(d.sua_luc) || ngay(d.tao_luc);
  const phamF = (d) => (T.pham === 'cty' || d.toi_giao) && (!T.khoi || khoi(d) === T.khoi);
  const goc = r.dong.filter(phamF), F = {};
  const o = (ten, f, cls, nho) => { const k = 'f' + Object.keys(F).length, n = goc.filter(f).length; F[k] = { ten, f: (d) => phamF(d) && f(d) };
    return n ? `<a href="#" data-th="${k}" class="${cls || ''}" style="font-weight:600">${n}</a>` : `<span class="mut">${nho ? '' : '0'}</span>`; };
  const kpi = (ten, f, cls) => { const k = 'f' + Object.keys(F).length, n = goc.filter(f).length; F[k] = { ten, f: (d) => phamF(d) && f(d) };
    return `<div class="k" data-th="${k}" style="cursor:pointer"><small>${ten}</small><b class="${n ? cls : ''}">${n}</b></div>`; };
  // 1. cần xử lý ngay
  const p1 = `<div class="kpis" style="margin-top:6px">${kpi('✅ Chờ xác nhận hoàn thành', duyet, 'warn')}${kpi('⏳ Xin gia hạn chờ duyệt', (d) => /Xin gia hạn/.test(d.trang_thai), 'warn')}${kpi('🔴 Quá hạn', tre, 'bad')}${kpi('🆕 Giao trước hôm nay, chưa ai nhận', (d) => /Chờ nhận/.test(d.trang_thai) && ngay(d.tao_luc) < nay, 'warn')}</div>`;
  // dòng việc chi tiết: bấm mở thẻ việc đầy đủ (V-261218-01)
  const xep = (a, b) => (tre(b) - tre(a)) || (duyet(b) - duyet(a)) || String(han(a) || '9').localeCompare(String(han(b) || '9'));
  const nhom = (tieu, l, mo0, ai) => `<details ${mo0 ? 'open' : ''} style="margin:4px 0"><summary style="cursor:pointer;padding:6px 0">${tieu}</summary>${l.length ? bangViec(l.sort(xep), nay, { ai }) : '<p class="mut">Không có.</p>'}</details>`;
  const p1d = `<div class="panel">${[['✅ Chờ xác nhận hoàn thành', duyet], ['⏳ Xin gia hạn chờ duyệt', (d) => /Xin gia hạn/.test(d.trang_thai)], ['🔴 Quá hạn', tre], ['🆕 Giao trước hôm nay, chưa ai nhận', (d) => /Chờ nhận/.test(d.trang_thai) && ngay(d.tao_luc) < nay]]
    .map(([t, f]) => { const l = goc.filter(f); return l.length ? nhom(`<b>${t} (${l.length})</b>`, l, true, true) : `<p class="mut" style="margin:6px 0">${t} (0)</p>`; }).join('')}</div>`;
  // 2. chi tiết theo người nhận / theo khối
  const theoKhoi = T.xem === 'khoi', khoa = (d) => (theoKhoi ? khoi(d) : d.nguoi_nhan || '—'), ng = {};
  goc.forEach((d) => { (ng[khoa(d)] = ng[khoa(d)] || []).push(d); });
  const hangNg = Object.keys(ng).map((k) => {
    const l = ng[k], lm = l.filter(mo), x30 = l.filter((d) => xong(d) && xongLuc(d) >= moc30), dh = x30.filter((d) => !han(d) || xongLuc(d) <= han(d)).length, laNg = (d) => khoa(d) === k;
    const nTre = l.filter(tre).length, nDuyet = l.filter(duyet).length, nBc = lm.filter((d) => d.td_ky && d.td_ky.can).length, pt = x30.length ? Math.round(dh / x30.length * 100) : null;
    const tieu = `<b>${esc(theoKhoi ? k : nhanNV(k))}</b> <span class="mut">${lm.length} đang mở</span>${nTre ? ` · <b class="bad">🔴 ${nTre} quá hạn</b>` : ''}${nDuyet ? ` · <span class="warn">✅ ${nDuyet} chờ duyệt</span>` : ''}${nBc ? ` · <span class="warn">⚠️ ${nBc} chưa báo TĐ</span>` : ''}<span class="mut"> · xong 30 ngày ${o(k + ' · xong 30 ngày', (d) => laNg(d) && xong(d) && xongLuc(d) >= moc30)}</span>${pt != null ? ` · đúng hạn <b class="${pt >= 80 ? 'ok' : pt >= 50 ? 'warn' : 'bad'}">${pt}%</b>` : ''}`;
    return { k, mo: lm.length, tre: nTre, html: nhom(tieu, lm, nTre || nDuyet, theoKhoi) };
  }).filter((x) => x.mo || T.pham === 'toi').sort((a, b) => b.tre - a.tre || b.mo - a.mo);
  const p2 = `<div class="panel"><div class="loc" style="margin:0 0 6px"><h3 style="margin:0">2. Chi tiết theo ${theoKhoi ? 'khối' : 'người nhận'}</h3><span class="sp"></span><span class="mut">Xem:</span><button class="btn nho ${theoKhoi ? '' : 'p'}" data-xem="nguoi">Theo người</button><button class="btn nho ${theoKhoi ? 'p' : ''}" data-xem="khoi">Theo khối</button></div>${hangNg.length ? hangNg.map((x) => x.html).join('') + '<p class="mut">Mỗi nhóm chỉ liệt kê việc đang mở; bấm tên việc để mở chi tiết, tick ô đầu dòng để xác nhận / hủy hàng loạt. Đúng hạn = việc xong trước / đúng hạn ÷ việc xong 30 ngày qua.</p>' : '<div class="trong">Chưa có việc.</div>'}</div>`;
  // 3. theo khối / phòng
  const kh = {}; r.dong.filter((d) => T.pham === 'cty' || d.toi_giao).forEach((d) => { (kh[khoi(d)] = kh[khoi(d)] || []).push(d); });
  const p3 = `<div class="panel"><h3>3. Theo khối</h3><div class="hang" style="justify-content:flex-start;flex-wrap:wrap;gap:8px">${Object.keys(kh).sort().map((k) => `<button class="btn nho ${T.khoi === k ? 'p' : ''}" data-khoi="${esc(k)}">${esc(k)}: ${kh[k].filter(mo).length} đang mở${kh[k].filter(tre).length ? ` · <b class="bad">${kh[k].filter(tre).length} quá hạn</b>` : ''}</button>`).join('') || '<span class="mut">Chưa có việc.</span>'}</div><p class="mut">Bấm một khối để lọc toàn bộ trang Tổng hợp theo khối đó.</p></div>`;
  // 4. báo cáo tiến độ
  const bc = goc.filter((d) => mo(d) && /ngày|tuần/.test(d.bao_cao || ''));
  const p4 = `<div class="panel"><h3>4. Báo cáo tiến độ</h3>${bc.length ? `<p>Báo hằng ngày ${o('Việc báo hằng ngày', (d) => mo(d) && /ngày/.test(d.bao_cao || ''))} · hằng tuần ${o('Việc báo hằng tuần', (d) => mo(d) && /tuần/.test(d.bao_cao || ''))} · kỳ này chưa báo ${o('Chưa báo tiến độ', (d) => mo(d) && d.td_ky && d.td_ky.can, 'bad')}</p><div class="cuon"><table><thead><tr><th>Việc</th><th>Người</th><th>Kiểu</th><th>Kỳ này</th><th>% mới nhất</th><th>Lần báo cuối</th></tr></thead><tbody>${bc.map((d) => { const t = (d.td || [])[0], k = d.td_ky || {};
      return `<tr><td>${esc(d.viec)}</td><td>${esc(d.nguoi_nhan || '—')}</td><td>${esc(d.bao_cao)}</td><td>${k.da_bao ? '<span class="ok">✅ đã báo</span>' : k.qua_han ? '<b class="bad">🔴 quá hạn</b>' : k.can ? '<span class="warn">⚠️ chưa báo</span>' : '—'}</td><td class="so">${t && t.pt !== '' && t.pt != null ? esc(t.pt) + '%' : '—'}</td><td>${t ? esc(ddmmJ(t.luc.slice(0, 10)) + ' ' + t.luc.slice(11, 16)) : '<span class="mut">chưa báo lần nào</span>'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="trong">Chưa có việc nào cài báo tiến độ. Chọn ở form Giao việc hoặc nút Bổ sung.</div>'}</div>`;
  // 5. hạn sắp tới
  const sap = (d) => mo(d) && !duyet(d) && han(d);
  const p5 = `<div class="panel"><h3>5. Hạn sắp tới</h3><p>Hôm nay ${o('Hạn hôm nay', (d) => sap(d) && han(d) === nay, 'warn')} · Ngày mai ${o('Hạn ngày mai', (d) => sap(d) && han(d) === mai)} · Trong 7 ngày ${o('Hạn trong 7 ngày', (d) => sap(d) && han(d) >= nay && han(d) <= tuan)} · Chưa đặt hạn ${o('Chưa đặt hạn', (d) => mo(d) && !han(d))}</p></div>`;
  ds.innerHTML = `${cu ? '<p class="mut">đang cập nhật…</p>' : ''}<div id="vchon"></div><div class="loc" style="margin:0 0 6px;flex-wrap:wrap">${r.chu ? `<span>Phạm vi:</span><button class="btn nho ${T.pham === 'toi' ? 'p' : ''}" data-pham="toi">Việc tôi giao</button><button class="btn nho ${T.pham === 'cty' ? 'p' : ''}" data-pham="cty">Toàn công ty</button>` : '<span class="mut">Việc bạn đã giao</span>'}${T.khoi ? `<span class="pill">Khối: ${esc(T.khoi)}</span><button class="btn nho" data-khoi="">Bỏ lọc khối</button>` : ''}</div>
    <h3 class="t" style="margin:4px 0 0">1. Cần xử lý ngay</h3>${p1}${p1d}${p2}${p3}${p4}${p5}<p class="mut">Bấm vào số để mở riêng danh sách đó; bấm một dòng việc để xem chi tiết và thao tác ngay tại chỗ.</p>`;
  const ve = () => veViec(body, r, cu);
  ds.querySelectorAll('[data-pham]').forEach((b) => (b.onclick = () => { T.pham = b.dataset.pham; ve(); }));
  ds.querySelectorAll('[data-xem]').forEach((b) => (b.onclick = () => { T.xem = b.dataset.xem; ve(); }));
  ganTheViec(ds, r, body); ganBang(ds, r, body);
  ds.querySelectorAll('[data-khoi]').forEach((b) => (b.onclick = () => { T.khoi = T.khoi === b.dataset.khoi ? '' : b.dataset.khoi; ve(); }));
  ds.querySelectorAll('[data-th]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); const x = F[a.dataset.th]; if (!x) return; VIEC_S.loc = x; VIEC_S.tab = 'loc'; ve(); window.scrollTo(0, 0); }));
}
async function boSungViec(d, sua) {
  await dsChon(); const ng = (DS_CHON && DS_CHON.nguoi) || [], han0 = String(d.han || '').slice(0, 10);
  hop(`<h3>Bổ sung việc</h3><p class="mut">${esc(d.viec)}</p><label>Ghi chú bổ sung</label><textarea class="o" id="bsgc" rows="3"></textarea>
    <label>Hạn</label><input type="date" class="o" id="bshan" value="${esc(han0)}">
    <label>Báo cáo tiến độ</label><select class="o" id="bsbc">${['Không', 'Hằng ngày', 'Hằng tuần'].map((x) => `<option ${x === (d.bao_cao || 'Không') ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <label>Người nhận</label><select class="o" id="bsng">${ng.includes(d.nguoi_nhan) ? '' : `<option selected>${esc(d.nguoi_nhan || '')}</option>`}${ng.map((x) => `<option value="${esc(x)}" ${x === d.nguoi_nhan ? 'selected' : ''}>${esc(nhanNV(x))}</option>`).join('')}</select>
    <div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="bsok">Lưu</button></div>`);
  $('#bsok').onclick = () => {
    const moi = {}, gc = $('#bsgc').value.trim(), han = $('#bshan').value, nn = $('#bsng').value;
    if (gc) moi.ghi_chu = noiGhiChu(d.ghi_chu, gc);
    if (han && han !== han0) moi.han = han;
    if (nn && nn !== d.nguoi_nhan) moi.nguoi_nhan = nn;
    const bc = $('#bsbc').value; if (bc !== (d.bao_cao || 'Không')) moi.bao_cao = bc;
    dongHop(); if (Object.keys(moi).length) sua(d.ma, moi);
  };
}

/* ---------- BÁO CÁO TIẾN ĐỘ việc giao (V-261217-03): Hằng ngày hạn 21:00 (bỏ CN) · Hằng tuần hạn 21:00 thứ Bảy · chỉ nhắc ---------- */
function tdHtml(d) {
  const k = d.td_ky, l = d.td || [];
  if (!k && !l.length) return '';
  let canh = '';
  if (k && k.can) canh = k.qua_han ? `<p style="color:#c0392b"><b>🔴 ${d.toi_nhan ? 'Bạn chưa' : esc(d.nguoi_nhan || '—') + ' chưa'} báo tiến độ ${k.kieu === 'ngay' ? 'hôm nay' : 'tuần này'} (hạn 21:00${k.kieu === 'ngay' ? '' : ' thứ Bảy'})</b></p>`
    : `<p class="mut">⚠️ ${k.kieu === 'ngay' ? 'Hôm nay' : 'Tuần này'} chưa báo tiến độ — hạn 21:00${k.kieu === 'ngay' ? '' : ' thứ Bảy'}</p>`;
  else if (k && k.da_bao) canh = `<p class="mut">✅ Đã báo tiến độ ${k.kieu === 'ngay' ? 'hôm nay' : 'tuần này'}</p>`;
  const dong = l.map((x) => `<div style="padding:4px 0;border-top:1px solid #eee"><span class="mut">${esc(ddmmJ(x.luc.slice(0, 10)))} ${esc(x.luc.slice(11, 16))} · ${esc(x.nguoi)}${x.pt !== '' && x.pt != null ? ' · <b>' + esc(x.pt) + '%</b>' : ''}</span><br><span style="white-space:pre-line">${esc(x.nd)}</span>${x.tep_id ? ` <a href="#" data-tepv="${esc(x.tep_id)}">📎 ${esc(x.tep_ten || 'File')}</a>` : ''}</div>`).join('');
  return canh + (l.length ? `<details ${/Chờ duyệt/.test(d.trang_thai) ? 'open' : ''}><summary>Tiến độ &amp; kết quả (${d.td_so || l.length} lần)${l[0].pt !== '' && l[0].pt != null ? ' · mới nhất ' + esc(l[0].pt) + '%' : ''}</summary>${dong}</details>` : '');
}
function capNhatTienDo(d, body) {
  hop(`<h3>Cập nhật tiến độ</h3><p class="mut">${esc(d.viec)} · báo ${esc((d.bao_cao || '').toLowerCase())}</p>
    <label>Đã làm được gì</label><textarea class="o" id="tdnd" rows="4" maxlength="3000"></textarea>
    <label>% hoàn thành (không bắt buộc)</label><input type="number" class="o" id="tdpt" min="0" max="100" inputmode="numeric">
    <label>File / ảnh (không bắt buộc)</label><input type="file" class="o" id="tdtep">
    <div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="tdok">Gửi</button></div>`);
  $('#tdok').onclick = async () => {
    const nd = $('#tdnd').value.trim(), pt = $('#tdpt').value.trim(), f = $('#tdtep').files[0];
    if (!nd) return bao('Nhập nội dung đã làm.');
    if (pt && !(+pt >= 0 && +pt <= 100)) return bao('% hoàn thành là số 0–100.');
    const bt = $('#tdok'); bt.disabled = true; bao('Đang gửi…');
    let tep = null; if (f) { try { tep = await docTep(f); } catch (e) { bt.disabled = false; return bao(e.message || 'Không đọc được file'); } }
    const k = await api('td_gui', { ma_viec: d.ma, noi_dung: nd, phan_tram: pt, tep });
    if (!k.ok) { bt.disabled = false; return bao(k.loi); }
    dongHop(); bao('Đã gửi tiến độ'); S.viecMoi = null; localStorage.removeItem('one_dem|' + S.toi.id + '|viec_trang|{}'); manViecToi(body);
  };
}

/* Báo xong phải nộp kết quả (anh 22/12): chữ / ảnh / file, ít nhất một. Gửi xong mới đổi trạng thái; gửi lỗi thì giữ lại phần chưa gửi. */
function formKetQua(ma, ten, xong) {
  const teps = []; let daGuiChu = false;
  hop(`<h3>Báo cáo kết quả</h3><p class="mut">${esc(ten)}</p>
    <label>Đã làm được gì</label><textarea class="o" id="kqnd" rows="4" maxlength="2500"></textarea>
    <div class="hang" style="justify-content:flex-start"><label class="btn nho">📷 Chụp ảnh<input type="file" accept="image/*" capture="environment" data-kqf hidden></label><label class="btn nho">📎 Chọn ảnh / file<input type="file" multiple data-kqf hidden></label><span class="mut">tối đa 5</span></div>
    <div class="loc" id="kqds"></div><p class="mut" id="kqloi" style="color:#c0392b"></p>
    <div class="hang"><button class="btn" onclick="dongHop()">Để sau</button><button class="btn p" id="kqok">Gửi báo cáo</button></div>`);
  const ve = () => { $('#kqds').innerHTML = teps.map((f, i) => `<button type="button" class="btn nho" data-kqx="${i}">${esc(f.name)} ✕</button>`).join('');
    $('#kqds').querySelectorAll('[data-kqx]').forEach((b) => (b.onclick = () => { teps.splice(Number(b.dataset.kqx), 1); ve(); })); };
  document.querySelectorAll('#hop [data-kqf]').forEach((fi) => (fi.onchange = () => { teps.push(...fi.files); $('#kqloi').textContent = teps.length > 5 ? 'Chỉ giữ 5 file đầu.' : ''; teps.splice(5); fi.value = ''; ve(); }));
  $('#kqok').onclick = async () => {
    const bt = $('#kqok'), o = $('#kqnd'), loi = (t) => { bt.disabled = false; bt.textContent = 'Gửi báo cáo'; $('#kqloi').textContent = t; };
    const nd = daGuiChu ? '' : o.value.trim();
    if (!daGuiChu && !nd && !teps.length) return loi('Cần ít nhất chữ, ảnh hoặc file.');
    bt.disabled = true; bt.textContent = 'Đang gửi…'; $('#kqloi').textContent = '';
    while (nd && !daGuiChu || teps.length) {
      let tep = null;
      if (teps.length) { try { tep = await docTep(teps[0]); } catch (e) { return loi(`${teps[0].name}: ${e.message || 'không đọc được file'}`); } }
      const k = await api('td_gui', { ma_viec: ma, ket_qua: 1, noi_dung: daGuiChu ? '' : nd, tep });
      if (!k.ok) return loi(k.loi);
      daGuiChu = true; o.disabled = true; if (tep) { teps.shift(); ve(); }
    }
    dongHop(); xong();
  };
}

/* ---------- SỔ NGÀY riêng từng người ---------- */
async function manSoNgay(body, ngay) {
  ngay = ngay || homNay();
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Sổ ngày</h2><span class="sp"></span><input type="date" class="o" id="snngay" value="${ngay}" style="width:auto"></div><div id="sn"><div class="tai">Đang tải…</div></div>`;
  $('#snngay').onchange = (e) => manSoNgay(body, e.target.value);
  await apiDem('so_ngay', { ngay }, (r, cu) => { if ($('#sn')) veSoNgay(body, r, cu); });
}
function veSoNgay(body, r, cu) {
  const sn = $('#sn'); if (!r.ok) { sn.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const dongHtml = (d, ton) => `<label class="sn-d"><input type="checkbox" data-t="${esc(d.ma)}" ${d.xong === '1' ? 'checked' : ''}><span>${esc(d.viec)}${ton ? ` <i class="mut">(${esc(d.ngay.slice(5))})</i>` : ''}</span><button class="btn nho" data-x="${esc(d.ma)}" title="Xóa">✕</button></label>`;
  const nhom = {}; r.dong.forEach((d) => (nhom[d.nhom || 'Chung'] = nhom[d.nhom || 'Chung'] || []).push(d));
  const c = r.cuoi || {};
  sn.innerHTML = `${cu ? '<p class="mut">đang cập nhật…</p>' : ''}
    <div class="panel"><div class="loc" style="margin:0"><input class="o" id="snviec" placeholder="Thêm việc hôm nay…"><input class="o" id="snnhom" list="dlnhom" placeholder="Nhóm" style="max-width:130px"><datalist id="dlnhom">${r.nhom.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
      ${r.ke_hoach.length ? `<select class="o" id="snkh" style="max-width:180px"><option value="">— mục tiêu —</option>${r.ke_hoach.map((k) => `<option value="${esc(k.ma)}">${esc(k.muc_tieu)}</option>`).join('')}</select>` : ''}<button class="btn p" id="snthem">Thêm</button></div>
      ${Object.keys(nhom).map((g) => `<h4 class="sn-g">${esc(g)}</h4>${nhom[g].map((d) => dongHtml(d)).join('')}`).join('') || '<p class="mut">Chưa có việc nào cho ngày này.</p>'}</div>
    ${r.ton.length ? `<div class="panel"><h4 class="sn-g">Tồn đọng 14 ngày (chưa tick)</h4>${r.ton.map((d) => dongHtml(d, true)).join('')}</div>` : ''}
    <div class="panel"><h4 class="sn-g">Kế hoạch tháng ${esc(r.thang)} · tuần ${esc(r.tuan)}</h4>
      ${r.ke_hoach.map((k) => `<div class="loc" style="margin:4px 0"><span class="st s4">${esc(k.ky)}</span><span>${esc(k.muc_tieu)}${k.chi_so_do ? ` <i class="mut">· đo: ${esc(k.chi_so_do)}</i>` : ''}</span><span class="sp"></span><span class="mut">${k.so_xong}/${k.so_viec} việc</span><select class="o" data-kh="${esc(k.ma)}" style="width:auto">${['Đang làm', 'Đạt', 'Không đạt', 'Bỏ'].map((x) => `<option ${x === k.trang_thai ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`).join('') || '<p class="mut">Chưa đặt mục tiêu cho kỳ này.</p>'}
      <button class="btn nho" id="khthem">+ Mục tiêu</button></div>
    <div class="panel"><h4 class="sn-g">Cuối ngày</h4><div class="g3">
      <div><label>Tâm trạng</label><select class="o" data-k="tam_trang">${['', 'Tốt', 'Bình thường', 'Mệt', 'Căng thẳng'].map((x) => `<option ${x === c.tam_trang ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div><label>Năng lượng (1–5)</label><select class="o" data-k="nang_luong">${['', '1', '2', '3', '4', '5'].map((x) => `<option ${x === c.nang_luong ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div><label>Ngủ (giờ)</label><input class="o" data-k="ngu_gio" inputmode="decimal" value="${esc(c.ngu_gio || '')}"></div></div>
      <label>Ghi chú cuối ngày</label><textarea class="o" rows="3" data-k="ghi_chu">${esc(c.ghi_chu || '')}</textarea><div class="hang"><button class="btn p" id="cnluu">Lưu cuối ngày</button></div></div>`;
  const tai = () => manSoNgay(body, r.ngay);
  $('#snthem').onclick = async () => {
    const viec = $('#snviec').value.trim(); if (!viec) return;
    $('#snthem').disabled = true; bao('Đang lưu…');
    const k = await api('ghi', { bang: 'so_ngay_one', dong: { ngay: r.ngay, viec, nhom: $('#snnhom').value.trim(), ke_hoach_ma: $('#snkh') ? $('#snkh').value : '' } });
    if (!k.ok) { $('#snthem').disabled = false; return bao(k.loi); }
    bao('Đã thêm'); tai();
  };
  $('#snviec').onkeydown = (e) => { if (e.key === 'Enter') $('#snthem').click(); };
  sn.querySelectorAll('[data-t]').forEach((x) => (x.onchange = async () => { // tick: đổi ngay trên màn, lưu ngầm
    const k = await api('sua', { bang: 'so_ngay_one', ma: x.dataset.t, moi: { xong: x.checked ? '1' : '', xong_luc: x.checked ? new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 16) : '' } });
    if (!k.ok) { x.checked = !x.checked; bao(k.loi); }
  }));
  sn.querySelectorAll('[data-x]').forEach((x) => (x.onclick = async (e) => {
    e.preventDefault(); if (!confirm('Xóa dòng này khỏi sổ ngày?')) return;
    x.closest('.sn-d').remove(); const k = await api('sua', { bang: 'so_ngay_one', ma: x.dataset.x, moi: { trang_thai: 'Đã xóa' } }); if (!k.ok) bao(k.loi);
  }));
  sn.querySelectorAll('[data-kh]').forEach((x) => (x.onchange = async () => { const k = await api('sua', { bang: 'ke_hoach_one', ma: x.dataset.kh, moi: { trang_thai: x.value } }); bao(k.ok ? 'Đã lưu' : k.loi); }));
  $('#khthem').onclick = () => {
    hop(`<h3>Mục tiêu mới</h3><label>Kỳ *</label><select class="o" data-k="ky" id="khky"><option>Tháng</option><option>Tuần</option></select><label>Kỳ (tháng yyyy-MM / tuần yyyy-Www) *</label><input class="o" data-k="ky_gia_tri" id="khgt" value="${esc(r.thang)}">
      <label>Mục tiêu *</label><input class="o" data-k="muc_tieu"><label>Đo bằng gì</label><input class="o" data-k="chi_so_do"><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="hok">Lưu</button></div>`);
    $('#khky').onchange = (e) => ($('#khgt').value = e.target.value === 'Tuần' ? r.tuan : r.thang);
    $('#hok').onclick = async () => { const d = layForm(); $('#hok').disabled = true; const k = await api('ghi', { bang: 'ke_hoach_one', dong: d }); if (!k.ok) { $('#hok').disabled = false; return ($('#hl').textContent = k.loi); } dongHop(); bao('Đã lưu mục tiêu'); tai(); };
  };
  $('#cnluu').onclick = async () => {
    const d = Object.fromEntries([...sn.querySelectorAll('.g3 [data-k], textarea[data-k]')].map((x) => [x.dataset.k, x.value])); d.ngay = r.ngay;
    $('#cnluu').disabled = true; const k = await api('ghi', { bang: 'cuoi_ngay_one', dong: d }); $('#cnluu').disabled = false; bao(k.ok ? 'Đã lưu cuối ngày' : k.loi);
  };
}

/* ---------- DANH MỤC (Chủ) ---------- */
let DM = null, dmTab = 'nv';
async function manDanhMuc(body) {
  const r = await api('dm_doc');
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  DM = r; veDanhMuc(body);
}
function veDanhMuc(body) {
  body = body || $('#body');
  const pbTen = Object.fromEntries(DM.phong_ban.map((p) => [p.id, p.ten]));
  const tabs = `<div class="loc"><button class="btn ${dmTab === 'nv' ? 'p' : ''}" data-t="nv">Nhân sự &amp; PIN</button><button class="btn ${dmTab === 'pb' ? 'p' : ''}" data-t="pb">Phòng ban</button>
     <span class="sp"></span><button class="btn o" id="dmThem">${dmTab === 'nv' ? '+ Thêm nhân sự' : '+ Thêm phòng ban'}</button><button class="btn" id="dmDB">Đồng bộ ngay</button></div>`;
  let noi;
  if (dmTab === 'nv') {
    noi = `<div class="panel cuon"><table><thead><tr><th>Tên</th><th>Tên gọi</th><th>Chức vụ</th><th>Phòng ban</th><th>Vai</th><th>PIN</th><th>Trạng thái</th><th></th></tr></thead><tbody>
      ${DM.nhan_vien.map((n) => `<tr><td>${esc(n.ten)}</td><td>${esc(n.ten_goi)}</td><td>${esc(n.chuc_vu)}</td>
        <td>${esc(String(n.phong_ban || '').split(',').filter(Boolean).map((x) => pbTen[x.trim()] || x).join(', ') || '—')}</td>
        <td><span class="st ${n.vai === 'chu' ? 's2' : n.vai === 'ql' ? 's4' : 's1'}">${esc(vaiTen(n.vai))}</span></td>
        <td>${n.co_pin ? `<span class="st s1">Đã đặt</span>${String(n.phai_doi) === 'true' ? ' <span class="st s2">chờ đổi</span>' : ''}` : '<span class="st s3">Chưa</span>'}</td>
        <td>${n.trang_thai === 'nghi' ? '<span class="st s3">Nghỉ</span>' : n.trang_thai === 'mat_nguon' ? '<span class="st s2">Không còn ở MasterData</span>' : '<span class="st s1">Đang làm</span>'}</td>
        <td><button class="btn nho" data-sua="${esc(n.id)}">Sửa</button> <button class="btn nho" data-pin="${esc(n.id)}">Đặt PIN</button></td></tr>`).join('')}</tbody></table>
      <p class="mut">Danh sách tự chép từ MasterData (chỉ đọc). Sửa tên / chức vụ ở đây thì dòng đó giữ bản sửa của One, không bị MasterData ghi đè.</p></div>`;
  } else {
    noi = `<div class="panel cuon"><table><thead><tr><th>Thứ tự</th><th>Mã</th><th>Tên</th><th>Mô tả</th><th>Trạng thái</th><th></th></tr></thead><tbody>
      ${DM.phong_ban.map((p) => `<tr><td>${esc(p.thu_tu)}</td><td>${esc(p.id)}</td><td>${esc(p.ten)}</td><td>${esc(p.mo_ta)}</td><td>${p.trang_thai === 'dong' ? '<span class="st s3">Đóng</span>' : '<span class="st s1">Mở</span>'}</td>
        <td><button class="btn nho" data-spb="${esc(p.id)}">Sửa</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  body.innerHTML = `<h2 class="t">Danh mục</h2><p class="mut">Chỉ Chủ thấy màn này. Mọi lần sửa ghi vào sổ nhật ký (NT8).</p>${tabs}${noi}`;
  body.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { dmTab = b.dataset.t; veDanhMuc(body); }));
  body.querySelectorAll('[data-sua]').forEach((b) => (b.onclick = () => suaNV(DM.nhan_vien.find((n) => n.id === b.dataset.sua))));
  body.querySelectorAll('[data-pin]').forEach((b) => (b.onclick = () => datPinNV(DM.nhan_vien.find((n) => n.id === b.dataset.pin))));
  body.querySelectorAll('[data-spb]').forEach((b) => (b.onclick = () => suaPB(DM.phong_ban.find((p) => p.id === b.dataset.spb))));
  $('#dmThem').onclick = () => (dmTab === 'nv' ? suaNV(null) : suaPB(null));
  $('#dmDB').onclick = async () => { bao('Đang đồng bộ… (có thể mất vài phút)'); const r = await api('dong_bo_ngay'); bao(r.ok ? 'Đồng bộ xong: ' + r.kq : r.loi); };
}
function suaNV(n) {
  const moi = !n; n = n || { vai: 'nv', phong_ban: '', trang_thai: 'dang_lam' };
  const co = String(n.phong_ban || '').split(',').map((x) => x.trim());
  hop(`<h3>${moi ? 'Thêm nhân sự' : 'Sửa: ' + esc(n.ten)}</h3>
    <label>Họ tên</label><input id="e_ten" class="o" value="${esc(n.ten)}">
    <label>Tên gọi (hiện ở màn đăng nhập)</label><input id="e_goi" class="o" value="${esc(n.ten_goi)}">
    <label>Chức vụ</label><input id="e_cv" class="o" value="${esc(n.chuc_vu)}">
    <label>Phòng ban</label><div class="chip" style="margin:6px 0 14px">${DM.phong_ban.map((p) => `<label><input type="checkbox" value="${esc(p.id)}" ${co.includes(p.id) ? 'checked' : ''}>${esc(p.ten)}</label>`).join('')}</div>
    <label>Vai</label><select id="e_vai" class="o">${['nv', 'ql', 'chu'].map((v) => `<option value="${v}" ${n.vai === v ? 'selected' : ''}>${vaiTen(v)}</option>`).join('')}</select>
    ${moi ? '' : `<label>Trạng thái</label><select id="e_tt" class="o">${[['dang_lam', 'Đang làm'], ['nghi', 'Nghỉ (khóa đăng nhập)']].map((v) => `<option value="${v[0]}" ${n.trang_thai === v[0] ? 'selected' : ''}>${v[1]}</option>`).join('')}</select>`}
    <div class="loi" id="el"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="eok">Lưu</button></div>`);
  $('#eok').onclick = async () => {
    const d = { ten: $('#e_ten').value, ten_goi: $('#e_goi').value, chuc_vu: $('#e_cv').value, vai: $('#e_vai').value,
      phong_ban: [...document.querySelectorAll('#hop .chip input:checked')].map((x) => x.value).join(',') };
    if ($('#e_tt')) d.trang_thai = $('#e_tt').value;
    if (!moi) ['ten', 'ten_goi', 'chuc_vu'].forEach((k) => { if (d[k] === (n[k] || '')) delete d[k]; });
    const r = moi ? await api('dm_them_nv', { moi: d }) : await api('dm_sua_nv', { id: n.id, moi: d });
    if (!r.ok) return ($('#el').textContent = r.loi);
    dongHop(); bao('Đã lưu.'); manDanhMuc($('#body'));
  };
}
function datPinNV(n) {
  hop(`<h3>Đặt PIN cho ${esc(n.ten)}</h3><p class="mut">Người này sẽ phải đổi PIN ở lần đăng nhập tới. Em không lưu PIN gốc, chỉ lưu bản băm.</p>
    <label>PIN tạm (4–6 số)</label><input id="np" class="o" inputmode="numeric" maxlength="6" autocomplete="off">
    <div class="loi" id="nl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="nok">Đặt PIN</button></div>`);
  $('#nok').onclick = async () => { const r = await api('dm_dat_pin', { id: n.id, pin: $('#np').value }); if (!r.ok) return ($('#nl').textContent = r.loi); dongHop(); bao('Đã đặt PIN. Báo trực tiếp cho người đó, đừng gửi qua nhóm chung.'); manDanhMuc($('#body')); };
}
function suaPB(p) {
  const moi = !p; p = p || { trang_thai: 'mo' };
  hop(`<h3>${moi ? 'Thêm phòng ban' : 'Sửa phòng ban'}</h3>
    <label>Tên</label><input id="b_ten" class="o" value="${esc(p.ten)}"><label>Mô tả</label><input id="b_mt" class="o" value="${esc(p.mo_ta)}">
    <label>Thứ tự</label><input id="b_tt" class="o" type="number" value="${esc(p.thu_tu)}">
    <label>Trạng thái</label><select id="b_st" class="o"><option value="mo" ${p.trang_thai !== 'dong' ? 'selected' : ''}>Mở</option><option value="dong" ${p.trang_thai === 'dong' ? 'selected' : ''}>Đóng</option></select>
    ${moi ? '<p class="mut">Phòng mới chưa có màn hình riêng; em thêm màn khi anh cần.</p>' : ''}
    <div class="loi" id="bl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="bok">Lưu</button></div>`);
  $('#bok').onclick = async () => { const r = await api('dm_luu_pb', { moi: { id: p.id, ten: $('#b_ten').value, mo_ta: $('#b_mt').value, thu_tu: $('#b_tt').value, trang_thai: $('#b_st').value } }); if (!r.ok) return ($('#bl').textContent = r.loi); dongHop(); bao('Đã lưu.'); manDanhMuc($('#body')); };
}

Object.assign(window, { manDangNhap, doiPin, thoat, batDau, moPB, dongHop, xepMenu });

/* ---------- CRM KHÁCH LẺ (CSKH) ---------- */
const HANG = { kim_cuong: 'Kim cương', bach_kim: 'Bạch kim', vang: 'Vàng' };
const hangTag = (h) => (HANG[h] ? `<span class="st s1">${HANG[h]}</span>` : '');
async function manCrm(body, tim) {
  tim = tim || '';
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Khách hàng</h2><span class="sp"></span><button class="btn o" id="khm">+ Khách mới</button></div>
    <div class="loc"><label style="flex:1">Tìm theo SĐT hoặc tên<input class="o" id="ctim" value="${esc(tim)}" placeholder="vd 0912 hoặc Lan"></label><button class="btn p" id="ctimb">Tìm</button></div><div id="ckq" class="panel"><div class="tai">Đang tải…</div></div>`;
  const chay = () => manCrm(body, $('#ctim').value.trim());
  $('#ctimb').onclick = chay; $('#ctim').onkeydown = (e) => { if (e.key === 'Enter') chay(); };
  $('#khm').onclick = () => moFormGhi('khach_one', { sdt: /^\d/.test(tim) ? tim : '' }, '', (r) => manCrm(body, tim));
  await apiDem('crm_tim', { tim }, (r, cu) => {
    const kq = $('#ckq'); if (!kq) return;
    if (!r.ok) { kq.innerHTML = `<div class="trong bad">${esc(r.loi)}</div>`; return; }
    if (!r.ds.length) { kq.innerHTML = `<div class="trong">Không thấy khách nào${tim ? ` khớp "${esc(tim)}"` : ''}. Bấm "+ Khách mới" để thêm.</div>`; return; }
    kq.innerHTML = `<p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${tim ? `${soVN(r.tong)} khách khớp` : `30 khách mua gần nhất`} · danh bạ ${soVN(r.tong_khach)} khách${r.tong > r.ds.length ? ' · hiện 30 đầu' : ''}</p>
      <div class="cuon"><table><thead><tr><th>Khách</th><th>SĐT</th><th>Hạng</th><th class="so">Lần mua</th><th>Mua cuối</th><th class="so">Tổng chi</th><th>Khu vực</th></tr></thead><tbody>
      ${r.ds.map((x, i) => `<tr class="bam" data-c="${i}"><td><b>${esc(x.ten || '(chưa tên)')}</b>${x.nguon === 'One' ? ' <span class="st s4">One</span>' : ''}</td><td>${esc(x.sdt)}</td><td>${hangTag(x.hang)}</td><td class="so">${soVN(x.so_lan_mua)}</td><td>${esc(x.lan_mua_cuoi)}</td><td class="so">${soVN(x.tong_chi)}</td><td>${esc(x.khu_vuc)}</td></tr>`).join('')}</tbody></table></div>`;
    kq.querySelectorAll('[data-c]').forEach((t) => (t.onclick = () => manHoSoKhach(body, r.ds[Number(t.dataset.c)].sdt, () => manCrm(body, tim))));
  });
}
const NHAN_TT = { ten_goi: 'Tên gọi', xung_ho: 'Xưng hô', dia_chi: 'Địa chỉ', khu_vuc: 'Khu vực', hang: 'Hạng', so_lan_mua: 'Số lần mua', tong_chi: 'Tổng chi', lan_mua_dau: 'Mua lần đầu',
  lan_mua_cuoi: 'Mua lần cuối', sp_hay_mua: 'SP hay mua', nguon_dau: 'Nguồn đầu', nguon: 'Nguồn', zalo: 'Zalo', ten_zalo: 'Tên Zalo', nv_phu_trach: 'NV phụ trách', hen_ngay: 'Hẹn ngày', ghi_chu: 'Ghi chú' };
async function manHoSoKhach(body, sdt, quayLai) {
  body.innerHTML = '<div class="tai">Đang mở hồ sơ…</div>';
  const ve = (r, cu) => {
    if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div><button class="btn" id="ql">← Quay lại</button>`; $('#ql').onclick = quayLai; return; }
    const tt = r.thong_tin;
    const gtTT = (k, v) => (k === 'hang' ? (HANG[v] || esc(v)) : k === 'tong_chi' ? soVN(v) + ' đ' : esc(v));
    body.innerHTML = `<div class="loc" style="margin-top:0"><button class="btn" id="ql">← Danh sách</button><h2 class="t" style="margin:0">${esc(tt.ten_goi || sdt)} ${hangTag(tt.hang)}</h2><span class="sp"></span>
        <button class="btn" id="hcs">+ Ghi chăm sóc</button><button class="btn o" id="hdon">+ Đơn mới</button></div>
      <p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}SĐT ${esc(r.sdt)} · hồ sơ từ ${r.nguon === 'CRM' ? 'CRM khách lẻ' : 'One (khách thêm mới)'}</p>
      <div class="two"><div class="panel"><h3>Thông tin</h3><table><tbody>${Object.keys(tt).map((k) => `<tr><td class="mut">${esc(NHAN_TT[k] || k)}</td><td>${gtTT(k, tt[k])}</td></tr>`).join('')}</tbody></table></div>
        <div class="panel"><h3>Việc chăm sóc đang mở (${r.viec.length})</h3>${r.viec.length ? r.viec.map((v, i) => `<div class="kthe"><b>${esc(v.loai)}</b> <span class="mut">${esc(v.ngay)} · ${esc(v.kenh)}</span><p>${esc(v.ly_do)}</p><button class="btn nho" data-v="${i}">Ghi kết quả</button></div>`).join('') : '<div class="trong">Không có việc mở.</div>'}</div></div>
      <div class="panel"><h3>Đơn hàng (${soVN(r.so_don)})</h3>${r.don.length ? `<div class="cuon"><table><thead><tr><th>Ngày</th><th>Sản phẩm</th><th class="so">Tiền</th><th>Trạng thái</th><th>Kênh</th><th>Nguồn</th></tr></thead><tbody>${r.don.map((d) => `<tr><td>${esc(d.ngay)}</td><td title="${esc(d.san_pham)}">${esc(d.san_pham)}</td><td class="so">${soVN(d.tong_tien)}</td><td>${esc(d.trang_thai)}</td><td>${esc(d.kenh)}</td><td><span class="st ${d.nguon === 'One' ? 's1' : 's4'}">${esc(d.nguon)}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="trong">Chưa có đơn.</div>'}</div>
      <div class="panel"><h3>Lịch sử chăm sóc (${r.cham_soc.length})</h3>${r.cham_soc.length ? `<div class="cuon"><table><thead><tr><th>Lúc</th><th>Việc / kênh</th><th>Kết quả</th><th>Khách nói</th><th>Người ghi</th><th>Nguồn</th></tr></thead><tbody>${r.cham_soc.map((c) => `<tr><td>${esc(c.luc)}</td><td>${esc(c.viec)}</td><td>${esc(c.ket_qua)}</td><td title="${esc(c.y_kien)}">${esc(c.y_kien)}</td><td>${esc(c.nguoi)}</td><td><span class="st ${c.nguon === 'One' ? 's1' : 's4'}">${esc(c.nguon)}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="trong">Chưa có lần chăm sóc nào.</div>'}</div>`;
    const moLai = () => manHoSoKhach(body, sdt, quayLai);
    $('#ql').onclick = quayLai;
    $('#hcs').onclick = () => moFormGhi('cham_soc_one', { sdt: r.sdt }, '', moLai);
    $('#hdon').onclick = () => moFormGhi('don_le_one', { sdt: r.sdt, dia_chi_giao: tt.dia_chi || '' }, '', moLai);
    body.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { const v = r.viec[Number(b.dataset.v)]; moFormGhi('cham_soc_one', { sdt: r.sdt, kenh: v.kenh === 'zalo' ? 'Zalo' : '', _an: { viec_id: v.viec_id } }, '', moLai); }));
  };
  await apiDem('crm_ho_so', { sdt }, ve);
}
const NHAN_VIEC = { tra_loi: 'Trả lời tin', hoi_chat_luong: 'Hỏi chất lượng', nhac_mua: 'Nhắc mua lại', moi_nhom: 'Mời vào nhóm', hen: 'Hẹn', gui_ma: 'Gửi mã quà' };
async function manCrmViec(body) {
  await apiDem('crm_viec', {}, (r, cu) => {
    if ($('#body') !== body) return;
    if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    body.innerHTML = `<h2 class="t">Việc chăm sóc</h2><p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}Việc CRM sinh trong 14 ngày, chưa xong. Ghi kết quả trên One thì việc ẩn khỏi danh sách này (CRM cũ vẫn giữ trạng thái của nó).</p>
      <div class="panel"><h3>Việc đang mở (${soVN(r.so_viec)})</h3>${r.viec.length ? `<div class="cuon"><table><thead><tr><th>Ngày</th><th>Khách</th><th>SĐT</th><th>Việc</th><th>Lý do</th><th></th></tr></thead><tbody>${r.viec.map((v, i) => `<tr><td>${esc(v.ngay)}</td><td><a href="#" data-h="${i}">${esc(v.ten || '(chưa tên)')}</a> ${hangTag(v.hang)}</td><td>${esc(v.sdt)}</td><td>${esc(NHAN_VIEC[v.loai] || v.loai)}</td><td title="${esc(v.ly_do)}">${esc(v.ly_do)}</td><td><button class="btn nho" data-v="${i}">Ghi kết quả</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="trong">Không còn việc mở. 👍</div>'}</div>
      <div class="panel"><h3>Hàng chờ Messenger chưa xong (${r.mess.length})</h3>${r.mess.length ? `<div class="cuon"><table><thead><tr><th>Lúc</th><th>Loại</th><th>Tóm tắt</th><th>SĐT</th><th>Món</th><th>Trạng thái</th><th>NV</th></tr></thead><tbody>${r.mess.map((m) => `<tr><td>${esc(m.luc)}</td><td>${esc(m.loai)}</td><td title="${esc(m.tom_tat)}">${esc(m.tom_tat)}</td><td>${esc(m.sdt)}</td><td>${esc(m.mon)}</td><td>${esc(m.trang_thai)}</td><td>${esc(m.nv)}</td></tr>`).join('')}</tbody></table></div><p class="mut">Đổi trạng thái hàng chờ Messenger vẫn làm trên CRM cũ.</p>` : '<div class="trong">Hàng chờ trống.</div>'}</div>`;
    const lai = () => manCrmViec(body);
    body.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { const v = r.viec[Number(b.dataset.v)]; moFormGhi('cham_soc_one', { sdt: v.sdt, kenh: v.kenh === 'zalo' ? 'Zalo' : '', _an: { viec_id: v.viec_id } }, '', lai); }));
    body.querySelectorAll('[data-h]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); manHoSoKhach(body, r.viec[Number(a.dataset.h)].sdt, lai); }));
  });
}

/* ---------- VIỆC: Lịch tháng · Gantt 2 tuần · Thống kê (như app Điều hành cũ) ---------- */
const KHOI_TEN = { sx: 'Sản xuất', vh: 'Vận hành', kd: 'Kinh doanh', kt: 'Kế toán', '': 'Khác' };
const congNgayJ = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const thu2J = (d) => { const t = new Date(d + 'T00:00:00Z').getUTCDay(); return congNgayJ(d, t === 0 ? -6 : 1 - t); };
const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const thuJ = (d) => THU[new Date(d + 'T00:00:00Z').getUTCDay()];
const ddmmJ = (d) => d.slice(8) + '/' + d.slice(5, 7);
function chuanViec(dong) {
  const nay = homNay();
  return dong.map((d) => {
    const b = boDauJ(d.trang_thai);
    const tt = /hoan thanh|xong/.test(b) ? 'Xong' : /huy/.test(b) ? 'Hủy' : /gia han/.test(b) ? 'Xin gia hạn' : /dang lam/.test(b) ? 'Đang làm' : 'Chờ nhận';
    const han = String(d.han || '').slice(0, 10), bd0 = String(d.bat_dau || d.tao_luc || '').slice(0, 10) || han;
    const xong = tt === 'Xong' ? (d._nguon === 'One' && d.sua_luc ? String(d.sua_luc).slice(0, 10) : han) : '';
    return { d, tt, han, bd: bd0 && han && bd0 > han ? han : bd0, xong, khoi: KHOI_TEN[d.khoi] || d.khoi || 'Khác', nguoi: d.nguoi_nhan || '?', tre: tt !== 'Xong' && han && han < nay };
  }).filter((x) => x.tt !== 'Hủy' && x.han);
}
const lopTT = (x) => (x.tt === 'Xong' ? 'ok' : x.tre ? 'bad' : x.tt === 'Xin gia hạn' ? 'warn' : x.tt === 'Đang làm' ? 'info' : 'mute');
const MAU_VIEC = '<div class="mau"><span><i class="bad"></i>Trễ</span><span><i class="info"></i>Đang làm</span><span><i class="warn"></i>Xin gia hạn</span><span><i class="mute"></i>Chờ nhận</span><span><i class="ok"></i>Xong</span></div>';
function xemViec(x) {
  const d = x.d;
  hop(`<h3>${esc(d.viec)}</h3><table><tbody>${[['Người nhận', d.nguoi_nhan], ['Khối', x.khoi], ['Bắt đầu', x.bd], ['Hạn', x.han], ['Trạng thái', d.trang_thai + (x.tre ? ' · TRỄ' : '')], ['Ưu tiên', d.uu_tien], ['Người giao', d.nguoi_tao], ['Ghi chú', d.ghi_chu], ['Nguồn', d._nguon]]
    .filter((r) => r[1]).map((r) => `<tr><td class="mut">${r[0]}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
    <p class="mut">${d._nguon === 'One' ? 'Đổi trạng thái / hạn: về chế độ Bảng, bấm Sửa.' : 'Việc hệ cũ: đổi trạng thái trên app cũ / bot.'}</p><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
}
function veViecKhac(ds, dong, kieu) {
  const v = chuanViec(dong), nay = homNay();
  const gan = () => ds.querySelectorAll('[data-vx]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); xemViec(v[Number(b.dataset.vx)]); }));
  if (kieu === 'lich') {
    const th = S.lichThang || nay.slice(0, 7), y = +th.slice(0, 4), m = +th.slice(5, 7);
    const dau = th + '-01', cuoi = th + '-' + String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0');
    const bd = thu2J(dau), kt = congNgayJ(thu2J(cuoi), 6), theo = {};
    v.forEach((x, i) => (theo[x.han] = theo[x.han] || []).push(i));
    const chon = S.lichNgay && S.lichNgay.slice(0, 7) === th ? S.lichNgay : (nay.slice(0, 7) === th ? nay : dau);
    let o = '';
    for (let n = bd; n <= kt; n = congNgayJ(n, 1)) {
      const a = theo[n] || [];
      o += `<div class="lc ${n.slice(0, 7) !== th ? 'ngoai' : ''} ${n === nay ? 'hn' : ''} ${n === chon ? 'chon' : ''}" data-ln="${n}"><span class="so">${+n.slice(8)}</span>${a.slice(0, 3).map((i) => `<span class="lcv ${lopTT(v[i])}" data-vx="${i}" title="${esc(v[i].d.viec)}">${esc(v[i].nguoi)} · ${esc(String(v[i].d.viec).slice(0, 24))}</span>`).join('')}${a.length > 3 ? `<span class="lcm">+${a.length - 3} việc</span>` : ''}</div>`;
    }
    const aChon = theo[chon] || [];
    ds.innerHTML = `<div class="panel"><div class="lnav"><button class="btn nho" data-lt="-1">‹</button><b>Tháng ${m}/${y}</b><button class="btn nho" data-lt="1">›</button>${th !== nay.slice(0, 7) ? '<button class="btn nho" data-lt="0">Tháng này</button>' : ''}</div>
      <div class="lgrid">${THU.slice(1).concat('CN').map((t) => `<b>${t}</b>`).join('')}${o}</div>${MAU_VIEC}</div>
      <div class="panel"><h3>${thuJ(chon)} ${ddmmJ(chon)} · ${aChon.length} việc đến hạn</h3>${aChon.length ? `<table><tbody>${aChon.map((i) => `<tr class="bam" data-vx="${i}"><td><span class="st ${lopTT(v[i])}">${esc(v[i].tre ? 'Trễ' : v[i].tt)}</span></td><td>${esc(v[i].d.viec)}</td><td>${esc(v[i].nguoi)}</td><td>${esc(v[i].khoi)}</td></tr>`).join('')}</tbody></table>` : '<div class="trong">Không có việc đến hạn ngày này.</div>'}
      <p class="mut">Việc nằm theo ngày hạn; gồm việc hệ cũ và việc giao trên One (200 việc mới nhất).</p></div>`;
    ds.querySelectorAll('[data-lt]').forEach((b) => (b.onclick = () => { const d = +b.dataset.lt; if (!d) S.lichThang = ''; else { const t = new Date(Date.UTC(y, m - 1 + d, 1)); S.lichThang = t.toISOString().slice(0, 7); } S.lichNgay = ''; veViecKhac(ds, dong, kieu); }));
    ds.querySelectorAll('[data-ln]').forEach((c) => (c.onclick = () => { S.lichNgay = c.dataset.ln; veViecKhac(ds, dong, kieu); }));
    return gan();
  }
  if (kieu === 'gantt') {
    const tu = S.ganttTu || thu2J(congNgayJ(nay, -3)), N = 14, ngays = Array.from({ length: N }, (_, i) => congNgayJ(tu, i)), den = ngays[N - 1];
    const cot = (n) => ngays.indexOf(n) + 1;
    const rows = v.map((x, i) => ({ x, i, cuoi: x.xong || (x.tre ? nay : x.han) })).filter((r) => r.x.bd && r.x.bd <= den && r.cuoi >= tu);
    const thanh = (a, b, lop, i) => { if (!a || !b || b < tu || a > den) return ''; const s1 = a < tu ? tu : a, s2 = b > den ? den : b; return `<span class="gb ${lop}" data-vx="${i}" style="grid-column:${cot(s1)} / ${cot(s2) + 1}"></span>`; };
    const nen = ngays.map((n, j) => (['T7', 'CN'].includes(thuJ(n)) ? `<span class="gcn" style="grid-column:${j + 1}"></span>` : '')).join('') + (ngays.includes(nay) ? `<span class="gnay" style="grid-column:${cot(nay)}"></span>` : '');
    const nhom = {};
    rows.forEach((r) => { ((nhom[r.x.khoi] = nhom[r.x.khoi] || {})[r.x.nguoi] = nhom[r.x.khoi][r.x.nguoi] || []).push(r); });
    const than = Object.keys(nhom).sort().map((k) => { const ng = nhom[k], tat = Object.values(ng).flat(), tre = tat.filter((r) => r.x.tre).length;
      return `<div class="gk">${esc(k)} <em>${tat.length} việc</em>${tre ? ` <em class="bad">${tre} trễ</em>` : ''}</div>` + Object.keys(ng).sort().map((p) => `<div class="gp">${esc(p)} · ${ng[p].length}</div>` + ng[p].sort((a, b) => (a.x.bd < b.x.bd ? -1 : 1)).map((r) => {
        const x = r.x, bars = x.xong ? thanh(x.bd, x.xong, 'ok', r.i) : thanh(x.bd, x.han, lopTT(x) === 'bad' ? 'mute' : lopTT(x), r.i) + (x.tre ? thanh(congNgayJ(x.han, 1), nay, 'bad', r.i) : '');
        return `<button class="gl0" data-vx="${r.i}" title="${esc(x.d.viec)}">${esc(x.d.viec)}</button><div class="gr">${nen}${bars}</div>`; }).join('')).join(''); }).join('');
    ds.innerHTML = `<div class="panel"><div class="lnav"><button class="btn nho" data-gt="-1">‹</button><b>${ddmmJ(tu)} – ${ddmmJ(den)}</b><button class="btn nho" data-gt="1">›</button>${S.ganttTu ? '<button class="btn nho" data-gt="0">Về hôm nay</button>' : ''}</div>
      ${rows.length ? `<div class="gw"><div class="gt"><div class="gh0">Khối · người · việc</div>${ngays.map((n) => `<div class="gh1 ${['T7', 'CN'].includes(thuJ(n)) ? 'cn' : ''} ${n === nay ? 'hn' : ''}">${thuJ(n)}<b>${+n.slice(8)}</b></div>`).join('')}${than}</div></div>` : '<div class="trong">Không có việc nào trong 2 tuần này.</div>'}
      ${MAU_VIEC}<p class="mut">Thanh từ ngày bắt đầu (hoặc ngày giao) tới hạn. Vạch đỏ: hôm nay. Đỏ: quá hạn tới hôm nay. Bấm việc để xem.</p></div>`;
    ds.querySelectorAll('[data-gt]').forEach((b) => (b.onclick = () => { const g = +b.dataset.gt; S.ganttTu = g ? congNgayJ(tu, 7 * g) : ''; veViecKhac(ds, dong, kieu); }));
    return gan();
  }
  // Thống kê
  const mo = v.filter((x) => x.tt !== 'Xong'), tre = mo.filter((x) => x.tre), x7 = v.filter((x) => x.xong && x.xong >= truNgay(6)), x30 = v.filter((x) => x.xong && x.xong >= truNgay(29));
  const theo = (k) => { const o = {}; v.forEach((x) => { const g = o[x[k]] || (o[x[k]] = { mo: 0, tre: 0, gh: 0, xong: 0 }); if (x.tt === 'Xong') { if (x.xong >= truNgay(29)) g.xong++; } else { g.mo++; if (x.tre) g.tre++; if (x.tt === 'Xin gia hạn') g.gh++; } }); return o; };
  const bangTK = (t, o, ten) => { const ks = Object.keys(o).sort((a, b) => o[b].mo - o[a].mo || o[b].tre - o[a].tre); const mx = Math.max(1, ...ks.map((k) => o[k].mo));
    return `<div class="panel nho2"><h3>${t}</h3><div class="cuon"><table><thead><tr><th>${ten}</th><th>Đang mở</th><th>Trễ</th><th>Xin gia hạn</th><th>Xong 30 ngày</th></tr></thead><tbody>${ks.map((k) => `<tr><td>${esc(k)}</td><td class="so tb"><i style="width:${Math.round(o[k].mo / mx * 100)}%"></i><span>${o[k].mo}</span></td><td class="so ${o[k].tre ? 'bad' : ''}">${o[k].tre}</td><td class="so">${o[k].gh}</td><td class="so">${o[k].xong}</td></tr>`).join('')}</tbody></table></div></div>`; };
  const bay = Array.from({ length: 7 }, (_, i) => truNgay(6 - i));
  ds.innerHTML = `<div class="kpis"><div class="k"><small>Việc đang mở</small><b>${mo.length}</b></div><div class="k"><small>Quá hạn</small><b class="${tre.length ? 'bad' : 'ok'}">${tre.length}</b></div>
    <div class="k"><small>Xin gia hạn</small><b class="warn">${mo.filter((x) => x.tt === 'Xin gia hạn').length}</b></div><div class="k"><small>Xong 7 ngày</small><b class="ok">${x7.length}</b></div><div class="k"><small>Xong 30 ngày</small><b>${x30.length}</b></div>
    <div class="k"><small>Tỉ lệ trễ / đang mở</small><b>${mo.length ? Math.round(tre.length * 100 / mo.length) : 0}%</b></div></div>
    <div class="bieu-l">${veBieu({ t: 'Việc đến hạn 7 ngày tới', nhan: Array.from({ length: 7 }, (_, i) => ddmmJ(congNgayJ(nay, i))), cot: Array.from({ length: 7 }, (_, i) => mo.filter((x) => x.han === congNgayJ(nay, i)).length) })}
      ${veBieu({ t: 'Việc xong 7 ngày qua', nhan: bay.map(ddmmJ), cot: bay.map((d) => v.filter((x) => x.xong === d).length) })}</div>
    <div class="tq-l">${bangTK('Theo người nhận', theo('nguoi'), 'Người')}${bangTK('Theo khối', theo('khoi'), 'Khối')}
    <div class="panel rong"><h3>Việc quá hạn (${tre.length})</h3>${tre.length ? `<table><tbody>${tre.sort((a, b) => (a.han < b.han ? -1 : 1)).map((x) => `<tr class="bam" data-vx="${v.indexOf(x)}"><td>${ddmmJ(x.han)}</td><td>${esc(x.d.viec)}</td><td>${esc(x.nguoi)}</td><td>${esc(x.khoi)}</td></tr>`).join('')}</tbody></table>` : '<div class="trong">Không có việc quá hạn.</div>'}</div></div>
    <p class="mut">Tính trên 200 việc mới nhất (hệ cũ + giao trên One). "Xong" của việc hệ cũ lấy theo ngày hạn vì hệ cũ không ghi ngày xong.</p>`;
  gan();
}

/* ---------- HẠ TẦNG (chỉ Chủ) ---------- */
/** Báo cáo AI — bảng "Tổng quan bộ máy" (chỉ Chủ; máy chủ chặn theo vai). */
const BM_S = { pb: '', tt: '', tim: '' };
const BM_TT = [['✅', 'ổn'], ['🟡', 'đang làm / chờ anh'], ['⚠️', 'để mắt'], ['🔴', 'lỗi, kẹt'], ['💤', 'ngủ'], ['⏸️', 'đã bỏ']];
/* KỶ LUẬT VIỆC GIAO (anh chốt 15/12): không nhận trong 24 giờ / chậm mỗi ngày → trừ thưởng 100k NV · 300k QL; bỏ Chủ nhật; việc giao trên One từ 16/12 */
let KL_THANG = '';
function manKyLuat(body) {
  if (!KL_THANG) KL_THANG = homNay().slice(0, 7);
  const lui = (n) => { const [y, m] = KL_THANG.split('-').map(Number), d = new Date(y, m - 1 + n, 1); KL_THANG = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); manKyLuat(body); };
  apiDem('ky_luat', { thang: KL_THANG }, (r, cu) => {
    if (!r.ok) { body.innerHTML = `<div class="panel loi">${esc(r.loi || 'Lỗi')}</div>`; return; }
    const tong = r.tong.reduce((a, x) => a + x.tien, 0);
    body.innerHTML = `<div class="loc"><button class="btn nho" id="klt">‹</button><b>Tháng ${esc(r.thang.slice(5))}/${esc(r.thang.slice(0, 4))}</b><button class="btn nho" id="kls">›</button><span class="sp"></span>${cu ? '<span class="st s4">đang cập nhật…</span>' : ''}</div>
      <div class="panel"><p class="mut">Quy định (từ ${esc(r.tu.slice(8))}/${esc(r.tu.slice(5, 7))}/${esc(r.tu.slice(0, 4))}): không bấm <b>Nhận việc</b> trong 24 giờ, hoặc hoàn thành <b>chậm mỗi ngày</b> → trừ thưởng ${soVN(r.muc.nv)} đ nhân viên · ${soVN(r.muc.ql)} đ quản lý. Không tính Chủ nhật. Chỉ việc giao trên One.</p></div>
      <div class="panel"><h3>Tổng theo người${tong ? ' · ' + soVN(tong) + ' đ' : ''}</h3>${r.tong.length ? `<div class="cuon"><table><thead><tr><th>Người</th><th>Vai</th><th>Lỗi</th><th>Ngày chậm</th><th>Trừ thưởng</th></tr></thead><tbody>${r.tong.map((x) => `<tr><td>${esc(x.ten)}</td><td>${esc(x.vai)}</td><td class="so">${x.so_loi}</td><td class="so">${x.so_ngay}</td><td class="so" style="color:#c63d2f;font-weight:600">${soVN(x.tien)} đ</td></tr>`).join('')}</tbody></table></div>` : '<div class="trong">Tháng này chưa ai vi phạm. 👍</div>'}</div>
      ${r.dong.length ? `<div class="panel"><h3>Chi tiết (${r.dong.length})</h3>${r.dong.map((d) => `<div class="tbi"><b>${esc(d.ten)} · ${esc(d.loi)}${d.dang_chay ? ' <span class="st s3">còn tăng</span>' : ''}</b><p>${esc(d.viec)}</p><span class="mut">${esc(d.ma)} · giao bởi ${esc(d.giao)} · ${esc(d.mo_ta)} · trạng thái ${esc(d.trang_thai)}</span><div style="color:#c63d2f;font-weight:600">− ${soVN(d.tien)} đ</div></div>`).join('')}</div>` : ''}`;
    $('#klt').onclick = () => lui(-1); $('#kls').onclick = () => lui(1);
  });
}
async function manBoMay(body, lamMoi) {
  const ve = (r, cu) => {
    if ($('#body') !== body) return;
    if (!r.ok) { body.innerHTML = `<h2 class="t">Báo cáo AI</h2><div class="panel bad">${esc(r.loi)}</div>`; return; }
    const pbs = [...new Set(r.dong.map((d) => d.pb))];
    const dem = (f) => r.dong.filter(f).length;
    const loc = r.dong.filter((d) => (!BM_S.pb || d.pb === BM_S.pb) && (!BM_S.tt || d.ma_tt === BM_S.tt) && (!BM_S.tim || boDauJ(d.agent + ' ' + d.lam + ' ' + d.kq).includes(boDauJ(BM_S.tim))));
    const nhom = {}; loc.forEach((d) => (nhom[d.pb] = nhom[d.pb] || []).push(d));
    body.innerHTML = `<h2 class="t">Báo cáo AI — Tổng quan bộ máy</h2>
      <p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${esc(r.tieu_de)} · đọc lúc ${esc(String(r.doc_luc).slice(11, 16))} · 🔒 chỉ tài khoản Chủ</p>
      <div class="bmtt">${BM_TT.map(([k, t]) => `<button class="bmc ${BM_S.tt === k ? 'on' : ''}" data-bmtt="${k}" title="${t}"><b>${k}</b> ${dem((d) => d.ma_tt === k)}<small>${t}</small></button>`).join('')}</div>
      <div class="loc"><select class="o" id="bmpb"><option value="">Mọi phòng (${r.dong.length})</option>${pbs.map((p) => `<option ${p === BM_S.pb ? 'selected' : ''} value="${esc(p)}">${esc(p)} (${dem((d) => d.pb === p)})</option>`).join('')}</select>
        <input class="o" id="bmtim" placeholder="Tìm agent / nội dung" value="${esc(BM_S.tim)}"><button class="btn nho" id="bmmoi">↻ Đọc lại</button></div>
      <p class="mut">${loc.length}/${r.dong.length} agent${BM_S.pb || BM_S.tt || BM_S.tim ? ' · <a href="#" id="bmxoa">bỏ lọc</a>' : ''} · <a href="${esc(r.url)}" target="_blank" rel="noopener">Mở Sheet gốc ↗</a></p>
      ${Object.keys(nhom).map((p) => `<div class="panel"><h3>${esc(p)} <span class="mut">(${nhom[p].length})</span></h3>${nhom[p].map((d) => `<div class="bmd">
        <div class="bmh"><span class="bmi">${esc(d.ma_tt || d.tt || '❓')}</span><b>${esc(d.agent)}</b>${d.nk ? `<span class="mut bmnk">📝 ${esc(d.nk)}</span>` : ''}</div>
        ${d.lam ? `<div class="mut">${esc(d.lam)}</div>` : ''}
        ${d.kq ? `<div class="bmkq">${esc(d.kq)}</div>` : ''}
        ${d.link ? `<a class="btn nho" href="${esc(d.link)}" target="_blank" rel="noopener">Mở kết quả ↗</a>` : d.link_chu ? `<div class="mut">🔗 ${esc(d.link_chu)}</div>` : ''}</div>`).join('')}</div>`).join('') || '<p class="mut">Không có agent khớp bộ lọc.</p>'}
      <p class="mut">${esc(r.chu_thich)}</p>`;
    body.querySelectorAll('[data-bmtt]').forEach((b) => (b.onclick = () => { BM_S.tt = BM_S.tt === b.dataset.bmtt ? '' : b.dataset.bmtt; ve(r); }));
    $('#bmpb').onchange = (e) => { BM_S.pb = e.target.value; ve(r); };
    $('#bmtim').oninput = (e) => { BM_S.tim = e.target.value; clearTimeout(ve.t); ve.t = setTimeout(() => { ve(r); const x = $('#bmtim'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 300); };
    $('#bmmoi').onclick = () => manBoMay(body, true);
    if ($('#bmxoa')) $('#bmxoa').onclick = (e) => { e.preventDefault(); BM_S.pb = BM_S.tt = BM_S.tim = ''; ve(r); };
  };
  if (lamMoi) { body.querySelector('#bmmoi') && (body.querySelector('#bmmoi').disabled = true); const r = await api('bo_may', { lam_moi: 1 }); return ve(r); }
  await apiDem('bo_may', {}, ve);
}

async function manHaTang(body) {
  await apiDem('ha_tang', {}, (r, cu) => {
    if ($('#body') !== body) return;
    if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    const lk = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
    body.innerHTML = `<h2 class="t">Hạ tầng dữ liệu</h2><p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}Phiên bản máy chủ ${esc(r.phien_ban)} · chỉ tài khoản Chủ thấy trang này.</p>
      <div class="panel"><h3>Đường dẫn chính</h3><table><tbody><tr><td class="mut">App NemThanh One</td><td>${lk(r.app, r.app)}</td></tr><tr><td class="mut">Mã nguồn (GitHub)</td><td>${lk(r.ma_nguon, r.ma_nguon)}</td></tr><tr><td class="mut">Máy chủ dữ liệu (Apps Script)</td><td>${lk(r.api, 'Mở URL máy chủ')}</td></tr></tbody></table></div>
      <div class="panel"><h3>8 sổ dữ liệu mới (One ghi vào đây)</h3><div class="cuon"><table><thead><tr><th>Sổ</th><th>Bảng chép từ hệ cũ (lần chép cuối)</th><th>Bảng nhập trên One</th></tr></thead><tbody>
        ${r.moi.map((s) => `<tr><td>${lk(s.url, s.ten)}</td><td>${s.bang.map((b) => `<div title="${esc(b.tu)} · mỗi ${b.phut} phút"><b>${esc(b.ten)}</b> <span class="mut">← ${esc(b.tu)} · ${esc(b.cuoi)}</span></div>`).join('') || '<span class="mut">—</span>'}</td><td>${s.one.map(esc).join(', ') || '<span class="mut">—</span>'}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="panel"><h3>Sheet hệ cũ (One chỉ ĐỌC, không ghi)</h3><table><tbody>${r.cu.map((s) => `<tr><td>${lk(s.url, s.ten)}</td><td class="mut">${s.so_viec} bảng được chép sang One</td></tr>`).join('')}</tbody></table></div>`;
  });
}

/* ---------- BÁO CÁO DOANH SỐ (Điều hành): mở mới theo sale · Thanh Hóa ---------- */
async function manBaoCao(body, ten, loai, thang) {
  thang = thang || homNay().slice(0, 7);
  const dang = S.dang;
  await apiDem(loai, { thang }, (r, cu) => {
    if ($('#body') !== body || S.dang !== dang) return;
    veTongQuan(body, ten, r, cu);
    const h = body.querySelector('h2.t'); if (!h) return;
    h.outerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">${esc(ten)}</h2><span class="sp"></span><label>Tháng<input type="month" class="o" id="bcth" value="${esc(thang)}"></label></div>`;
    $('#bcth').onchange = () => manBaoCao(body, ten, loai, $('#bcth').value);
  });
}

/* ---------- VẬN HÀNH theo kỳ + lịch tuần từng khối (làm lại trang Khối + Vận hành app cũ) ---------- */
const VH_S = { ky: 'tuan', ngay: '', khoi: '' };
const KHOI_DS = ['', 'Sản xuất', 'Vận hành', 'Kinh doanh', 'Kế toán'];
const DV_KIEU = { giao: 'CH', sale: 'điểm', kho: 'SL', kt: '' };
async function manVanHanh(body) {
  const q = { ky: VH_S.ky, ngay: VH_S.ngay || homNay(), khoi: VH_S.khoi };
  await apiDem('van_hanh', q, (r, cu) => {
    if ($('#body') !== body) return;
    if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    const tt = r.tom, nhan = r.ky === 'ngay' ? ddmmJ(r.tu) : `${ddmmJ(r.tu)} – ${ddmmJ(r.den)}`;
    const soO = (n, c) => (n.kieu === 'kho' ? (c.sl ? soVN(c.sl) + ' SL' : '') : n.kieu === 'kt' ? '' : c.so ? `${c.so} ${DV_KIEU[n.kieu]}` : '');
    const lopO = (c) => (c == null ? 'tl' : c.vang ? 'vg' : c.quen || c.muon || c.ve_som || c.dat === 0 ? 'cb' : c.vao ? 'ok' : '');
    let than;
    if (r.ky === 'thang') {
      than = `<div class="panel"><div class="cuon"><table><thead><tr><th>Khối</th><th>Người</th><th>Chức vụ</th><th class="so">Công</th><th class="so">Muộn</th><th class="so">Về sớm</th><th class="so">Quên ra</th><th class="so">Vắng</th><th class="so">Ngày đạt / ngày làm</th><th class="so">Tổng CH / điểm / SL</th><th class="so">Tiền giao (đ)</th></tr></thead><tbody>
        ${r.nguoi.map((n) => { const t = n.tong; return `<tr><td>${esc(n.khoi)}</td><td><b>${esc(n.ten)}</b></td><td class="mut">${esc(n.chuc_vu)}</td><td class="so">${t.cong}</td><td class="so ${t.muon ? 'warn' : ''}">${t.muon}</td><td class="so ${t.ve_som ? 'warn' : ''}">${t.ve_som}</td><td class="so ${t.quen ? 'warn' : ''}">${t.quen}</td><td class="so ${t.vang ? 'bad' : ''}">${t.vang}</td><td class="so">${t.ngay_lam ? `${t.ngay_dat}/${t.ngay_lam}` : '—'}</td><td class="so">${soVN(n.kieu === 'kho' ? t.sl : t.so)}</td><td class="so">${t.tien ? soVN(Math.round(t.tien)) : ''}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    } else {
      than = `<div class="panel"><div class="cuon"><table class="vhl"><thead><tr><th>Người</th>${r.ngays.map((d) => `<th class="${d === r.hom_nay ? 'hn' : ''}">${thuJ(d)} ${ddmmJ(d)}</th>`).join('')}${r.ky === 'tuan' ? '<th>Cả tuần</th>' : ''}</tr></thead><tbody>
        ${(() => { let k0 = ''; return r.nguoi.map((n) => { const dau = n.khoi !== k0 ? `<tr class="vhk"><td colspan="${r.ngays.length + 2}">${esc(n.khoi)}</td></tr>` : ''; k0 = n.khoi;
          return dau + `<tr><td><b>${esc(n.ten)}</b><br><span class="mut">${esc(n.chuc_vu)}</span></td>${r.ngays.map((d) => { const c = n.ngay[d];
            if (c == null) return '<td class="vho tl"></td>';
            return `<td class="vho ${lopO(c)}">${c.vao || c.ra ? `<div>${c.vao || '—'}–${c.ra || (c.quen ? '?' : '…')}</div>` : (c.vang ? '<div>vắng</div>' : '')}<div class="mut">${soO(n, c)}${c.dat === 1 ? ' ✓' : ''}</div>${[c.muon ? 'muộn' : '', c.ve_som ? 'về sớm' : '', c.quen ? 'quên ra' : '', c.dat === 0 ? 'chưa đạt' : ''].filter(String).map((x) => `<span class="vht">${x}</span>`).join('')}</td>`; }).join('')}
            ${r.ky === 'tuan' ? `<td class="mut">${n.tong.cong} công${n.tong.ngay_lam ? ` · đạt ${n.tong.ngay_dat}/${n.tong.ngay_lam}` : ''}${n.tong.muon ? ` · muộn ${n.tong.muon}` : ''}</td>` : ''}</tr>`; }).join(''); })()}</tbody></table></div></div>`;
    }
    body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Vận hành · ${esc(nhan)}</h2><span class="sp"></span>
        <div class="xem">${[['ngay', 'Ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng']].map(([k, t]) => `<button class="btn nho ${r.ky === k ? 'p' : ''}" data-ky="${k}">${t}</button>`).join('')}</div>
        <button class="btn nho" data-lui="-1">‹</button><input type="date" class="o" id="vhng" value="${esc(q.ngay)}" style="width:auto"><button class="btn nho" data-lui="1">›</button></div>
      ${r.khoa_khoi ? '' : `<div class="xem" style="margin:6px 0">${KHOI_DS.map((k) => `<button class="btn nho ${r.khoi === k ? 'p' : ''}" data-khoi="${esc(k)}">${k || 'Tất cả khối'}</button>`).join('')}</div>`}
      <p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${r.khoa_khoi ? `Khối ${esc(r.khoi)} · ` : ''}Tính lúc ${esc(String(r.tinh_luc).replace('T', ' ').slice(0, 16))}</p>
      <div class="kpis"><div class="k"><small>Người phải chấm</small><b>${tt.nguoi}</b></div><div class="k"><small>Lượt công</small><b>${tt.cong}</b></div><div class="k"><small>Đi muộn</small><b class="${tt.muon ? 'warn' : 'ok'}">${tt.muon}</b></div>
        <div class="k"><small>Về sớm</small><b class="${tt.ve_som ? 'warn' : 'ok'}">${tt.ve_som}</b></div><div class="k"><small>Quên chấm ra</small><b class="${tt.quen ? 'warn' : 'ok'}">${tt.quen}</b></div><div class="k"><small>Vắng</small><b class="${tt.vang ? 'bad' : 'ok'}">${tt.vang}</b></div></div>
      ${than}<p class="mut">${esc(r.luat)}. Nguồn: chấm công, hóa đơn giao, ghé thăm, sản lượng (chép từ hệ cũ).</p>`;
    const lai = () => manVanHanh(body);
    body.querySelectorAll('[data-ky]').forEach((b) => (b.onclick = () => { VH_S.ky = b.dataset.ky; lai(); }));
    body.querySelectorAll('[data-khoi]').forEach((b) => (b.onclick = () => { VH_S.khoi = b.dataset.khoi; lai(); }));
    body.querySelectorAll('[data-lui]').forEach((b) => (b.onclick = () => { const st = r.ky === 'ngay' ? 1 : r.ky === 'tuan' ? 7 : 0; const d = q.ngay;
      if (st) VH_S.ngay = congNgayJ(d, st * +b.dataset.lui); else { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1 + +b.dataset.lui, 1)); VH_S.ngay = t.toISOString().slice(0, 10); } lai(); }));
    $('#vhng').onchange = () => { VH_S.ngay = $('#vhng').value; lai(); };
  });
}

/* ---------- ĐỐI CHIẾU One với hệ cũ (chỉ Chủ) ---------- */
async function manDoiChieu(body, chay) {
  body.innerHTML = `<h2 class="t">Đối chiếu One với hệ cũ</h2><div class="panel"><div class="tai">${chay ? 'Đang đối chiếu lại (1–3 phút)…' : 'Đang tải…'}</div></div>`;
  const r = await api('doi_chieu', chay ? { chay } : {});
  if ($('#body') !== body) return;
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const d = r.dem || {}, nhom = {};
  (r.muc || []).forEach((m) => (nhom[m.nhom] = nhom[m.nhom] || []).push(m));
  const thu = { '🔴': 0, '⚠️': 1, '✅': 2 };
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Đối chiếu One với hệ cũ</h2><span class="sp"></span>
      <label>Ngày kiểm<input type="date" class="o" id="dcng" value="${esc(r.ngay_kiem || truNgay(1))}"></label><button class="btn p" id="dcchay">Chạy lại ngay</button></div>
    <p class="mut">${r.chua ? 'Chưa có lần đối chiếu nào — bấm Chạy lại ngay.' : `Lần ${esc(r.lan)} · kiểm số ngày ${esc(ddmmJ(String(r.ngay_kiem)))} · chạy lúc ${esc(String(r.luc).replace('T', ' ').slice(0, 16))}${r.giay ? ` · ${r.giay} giây` : ''}. Tự chạy 6h30 mỗi sáng (kiểm số ngày hôm qua).`}</p>
    <div class="kpis"><div class="k"><small>Khớp</small><b class="ok">${d['✅'] || 0}</b></div><div class="k"><small>Để mắt</small><b class="warn">${d['⚠️'] || 0}</b></div><div class="k"><small>Lệch / lỗi</small><b class="${d['🔴'] ? 'bad' : 'ok'}">${d['🔴'] || 0}</b></div></div>
    ${Object.keys(nhom).sort().map((n) => `<div class="panel"><h3>${esc(n)}</h3><div class="cuon"><table><thead><tr><th></th><th>Mục</th><th class="so">Hệ cũ</th><th class="so">One</th><th>Ghi chú</th></tr></thead><tbody>
      ${nhom[n].sort((a, b) => thu[a.ket_qua] - thu[b.ket_qua]).map((m) => `<tr><td>${esc(m.ket_qua)}</td><td><b>${esc(m.muc)}</b></td><td class="so">${esc(m.cu)}</td><td class="so">${esc(m.moi)}</td><td class="mut">${esc(m.ghi_chu)}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}
    ${n3(r)}
    ${(r.lich || []).length ? `<div class="panel"><h3>Các lần gần đây</h3><table><thead><tr><th>Lần</th><th>Ngày kiểm</th><th class="so">🔴</th><th class="so">⚠️</th></tr></thead><tbody>${r.lich.map((l) => `<tr><td>${esc(l.lan)}</td><td>${esc(ddmmJ(String(l.ngay_kiem)))}</td><td class="so ${l.do ? 'bad' : ''}">${l.do}</td><td class="so">${l.vang}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  $('#dcchay').onclick = () => manDoiChieu(body, $('#dcng').value || truNgay(1));
  function n3() { return '<p class="mut">Nhóm 3: cửa hàng · SL giao · SL đổi · doanh thu — tính từ Sheet hóa đơn cũ so với bảng chép trên One (doanh thu trừ thu hồi, giống app cũ).</p>'; }
}

/* ---------- CHẤM CÔNG + BẢNG CÔNG ---------- */
const CC_S = { thang: '', nv: '' };
const maMay = () => { let m = localStorage.getItem('one_ma_may'); if (!m) { m = 'M' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('one_ma_may', m); } return m; };
/* Lấy vị trí (V-261222-03): đủ chính xác (≤ 30 m) là xong ngay; sau 7 giây có điểm ≤ 100 m thì dùng; tối đa 20 giây lấy điểm tốt nhất. */
function layGPS(tien) {
  return new Promise((ok) => {
    if (!navigator.geolocation) return ok({ loi: 'Máy không hỗ trợ định vị' });
    let tot = null, xong = false, w = null, h1 = 0, h2 = 0, qua7 = false;
    const het = (kq) => { if (xong) return; xong = true; if (w != null) navigator.geolocation.clearWatch(w); clearTimeout(h1); clearTimeout(h2);
      ok(kq || tot || { loi: 'Không bắt được GPS, ra chỗ thoáng rồi thử lại' }); };
    h1 = setTimeout(() => { qua7 = true; if (tot && tot.sai_so <= 100) het(); }, 7000);
    h2 = setTimeout(() => het(), 20000);
    w = navigator.geolocation.watchPosition((p) => {
      const d = { lat: p.coords.latitude, lng: p.coords.longitude, sai_so: p.coords.accuracy };
      if (!tot || d.sai_so < tot.sai_so) tot = d;
      if (tien) tien(Math.round(tot.sai_so));
      if (tot.sai_so <= 30 || (qua7 && tot.sai_so <= 100)) het();
    }, (e) => { if (e.code === 1) het({ loi: 'Chưa cho phép vị trí — bật quyền Vị trí cho trình duyệt rồi thử lại' }); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
    if (xong) navigator.geolocation.clearWatch(w);
  });
}
function nhoAnh(file, rong = 320, toiDa = 46000) {
  return new Promise((ok) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const w = Math.min(rong, img.width), h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#fff'; g.font = '13px sans-serif';
      g.fillText(((S.toi && S.toi.ten_goi) || '') + ' · ' + new Date().toLocaleString('vi-VN'), 6, h - 7); URL.revokeObjectURL(url);
      let q = 0.6, d = c.toDataURL('image/jpeg', q); while (d.length > toiDa && q > 0.2) { q -= 0.1; d = c.toDataURL('image/jpeg', q); } ok(d); };
    img.onerror = () => ok(''); img.src = url;
  });
}
const kc = (a1, o1, a2, o2) => { const r = Math.PI / 180, x = Math.sin((a2 - a1) * r / 2) ** 2 + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin((o2 - o1) * r / 2) ** 2; return Math.round(12742000 * Math.asin(Math.sqrt(x))); };
async function manChamCong(body) {
  body.innerHTML = '<h2 class="t">Chấm công & bảng công</h2><div id="cch"></div><div id="ccb"><div class="panel"><div class="tai">Đang tải…</div></div></div>';
  // Hiện ngay bản lần trước trên máy (V-261221-08), hỏi máy chủ ở nền rồi vẽ lại — trừ khi NV đã bấm Vào ca / Kết ca
  const kCC = 'one_dem|' + ((S.toi && S.toi.id) || '') + '|cc_hom_nay'; let cuCC = null; _ccDang = false;
  try { cuCC = JSON.parse(localStorage.getItem(kCC) || 'null'); } catch (e) {}
  if (cuCC && cuCC.hom_nay === homNay()) veCCHomNay(body, cuCC);
  const [h] = await Promise.all([api('cc_hom_nay'), veBangCong()]);
  if (h.ok) try { localStorage.setItem(kCC, JSON.stringify(h)); } catch (e) {}
  if (_ccDang || (!h.ok && cuCC)) return;
  veCCHomNay(body, h);
}
let _ccDang = false;
function veCCHomNay(body, h) {
  if ($('#body') !== body || !$('#cch')) return;
  if (!h.ok) { $('#cch').innerHTML = `<div class="panel bad">${esc(h.loi)}</div>`; return; }
  if (!h.phai_cham) { $('#cch').innerHTML = '<p class="mut">Cấp quản lý không cần chấm công. Bên dưới là bảng công của nhân viên.</p>'; return; }
  const luot = h.luot || [];
  $('#cch').innerHTML = `<div class="panel"><h3>Hôm nay ${esc(ddmmJ(h.hom_nay))}</h3>
    <div>${luot.length ? luot.map((x) => `<span class="st ${x.ok ? 's1' : 's3'}" style="margin:2px">${x.kieu === 'vao' ? 'Vào' : 'Ra'} ${esc(x.gio)}${x.noi ? ' · ' + esc(x.noi) : ''}${x.ok ? '' : ' · từ chối'}</span>`).join('') : '<span class="mut">Chưa chấm lần nào.</span>'}</div>
    <div style="display:flex;gap:10px;margin-top:12px"><button class="btn p" id="ccv" style="flex:1;padding:14px">Vào ca</button><button class="btn" id="ccr" style="flex:1;padding:14px">Kết ca</button></div>
    <input type="file" accept="image/*" capture="user" id="ccf" hidden><p class="mut" id="ccm" style="margin-top:8px">Chỉ chấm được trong ${h.ban_kinh} m quanh ${h.diem.map((d) => esc(d[0])).join(' / ')}. Bấm nút → cho phép vị trí → chụp ảnh mặt.</p></div>`;
  let kieu = '', gps = null, msk = '', dangGui = false;
  const bat = async (k) => {
    if (dangGui) return;
    _ccDang = true; kieu = k; msk = 'E' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); $('#ccm').textContent = 'Đang lấy vị trí…';
    const hoiAnh = k === 'ra' && (S.toi.phong_ban || []).some((x) => x === 'giao-van' || x === 'kinh-doanh') ? api('hd_thieu_anh') : null;
    gps = await layGPS((ss) => { const o = $('#ccm'); if (o) o.textContent = `Đang lấy vị trí… sai số ±${soVN(ss)} m`; });
    if (gps.loi) {
      $('#ccm').innerHTML = `<span class="bad">${esc(gps.loi)}</span><br><button class="btn nho" id="ccgps">GPS vẫn lỗi? Chấm kèm lý do</button>`;
      $('#ccgps').onclick = () => ccKemLyDo(k, body); return;
    }
    const g = h.diem.map((d) => [d[0], kc(gps.lat, gps.lng, d[1], d[2])]).sort((a, b) => a[1] - b[1])[0];
    const ss = Math.round(gps.sai_so || 0);
    if (g[1] > h.ban_kinh) { $('#ccm').innerHTML = `<span class="bad">${ss > 200 ? `GPS đang sai số ±${soVN(ss)} m nên chưa xác định đúng chỗ đứng. Bật Vị trí → "Vị trí chính xác", ra gần cửa sổ / chỗ thoáng rồi bấm lại.` : `Anh/chị đang cách ${esc(g[0])} ${soVN(g[1])} m (GPS ±${soVN(ss)} m) — phải vào trong ${h.ban_kinh} m mới chấm được.`}</span>`; return; }
    const t = hoiAnh && await hoiAnh;
    if (t && t.ok && t.ds.length && !confirm(`Còn ${t.ds.length} phiếu thiếu ảnh. Bấm "Hủy" để chụp bổ sung trước, "OK" để vẫn kết ca.`)) {
      $('#ccm').textContent = 'Chụp bổ sung ảnh rồi bấm Kết ca lại.';
      hop(`<h3>📷 Phiếu thiếu ảnh</h3>${htmlThieuAnh(t.ds)}<div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`); ganThieuAnh($('#hop'), dongHop); return;
    }
    $('#ccm').innerHTML = `Đang ở ${esc(g[0])} (cách ${g[1]} m). Còn 1 bước:<br><button class="btn p" id="ccchup" style="width:100%;padding:16px;margin:8px 0">📷 Chụp ảnh mặt để ${k === 'vao' ? 'vào ca' : 'kết ca'}</button><br><button class="btn nho" id="cckhonganh">Camera lỗi? Chấm không ảnh</button>`;
    // iPhone chặn mở camera tự động sau khi chờ GPS (hết "lượt bấm") → phải có nút để người dùng bấm thẳng
    $('#ccchup').onclick = () => { $('#ccf').value = ''; $('#ccf').click(); };
    $('#cckhonganh').onclick = () => { const ly = (prompt('Camera lỗi thế nào?') || '').trim(); if (ly.length < 5) return bao('Ghi rõ lý do (ít nhất 5 chữ).'); guiCham('', ly); };
    $('#ccf').value = ''; $('#ccf').click();
  };
  $('#ccv').onclick = () => bat('vao'); $('#ccr').onclick = () => bat('ra');
  $('#ccf').onchange = async () => {
    const f = $('#ccf').files[0]; if (!f || dangGui) return; // chưa chụp: giữ nguyên nút để bấm lại
    $('#ccm').textContent = 'Đang gửi…'; guiCham(await nhoAnh(f), '');
  };
  async function guiCham(anh, lyDoAnh) {
    if (dangGui) return; dangGui = true; $('#ccm').textContent = 'Đang gửi…';
    const r = await api('cc_cham', { ly_do_anh: lyDoAnh, kieu, ma_may: maMay(), lat: gps.lat, lng: gps.lng, sai_so: gps.sai_so, anh, gio_may: new Date().toISOString(), ma_su_kien: msk });
    dangGui = false;
    if (!r.ok) { $('#ccm').innerHTML = `<span class="bad">${esc(r.loi || 'Lỗi')}</span>`; return; }
    bao(`Đã chấm ${kieu === 'vao' ? 'vào ca' : 'kết ca'} lúc ${String(r.dong.luc).slice(11, 16)}${r.canh_bao ? ' · ' + r.canh_bao : ''}`); manChamCong(body);
    if (r.ok && r.dong.ma) api('cc_gui_cu', { ma: r.dong.ma }).then((k) => { if (!k.ok) bao('Chấm công chưa sang app cũ, máy sẽ tự gửi lại.'); });
  };
}
/* GPS lỗi (anh 22/12, như app cũ): ghi lượt chấm (máy chủ vẫn để "từ chối") + gửi lý do cho quản lý duyệt. */
function ccKemLyDo(kieu, body) {
  const ten = kieu === 'vao' ? 'Vào ca' : 'Kết ca';
  hop(`<h3>${ten} khi GPS lỗi</h3><p class="mut">Lượt này chờ quản lý duyệt mới được tính công.</p>
    <label>GPS lỗi thế nào, đang ở đâu? *</label><textarea class="o" id="klnd" rows="3" maxlength="400"></textarea>
    <label>Ảnh mặt (nếu camera dùng được)</label><input type="file" accept="image/*" capture="user" class="o" id="klf">
    <p class="mut" id="klloi" style="color:#c0392b"></p><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="klok">Gửi</button></div>`);
  $('#klok').onclick = async () => {
    const nd = $('#klnd').value.trim(), f = $('#klf').files[0], bt = $('#klok');
    if (nd.length < 5) return ($('#klloi').textContent = 'Ghi rõ lý do (ít nhất 5 chữ).');
    bt.disabled = true; $('#klloi').textContent = 'Đang gửi…';
    const luc = new Date(), gio = String(luc.getHours()).padStart(2, '0') + ':' + String(luc.getMinutes()).padStart(2, '0');
    const c = await api('cc_cham', { kieu, ma_may: maMay(), anh: f ? await nhoAnh(f) : '', gio_may: luc.toISOString(), ma_su_kien: 'E' + luc.getTime().toString(36) });
    if (!c.dong) { bt.disabled = false; return ($('#klloi').textContent = c.loi || 'Chưa ghi được lượt chấm.'); }
    const k = await api('cc_ly_do', { ngay: homNay(), loai: 'Máy / camera / GPS lỗi', ghi_chu: `${ten} ${gio}: ${nd}` });
    dongHop(); bao(k.ok ? 'Đã gửi quản lý duyệt.' : k.loi); manChamCong(body);
  };
}
async function veBangCong() {
  const q = { thang: CC_S.thang || homNay().slice(0, 7), nv_id: CC_S.nv };
  await apiDem('bang_cong', q, (r) => { const o = $('#ccb'); if (!o) return; // hiện ngay bản lần trước (V-261221-08)
  if (!r.ok) { o.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const quanLy = S.toi && (S.toi.vai === 'chu' || S.toi.vai === 'ql');
  let html = `<div class="loc"><h3 style="margin:0">Bảng công tháng</h3><span class="sp"></span><input type="month" class="o" id="ccth" value="${esc(r.thang)}" style="width:auto"></div>`;
  if (r.xem_het) {
    html += `<div class="panel"><div class="cuon"><table><thead><tr><th>Khối</th><th>Người</th><th class="so">Công</th><th class="so">Vắng</th><th class="so">Muộn</th><th class="so">Thiếu kết ca</th><th class="so">Làm CN</th><th class="so">Bị từ chối</th><th class="so">Lý do chờ</th></tr></thead><tbody>
      ${r.tong_hop.map((x) => { const t = x.tong; return `<tr class="bam" data-nv="${esc(x.nv_id)}" style="${r.nguoi && r.nguoi.nv_id === x.nv_id ? 'background:#eaf5ee' : ''}"><td class="mut">${esc(x.khoi)}</td><td><b>${esc(x.ten)}</b> <span class="mut">${esc(x.chuc_vu)}</span></td><td class="so"><b>${t.cong}</b></td><td class="so ${t.vang ? 'bad' : ''}">${t.vang}</td><td class="so ${t.muon ? 'warn' : ''}">${t.muon}</td><td class="so ${t.thieu_ra ? 'warn' : ''}">${t.thieu_ra}</td><td class="so">${t.ngay_nghi}</td><td class="so">${t.tu_choi}</td><td class="so">${t.cho_duyet}</td></tr>`; }).join('')}</tbody></table></div><p class="mut">Bấm một người để xem từng ngày. Quản lý (Toàn, Tâm, Hiển, Cường) không chấm công nên không có trong bảng.</p></div>`;
    if (quanLy && (r.cho_duyet || []).length) html += `<div class="panel"><h3>Lý do chờ duyệt</h3><table><tbody>${r.cho_duyet.map((x) => `<tr><td><b>${esc(x.nv)}</b></td><td>${esc(ddmmJ(x.ngay))}</td><td>${esc(x.loai)}</td><td class="mut">${esc(x.ghi_chu)}</td><td><button class="btn nho p" data-duyet="${esc(x.ma)}" data-tt="Duyệt">Duyệt</button> <button class="btn nho" data-duyet="${esc(x.ma)}" data-tt="Từ chối">Từ chối</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  const n = r.nguoi;
  if (n) {
    const t = n.tong, cuaToi = S.toi && n.nv_id === S.toi.id, moc7 = truNgay(7);
    html += `<div class="panel"><h3>${esc(n.ten_day)} · ${esc(n.chuc_vu)} — ${t.cong} công</h3>
      <div class="kpis"><div class="k"><small>Công</small><b>${t.cong}</b></div><div class="k"><small>Vắng</small><b class="${t.vang ? 'bad' : 'ok'}">${t.vang}</b></div><div class="k"><small>Đi muộn</small><b class="${t.muon ? 'warn' : 'ok'}">${t.muon}</b></div><div class="k"><small>Thiếu kết ca</small><b class="${t.thieu_ra ? 'warn' : 'ok'}">${t.thieu_ra}</b></div><div class="k"><small>Làm Chủ nhật</small><b>${t.ngay_nghi}</b></div></div>
      <div class="cuon"><table><thead><tr><th>Ngày</th><th>Vào</th><th>Ra</th><th>Nơi</th><th class="so">Công</th><th>Ghi chú</th><th>Lý do</th></tr></thead><tbody>
      ${n.ngays.filter((c) => !c.tuong_lai).reverse().map((c) => { const lop = c.vang ? 'vg' : (c.muon || c.thieu_ra || c.thieu_vao) ? 'cb' : c.cong ? 'ok' : c.thu === 0 ? 'tl' : '';
        const coTheGui = cuaToi && !c.ly_do && c.ngay >= moc7 && (c.vang || c.thieu_ra || c.thieu_vao || c.tu_choi);
        return `<tr class="vho ${lop}"><td>${esc(thuJ(c.ngay))} ${esc(ddmmJ(c.ngay))}</td><td>${esc(c.vao)}</td><td>${esc(c.ra)}</td><td class="mut">${esc(c.noi)}</td><td class="so"><b>${c.cong || ''}</b></td><td>${c.vang ? '<b class="bad">vắng</b> ' : ''}${c.ghi.map((g) => `<span class="vht">${esc(g)}</span>`).join('')}</td>
          <td>${c.ly_do ? `<span class="mut">${esc(c.ly_do.loai)}: ${esc(c.ly_do.ghi_chu || '')} — <b>${esc(c.ly_do.tt)}</b></span>` : coTheGui ? `<button class="btn nho" data-ld="${esc(c.ngay)}">Gửi lý do</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="mut">1 công = ngày có vào ca hoặc kết ca hợp lệ (thiếu kết ca vẫn tính, nhưng cần nhắc). Vắng = thứ 2–7 đã qua không có công. Muộn = vào sau 8:15 (mọi nơi), chỉ để nhắc, không trừ công. Lý do được duyệt → ngày đó tính 1 công. Gộp chấm trên app cũ và trên One.</p></div>`;
  } else if (!r.xem_het) html += '<div class="panel"><p class="mut">Không có bảng công.</p></div>';
  o.innerHTML = html;
  $('#ccth').onchange = () => { CC_S.thang = $('#ccth').value; veBangCong(); };
  o.querySelectorAll('[data-nv]').forEach((tr) => (tr.onclick = () => { CC_S.nv = tr.dataset.nv; veBangCong(); }));
  o.querySelectorAll('[data-duyet]').forEach((b) => (b.onclick = async () => { b.disabled = true; const k = await api('cc_duyet', { ma: b.dataset.duyet, trang_thai: b.dataset.tt }); if (!k.ok) bao(k.loi); veBangCong(); }));
  o.querySelectorAll('[data-ld]').forEach((b) => (b.onclick = () => {
    const ngay = b.dataset.ld, td = b.parentNode;
    td.innerHTML = `<select class="o" id="ldl">${r.loai_ly_do.map((l) => `<option>${esc(l)}</option>`).join('')}</select><input class="o" id="ldg" placeholder="Ghi rõ lý do"><button class="btn nho p" id="ldok">Gửi</button>`;
    $('#ldok').onclick = async () => { const k = await api('cc_ly_do', { ngay, loai: $('#ldl').value, ghi_chu: $('#ldg').value }); if (!k.ok) { bao(k.loi); return; } bao('Đã gửi lý do, chờ quản lý duyệt.'); veBangCong(); };
  }));
  });
}

/* ---------- LÊN ĐƠN NHANH ---------- */
async function manLenDon(body, chSan) {
  await dsChon();
  body.innerHTML = `<h2 class="t">Lên đơn nhanh</h2><div class="panel"><label for="ldch">Cửa hàng</label><input class="o" id="ldch" data-gych="1" autocomplete="off" placeholder="Gõ vài chữ tên cửa hàng, không cần dấu…" value="${esc(chSan || '')}">
    <p class="mut">Chọn cửa hàng → xem lần giao gần nhất → bấm "Lên đơn như lần này" (sửa SL nếu cần) → Lưu. Đơn vào Sheet Lên đơn máy; đơn hẹn ngày sau tự vào phiếu 5h30 sáng hôm đó.</p><button class="btn nho" id="ldmoi">Không thấy cửa hàng? Thêm cửa hàng mới</button></div><div id="ldgy"></div>`;
  const xem = async () => {
    const ch = $('#ldch').value.trim(); if (!ch) return;
    $('#ldgy').innerHTML = '<div class="panel"><div class="tai">Đang tải…</div></div>';
    const r = await api('ld_goi_y', { cua_hang: ch }); const o = $('#ldgy'); if (!o) return;
    if (!r.ok) { o.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    const i = r.info || {};
    o.innerHTML = `<div class="panel"><h3>${esc(r.cua_hang)}</h3><p class="mut">${esc([i.quan, i.dia_chi].filter(Boolean).join(' · '))}${i.tinh_trang ? ` · <b>${esc(i.tinh_trang)}</b>` : ''}<br>Sale QL: ${esc(i.nv_quan_ly || '—')} · Giao: ${esc(i.nv_giao || '—')} · ${esc(i.thanh_toan || '')} ${i.sl_giao ? '· ' + esc(i.sl_giao) : ''}</p>
      <button class="btn p" data-ld="-1" style="margin:6px 0">+ Lên đơn mới (trống)</button>
      ${r.lan_giao.length ? r.lan_giao.map((l, k) => `<div class="panel" style="margin:8px 0;padding:10px"><b>Giao ${esc(ddmmJ(l.ngay))}</b> <span class="mut">${l.sp.map((x) => `${esc(x.sp)} × ${soVN(x.sl)}`).join(' · ')}</span><br><button class="btn nho p" data-ld="${k}" style="margin-top:6px">Lên đơn như lần này</button></div>`).join('') : '<p class="mut">62 ngày gần đây chưa có lần giao nào.</p>'}
      ${r.don_one.length ? `<h3>Đơn đã lên trên One</h3><table><tbody>${r.don_one.slice().reverse().map((d) => `<tr><td>${esc(d.ma)}</td><td>${esc(d.ngay_giao ? ddmmJ(d.ngay_giao) : '')}</td><td>${esc(d.sp)} × ${esc(d.sl)}</td><td class="mut">${esc(d.tt)}</td></tr>`).join('')}</tbody></table>` : ''}</div>`;
    o.insertAdjacentHTML('beforeend', '<div id="ldnote"></div>'); veGhiChuCH($('#ldnote'), r.cua_hang);
    o.querySelectorAll('[data-ld]').forEach((b) => (b.onclick = () => {
      const l = r.lan_giao[+b.dataset.ld];
      moFormGhi('don_dat_one', { cua_hang: r.cua_hang, ngay_giao: homNay(), chi_tiet: l ? l.sp.map((x) => ({ san_pham: x.sp, so_luong: x.sl })) : null }, '', () => xem());
    }));
  };
  ganGoiYCH(body);
  $('#ldmoi').onclick = () => { CM.tab = 'dm'; CM.f = { ten: $('#ldch').value.trim() }; diMan('ch_moi'); };
  $('#ldch').onchange = xem; $('#ldch').onkeydown = (e) => { if (e.key === 'Enter') xem(); };
  if (chSan) xem();
}

async function manHoSo(body) {
  body.innerHTML = '<h2 class="t">Tủ hồ sơ</h2><div class="panel" id="hsds"><div class="tai">Đang tải…</div></div>';
  const r = await api('ho_so_cu'), o = $('#hsds'); if (!o) return;
  if (!r.ok) { o.innerHTML = `<span class="bad">${esc(r.loi)}</span>`; return; }
  const nhom = [...new Set(r.ds.map((x) => x.nhom))];
  o.innerHTML = nhom.map((n) => `<h3>${esc(n)}</h3>${r.ds.filter((x) => x.nhom === n).map((x) => `<div style="margin:8px 0">${/^https:\/\//.test(x.link) ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.ten)}</a>` : esc(x.ten)}${x.ghi_chu ? `<div class="mut">${esc(x.ghi_chu)}</div>` : ''}</div>`).join('')}`).join('') || '<p class="mut">Chưa có hồ sơ.</p>';
}
/* Ghi chú cửa hàng (tab CH_NhatKy của app cũ). */
async function veGhiChuCH(o, ch, msk) {
  if (!o) return;
  o.innerHTML = '<div class="panel"><h3>Ghi chú cửa hàng</h3><div class="tai">Đang tải…</div></div>';
  const r = await api('ch_note_doc', { cua_hang: ch });
  if (!o.isConnected) return;
  const ma = msk || taoMsk();
  o.innerHTML = `<div class="panel"><h3>Ghi chú cửa hàng</h3>${r.ok ? r.ds.map((x) => `<div style="margin:6px 0"><span class="mut">${esc([x.ngay, x.nguoi].filter(Boolean).join(' · '))}</span><div>${esc(x.noiDung)}</div></div>`).join('') || '<p class="mut">Chưa có ghi chú.</p>' : `<p class="bad">${esc(r.loi)}</p>`}
    <textarea class="o" rows="2" placeholder="Thêm ghi chú…"></textarea><label class="hdvat"><input type="checkbox"> Là vấn đề cần xử lý</label><button class="btn nho p">Lưu ghi chú</button></div>`;
  o.querySelector('button').onclick = async (e) => {
    const nd = o.querySelector('textarea').value.trim(); if (!nd) return;
    e.target.disabled = true;
    const k = await api('ch_note_ghi', { cua_hang: ch, noi_dung: nd, msk: ma, van_de: o.querySelector('input[type=checkbox]').checked });
    if (!k.ok) { bao(k.loi); e.target.disabled = false; return; }
    bao('Đã lưu ghi chú'); veGhiChuCH(o, ch);
  };
}
/* Ghé thăm như app sale cũ: đứng tại cửa hàng, chụp ảnh kệ, gõ tồn + số đặt, chọn kết quả. */
const GT_KQ = ['Bình thường', 'Hết hàng', 'Vị trí kệ xấu', 'Hàng cận date', 'CH nhập đối thủ', 'CH ngừng hợp tác', 'Khác'];
async function manGheTham(body, chSan) {
  await dsChon();
  const sps = (DS_CHON && DS_CHON.san_pham) || []; let msk = taoMsk();
  const dong = (sp) => `<div class="loc" data-sp="${esc(sp)}"><span style="flex:1">${esc(sp)}</span><input class="o" data-c="ton" inputmode="numeric" placeholder="Tồn" style="width:70px"><input class="o" data-c="dat" inputmode="numeric" placeholder="Đặt" style="width:70px"></div>`;
  body.innerHTML = `<h2 class="t">Ghé thăm cửa hàng</h2><div class="panel">
    <label>🏪 Cửa hàng *</label><input class="o" id="gtch" data-gych="1" autocomplete="off" placeholder="Gõ vài chữ tên cửa hàng…" value="${esc(chSan || '')}">
    <label>Tồn trên kệ / đặt thêm</label><div id="gtsp"></div><select class="o" id="gtthem"><option value="">+ Thêm sản phẩm…</option>${sps.map((x) => `<option>${esc(x)}</option>`).join('')}</select>
    <label>Kết quả *</label><div class="loc" id="gtkq">${GT_KQ.map((k) => `<button type="button" class="btn nho">${k}</button>`).join('')}</div>
    <label>Ảnh kệ *</label><input type="file" id="gtanh" accept="image/*" capture="environment">
    <label>Ghi chú</label><textarea class="o" id="gtgc" rows="2"></textarea>
    <div class="loi" id="gtl"></div><button class="btn p" id="gtok">Gửi ghé thăm</button></div><div id="gtnote"></div>`;
  const them = (sp) => { if (sp && ![...body.querySelectorAll('[data-sp]')].some((x) => x.dataset.sp === sp)) $('#gtsp').insertAdjacentHTML('beforeend', dong(sp)); };
  const chonCH = async () => {
    const ch = $('#gtch').value.trim(); if (!ch) return;
    const r = await api('ld_goi_y', { cua_hang: ch }); if (!$('#gtsp') || !r.ok) return;
    ((r.lan_giao[0] || {}).sp || []).forEach((x) => them(x.sp));
    veGhiChuCH($('#gtnote'), r.cua_hang);
  };
  ganGoiYCH(body); $('#gtch').onchange = chonCH; if (chSan) chonCH();
  $('#gtthem').onchange = (e) => { them(e.target.value); e.target.value = ''; };
  body.querySelectorAll('#gtkq button').forEach((b) => (b.onclick = () => b.classList.toggle('p')));
  $('#gtok').onclick = async () => {
    const loi = (t) => ($('#gtl').textContent = t), nut = $('#gtok');
    const ch = $('#gtch').value.trim(), kq = [...body.querySelectorAll('#gtkq button.p')].map((b) => b.textContent), f = $('#gtanh').files[0];
    if (!ch) return loi('Chọn cửa hàng.'); if (!kq.length) return loi('Chọn kết quả ghé thăm.'); if (!f) return loi('Chụp ảnh kệ trước.');
    const items = [...body.querySelectorAll('[data-sp]')].map((o) => { const t = o.querySelector('[data-c=ton]').value.trim(), d = Number(o.querySelector('[data-c=dat]').value) || 0; return { sp: o.dataset.sp, ton: t === '' ? '' : Number(t), dat: d }; }).filter((x) => x.ton !== '' || x.dat > 0);
    const tong = items.reduce((a, x) => a + x.dat, 0);
    if (tong && !confirm(`Lên đơn ${tong} hàng cho ${ch}?`)) return;
    nut.disabled = true; loi('Đang lấy GPS…');
    const g = await layGPS((ss) => loi(`GPS ±${soVN(ss)} m…`));
    if (g.loi) { nut.disabled = false; return loi(g.loi); }
    loi('Đang gửi…');
    const r = await api('gt_gui', { msk, cua_hang: ch, lat: g.lat, lng: g.lng, sai_so: g.sai_so, anh: await nhoAnh(f, 960, 400000), items, ket_qua: kq, ghi_chu: $('#gtgc').value.trim() });
    if ($('#body') !== body || !nut.isConnected) return bao(r.ok ? 'Đã gửi ghé thăm ' + ch : r.loi);
    if (!r.ok) { if (r.tu_choi) msk = taoMsk(); nut.disabled = false; nut.textContent = 'Gửi lại'; return loi(r.loi); }
    bao('Đã gửi ghé thăm ✅' + (r.len_don ? ' · đơn: ' + r.len_don : '')); manGheTham(body);
  };
}
/* Cửa hàng mới (tiềm năng) → tab CH_TiemNang của app cũ. */
const CM_LOAI = ['Tạp hóa', 'Siêu thị mini', 'Thực phẩm / đồ khô', 'Quán ăn / nhà hàng', 'Khác'];
const CM_KQ = ['Đồng ý lấy thử', 'Hẹn quay lại', 'Đang cân nhắc', 'Từ chối'];
/* Cửa hàng mới (V-261225-29, V-261226-26): nhập + ghim điểm → chống trùng → trưởng phòng sale duyệt → vào danh mục, báo kế toán tạo mã MISA + quản lý vận hành. */
const CM = { tab: '', f: null, r: null }, CM_MAU = { 'Đã vào danh mục': 'g', 'Chưa ghi xong': 'r', 'Trả lại': 'r', 'Chờ duyệt': 'y' }, CM_THU = { 'TT luôn': ['Thu luôn', 'Người giao thu tiền ngay khi giao.'], 'Công nợ': ['Công nợ', 'Thu sau, ghi vào công nợ.'], 'Gối đơn': ['Gối đơn', 'Giao đơn sau thì thu tiền đơn trước.'] };
/* Phiếu đang chờ người này làm gì đó */
const cmCan = (r, x) => (r.duyet ? x.tt === 'Chờ duyệt' || x.tt === 'Chưa ghi xong' : x.cua_toi && x.tt === 'Trả lại');
/* Nhóm sản phẩm trên bảng giá; tên mã lấy từ danh mục, mã lạ vào nhóm cuối */
const CM_NHOM = [['', /^nem (?!tom)/], ['Mắm, nước mắm', /^(nuoc )?mam /], ['Bánh bao, há cảo, xíu mại', /^(banh bao|set banh bao|set ngoc|ha cao|xiu mai|nem tom)/], ['Nước ion kiềm', /ion kiem|binh 19l|5l kiem/], ['Bánh trung thu', /^(banh (nuong|deo|lava)|set hop)/], ['Mã khác', /./]];
async function manChMoi(body) {
  body.innerHTML = '<h2 class="t">Cửa hàng mới</h2><div class="panel"><div class="tai">Đang tải…</div></div>';
  const r = await api('chdm_xem'); if (!body.isConnected || !body.querySelector('.tai')) return;
  if (!r.ok) { body.innerHTML = `<h2 class="t">Cửa hàng mới</h2><div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="cmlai">Thử lại</button></div><h3>Ghim nơi chào</h3><div id="cmx"></div>`; $('#cmlai').onclick = () => manChMoi(body); veChGhim($('#cmx'), body); return; }
  CM.r = r; if (DS_CHON && r.ds.some((x) => x.tt === 'Đã vào danh mục' && !(DS_CHON.cua_hang || []).includes(x.ten))) DS_CHON = null; // cửa hàng vừa thêm phải hiện ở Lên đơn
  if (!CM.tab) CM.tab = r.ds.some((x) => cmCan(r, x)) ? 'ds' : 'dm';
  veChMoi(body);
}
function veChMoi(body) {
  const r = CM.r, can = r.ds.filter((x) => cmCan(r, x)).length;
  body.innerHTML = `<h2 class="t">Cửa hàng mới</h2><div class="seg">${[['dm', '+ Thêm mới'], ['ds', can ? `${r.duyet ? 'Chờ duyệt' : 'Trả lại'} (${can})` : 'Đã gửi'], ['ghim', 'Ghim nơi chào']].map(([k, t]) => `<button data-cm="${k}" class="${CM.tab === k ? 'on' : ''}">${t}</button>`).join('')}</div><div id="cmx"></div>`;
  body.querySelectorAll('[data-cm]').forEach((b) => (b.onclick = () => { CM.tab = b.dataset.cm; CM.f = null; veChMoi(body); }));
  ({ dm: veChDM, ds: veChDS, ghim: veChGhim })[CM.tab]($('#cmx'), body);
}
const cmSo = (v) => String(v == null ? '' : v).replace(/\D/g, '');
const cmGon = (s) => boDauJ(s).replace(/(winmart|wm) ?\+/g, 'wm').replace(/[^a-z0-9]/g, '');
/* Tọa độ dán tay: "21.01, 105.81" hoặc link Google Maps đầy đủ */
function cmToaDo(s) { const m = String(s).match(/!3d(\d{1,2}\.\d+)!4d(\d{2,3}\.\d+)/) || String(s).match(/(\d{1,2}\.\d{3,})\s*(?:,|%2C)\s*(\d{2,3}\.\d{3,})/i); return m && +m[1] >= 8 && +m[1] <= 24 && +m[2] >= 102 && +m[2] <= 110 ? `${(+m[1]).toFixed(6)},${(+m[2]).toFixed(6)}` : ''; }
function veChDM(o, body) {
  const r = CM.r, c = r.chon, f = CM.f || {}, msk = taoMsk(), g0 = f.gia, sel = (id, ds, v, dau) => `<select class="o" id="${id}">${dau ? `<option value="">${dau}</option>` : ''}${ds.map(([a, t]) => `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const giaCo = (x) => (g0 ? g0[x.sp] : x.gia), gia = (x) => { const v = giaCo(x); return `<div class="cmg"><label>${esc(x.sp)}</label><input class="o" data-sp="${esc(x.sp)}" inputmode="numeric" aria-label="Giá ${esc(x.sp)}" value="${v ? soVN(v) : ''}" placeholder="${x.goi_y ? 'Hay dùng ' + soVN(x.goi_y) : 'Không bán'}"></div>`; };
  const nhom = CM_NHOM.map(() => []); c.sp.forEach((x) => nhom[CM_NHOM.findIndex((n) => n[1].test(boDauJ(x.sp).trim()))].push(x));
  const kSdt = !f.sdt && !!f.ly_sdt;
  o.innerHTML = `<div class="panel">${f.ma ? `<p><b>${f.cua_toi ? 'Sửa phiếu' : `Phiếu của ${esc(f.nguoi)}`}</b></p>${f.ly_do ? `<p class="bad">Trả lại: ${esc(f.ly_do)}</p>` : ''}${f.khac ? `<div class="warn">${esc(f.khac)}</div>` : ''}` : `<p class="mut">${r.duyet ? 'Lưu xong là lên đơn được ngay.' : `${esc(r.ai_duyet)} duyệt xong là lên đơn được.`}</p>
    ${r.tiem_nang.length ? `<label for="cdtn">Lấy từ cửa hàng đã ghim</label>${sel('cdtn', r.tiem_nang.map((x, i) => [String(i), [x.ten, x.nguoi, x.kq].filter(Boolean).join(' · ')]), '', '— không chọn —')}` : ''}`}
    <label for="cdten">Tên cửa hàng *</label><input class="o" id="cdten" value="${esc(f.ten || '')}" maxlength="80" autocomplete="off"><div id="cdtrg"></div>
    <label for="cdchu">Tên chủ cửa hàng</label><input class="o" id="cdchu" value="${esc(f.chu || '')}" maxlength="80" autocomplete="off">
    <label for="cdsdt">SĐT *</label><input class="o" id="cdsdt" inputmode="tel" value="${esc(f.sdt || '')}" autocomplete="off"><label class="hdvat"><input type="checkbox" id="cdks" ${kSdt ? 'checked' : ''}> Không có SĐT</label><input class="o" id="cdly" maxlength="200" aria-label="Lý do không có SĐT" placeholder="Lý do không có SĐT *" value="${esc(f.ly_sdt || '')}" ${kSdt ? '' : 'hidden'}>
    <label for="cddc">Địa chỉ *</label><input class="o" id="cddc" value="${esc(f.dia_chi || '')}" placeholder="Số nhà, tên đường" autocomplete="off">
    <label for="cdq">Quận *</label>${sel('cdq', c.quan.map((x) => [x.ten, x.ten]), f.quan, '— chọn —')}
    <label for="cdkv">Sale và người giao *</label>${sel('cdkv', c.kv.map((x) => [x.ma, `Sale ${x.sale} · giao ${x.giao} · ${x.ten}`]), f.kv, '— chọn quận trước —')}
    <label>Ghim điểm *</label><div class="cmgh"><button class="btn" type="button" id="cdgps">Lấy vị trí tại cửa hàng</button><span class="mut" id="cdgt"></span></div><button class="ttten" type="button" id="cdtay">Không đứng ở cửa hàng</button><input class="o" id="cdtd" hidden aria-label="Tọa độ" placeholder="Dán tọa độ, ví dụ 21.0285, 105.8542" autocomplete="off">
    <label id="cdttl">Thanh toán *</label><div class="cmtt" role="group" aria-labelledby="cdttl">${c.thu.map((x) => `<button class="btn" type="button" data-tt="${esc(x)}" aria-pressed="${x === f.thanh_toan}">${esc((CM_THU[x] || [x])[0])}</button>`).join('')}</div><p class="mut" id="cdttg" aria-live="polite">${esc((CM_THU[f.thanh_toan] || ['', ''])[1])}</p>
    <h3>Giá các mã bán (đ)</h3><p class="mut">Đã điền giá hay dùng. Mã không bán thì xóa trống ô giá.</p>${nhom[0].map(gia).join('')}
    ${nhom.map((ds, i) => { if (!i || !ds.length) return ''; const n = ds.filter(giaCo).length; return `<details><summary>${CM_NHOM[i][0]} (${ds.length} mã${n ? `, ${n} đã có giá` : ''})</summary>${ds.map(gia).join('')}</details>`; }).join('')}
    <label for="cdvat">Xuất VAT *</label>${sel('cdvat', c.vat.map((x) => [x, x]), f.vat || 'Không VAT')}
    <div id="cdvb"><label for="cdcty">Tên công ty *</label><input class="o" id="cdcty" maxlength="200" value="${esc(f.cty || '')}"><label for="cdmst">Mã số thuế *</label><input class="o" id="cdmst" maxlength="16" value="${esc(f.mst || '')}" autocomplete="off"><label for="cdem">Email nhận hóa đơn</label><input class="o" id="cdem" type="email" maxlength="120" value="${esc(f.email || '')}"></div>
    <label for="cdch">Chuỗi</label><input class="o" id="cdch" list="cdchl" value="${esc(f.chuoi || 'ST lẻ')}"><datalist id="cdchl">${c.chuoi.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <label for="cdgc">Ghi chú</label><textarea class="o" id="cdgc" rows="2" maxlength="300">${esc(f.ghi_chu || '')}</textarea>
    <div class="loi" id="cdl" role="alert"></div><button class="btn p" id="cdok">${r.duyet ? (f.ma ? 'Lưu và duyệt' : 'Lưu cửa hàng') : f.ma ? 'Gửi lại' : 'Gửi duyệt'}</button></div>`;
  let td = '', tt = f.thanh_toan || ''; o.querySelectorAll('[data-tt]').forEach((b) => (b.onclick = () => { tt = b.dataset.tt; o.querySelectorAll('[data-tt]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#cdttg').textContent = (CM_THU[tt] || ['', ''])[1]; }));
  const dat = (s, them) => { td = s; $('#cdgt').innerHTML = s ? `✅ Đã ghim${them || ''} · <a href="https://www.google.com/maps?q=${encodeURIComponent(s)}" target="_blank" rel="noopener">Xem bản đồ</a>` : ''; $('#cdgps').textContent = s ? 'Ghim lại' : 'Lấy vị trí tại cửa hàng'; };
  const vat = () => { $('#cdvb').hidden = $('#cdvat').value === 'Không VAT' || (c.chuoi_ma.includes(boDauJ($('#cdch').value).trim()) && !$('#cdcty').value && !$('#cdmst').value); };
  const tenCo = async () => { const t = cmGon($('#cdten').value), h = $('#cdtrg'); h.innerHTML = ''; if (t.length < 3 || f.ma) return; const ds = (await dsChon()).cua_hang || [], x = ds.find((y) => cmGon(y) === t); if (x && h.isConnected && cmGon($('#cdten').value) === t) { h.innerHTML = `<p class="bad">Danh mục đã có "${esc(x)}".${cmDon() ? ' <button class="btn nho" type="button">Lên đơn cửa hàng này</button>' : ''}</p>`; const n = h.querySelector('button'); if (n) n.onclick = () => cmLenDon(x); } };
  dat(cmToaDo(f.toa_do || '')); vat(); $('#cdvat').onchange = vat; $('#cdch').onchange = vat; $('#cdten').onblur = tenCo; if (f.ten) tenCo();
  if ($('#cdtn')) $('#cdtn').onchange = (e) => { const x = r.tiem_nang[e.target.value]; if (!x) return dat(''); dat(cmToaDo(x.toa_do), ' lúc chào hàng'); $('#cdten').value = x.ten; tenCo(); const s = cmSo(x.sdt); $('#cdsdt').value = /^0\d{8,10}$/.test(s) ? s : /^[1-9]\d{8}$/.test(s) ? '0' + s : ''; };
  $('#cdks').onchange = (e) => { $('#cdly').hidden = !e.target.checked; $('#cdsdt').disabled = e.target.checked; if (e.target.checked) $('#cdsdt').value = ''; }; $('#cdsdt').disabled = kSdt;
  $('#cdq').onchange = (e) => { const x = c.quan.find((y) => y.ten === e.target.value); $('#cdkv').value = x && c.kv.some((y) => y.ma === x.kv) ? x.kv : ''; };
  $('#cdgps').onclick = async (e) => { const b = e.target; b.disabled = true; $('#cdgt').textContent = 'Đang lấy vị trí…'; const g = await layGPS((ss) => { if ($('#cdgt')) $('#cdgt').textContent = `Đang lấy, sai số ${soVN(ss)} m…`; }); if (!b.isConnected) return; b.disabled = false; const giu = td; if (g.loi || g.sai_so > 150) { dat(giu); $('#cdgt').insertAdjacentHTML('beforeend', `<span class="bad"> ${esc(g.loi || `Sai số ${soVN(Math.round(g.sai_so))} m, ra chỗ thoáng rồi lấy lại.`)}</span>`); return; } dat(`${g.lat.toFixed(6)},${g.lng.toFixed(6)}`, `, sai số ${soVN(Math.round(g.sai_so))} m`); };
  $('#cdtay').onclick = () => { $('#cdtd').hidden = false; $('#cdtd').focus(); }; $('#cdtd').oninput = (e) => { const s = cmToaDo(e.target.value); if (s) dat(s); else { dat(''); if (e.target.value.trim()) $('#cdgt').innerHTML = '<span class="bad">Chưa đọc được tọa độ. Trên Google Maps, nhấn giữ vào điểm rồi chép dãy số.</span>'; } };
  o.querySelectorAll('[data-sp]').forEach((i) => (i.onblur = () => { const s = cmSo(i.value); i.value = s ? soVN(+s) : ''; }));
  const gui = async (them) => {
    const v = (i) => $('#' + i).value.trim(), nut = $('#cdok'), loi = (t) => ($('#cdl').textContent = t), gia = {}; o.querySelectorAll('[data-sp]').forEach((i) => { const s = cmSo(i.value); if (s) gia[i.dataset.sp] = +s; });
    if (v('cdten').length < 3) return loi('Nhập tên cửa hàng.'); if (!$('#cdks').checked && !v('cdsdt')) return loi('Nhập SĐT, hoặc tích "Không có SĐT".'); if ($('#cdks').checked && v('cdly').length < 5) return loi('Ghi lý do không có SĐT (từ 5 chữ).'); if (v('cddc').length < 5) return loi('Nhập địa chỉ.'); if (!v('cdq')) return loi('Chọn quận.'); if (!v('cdkv')) return loi('Chọn sale và người giao.'); if (!td) return loi('Ghim điểm cửa hàng trước.'); if (!tt) return loi('Chọn cách thanh toán.');
    nut.disabled = true; loi('Đang lưu…'); const vb = !$('#cdvb').hidden;
    const k = await api('chdm_gui', { ma: f.ma, ban: f.ban, msk, ten: v('cdten'), chu: v('cdchu'), sdt: v('cdsdt'), ly_sdt: $('#cdks').checked ? v('cdly') : '', dia_chi: v('cddc'), quan: v('cdq'), kv: v('cdkv'), chuoi: v('cdch'), thanh_toan: tt, vat: v('cdvat'), cty: vb ? v('cdcty') : '', mst: vb ? v('cdmst') : '', email: vb ? v('cdem') : '', ghi_chu: v('cdgc'), toa_do: td, gia, ...them });
    if (!nut.isConnected) { if (k.ok) bao(k.cho ? `Đã gửi duyệt ${k.ten}` : `Đã thêm ${k.ten}`); return; } nut.disabled = false; if (k.trung) { loi(''); return cmHopTrung(k, gui); } dongHop(); if (!k.ok) return loi(k.loi);
    CM.f = null; CM.tab = 'ds'; manChMoi(body); cmXong(k);
  };
  $('#cdok').onclick = () => gui();
}
function cmXong(k) {
  DS_CHON = null; if (k.cho) return hop(`<h3>Đã gửi ${esc(k.ten)}</h3><p>${esc(CM.r.ai_duyet)} duyệt xong thì app báo bạn, lúc đó lên đơn được.</p><div class="hang"><button class="btn p" onclick="dongHop()">Đóng</button></div>`);
  hop(`<h3>Đã thêm ${esc(k.ten)}</h3><p>${k.cham ? 'Lên đơn được sau khoảng 10 phút.' : 'Lên đơn được ngay.'} Kế toán đã nhận tin tạo mã MISA.</p><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button>${k.cham || !cmDon() ? '' : '<button class="btn p" id="cdld">Lên đơn</button>'}</div>`); if ($('#cdld')) $('#cdld').onclick = () => { dongHop(); cmLenDon(k.ten); };
}
const cmDon = () => xemMuc(['', 'len_don']), cmLenDon = async (ten) => { if (!cmDon()) return bao('Tài khoản này không lên đơn.'); await diMan('len_don'); manLenDon($('#body'), ten); };
/* Máy chủ thấy cửa hàng có thể trùng: trùng tên thì chỉ lên đơn được, còn lại xác nhận là chỗ khác + lý do */
function cmHopTrung(k, gui) {
  hop(`<h3>${k.chan ? 'Cửa hàng này đã có' : 'Có phải cửa hàng dưới đây không?'}</h3>${k.trung.map((x, i) => `<div class="nti"><span><b>${esc(x.ten)}</b><span class="mut">${esc([x.dc, x.tt].filter(Boolean).join(' · '))}</span><span class="bad cmly">${esc(x.ly)}</span></span>${cmDon() && /^đang bán$/i.test(x.tt) ? `<button class="btn nho" type="button" data-ld="${i}">Lên đơn</button>` : ''}</div>`).join('')}
    ${k.chan ? `<p class="mut">${/^đang bán$/i.test(k.trung[0].tt) ? 'Nếu là chỗ khác, thêm tên đường vào tên cửa hàng.' : /chờ duyệt/.test(k.trung[0].tt) ? 'Phiếu này đang chờ duyệt, không cần nhập lại. Nếu là chỗ khác, thêm tên đường vào tên cửa hàng.' : 'Cửa hàng cũ đang "' + esc(k.trung[0].tt) + '". Muốn bán lại thì nhờ trưởng phòng sale mở, không thêm mới.'}</p>` : '<label for="cmlk">Nếu là cửa hàng khác, ghi vì sao *</label><input class="o" id="cmlk" maxlength="200" placeholder="Ví dụ: cùng tòa nhà, khác chủ">'}
    <div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" onclick="dongHop()">${k.chan ? 'Đóng' : 'Quay lại sửa'}</button>${k.chan ? '' : '<button class="btn p" id="cmkh">Là cửa hàng khác, lưu</button>'}</div>`);
  if (!k.chan) $('#hop').onclick = null;
  $('#hop').querySelectorAll('[data-ld]').forEach((b) => (b.onclick = () => { dongHop(); cmLenDon(k.trung[b.dataset.ld].ten); }));
  if ($('#cmkh')) $('#cmkh').onclick = (e) => { const ly = $('#cmlk').value.trim(); if (ly.length < 5) return ($('#hl').textContent = 'Ghi vì sao là cửa hàng khác (từ 5 chữ).'); e.target.disabled = true; $('#hl').textContent = 'Đang lưu…'; gui({ khac: k.trung.map((x) => x.ten), ly_khac: ly }); };
}
function veChDS(o, body) {
  const r = CM.r, c = r.chon, ds = r.ds.slice().sort((a, b) => cmCan(r, b) - cmCan(r, a));
  o.innerHTML = ds.map((x) => {
    const kv = c.kv.find((y) => y.ma === x.kv), xong = x.tt === 'Đã vào danh mục', cho = x.tt === 'Chờ duyệt', dang = x.tt === 'Chưa ghi xong', nem = c.sp.filter((y) => x.gia[y.sp] && (!y.san || x.gia[y.sp] !== y.gia)), bo = c.sp.filter((y) => y.san && !x.gia[y.sp]), can = cmCan(r, x);
    const nut = (r.duyet && (cho || dang) ? `<button class="btn nho p" data-v="duyet">${dang ? 'Ghi tiếp' : 'Duyệt'}</button>` : '') + ((r.duyet && cho) || (x.cua_toi && (cho || x.tt === 'Trả lại')) ? `<button class="btn nho${can && !r.duyet ? ' p' : ''}" data-v="sua">Sửa</button>` : '') + (r.duyet && cho && !x.cua_toi ? '<button class="btn nho" data-v="tra">Trả lại</button>' : '') + (x.cua_toi && (cho || x.tt === 'Trả lại') ? '<button class="btn nho" data-v="huy">Hủy</button>' : '') + (xong && cmDon() ? '<button class="btn nho p" data-v="don">Lên đơn</button>' : '');
    return `<div class="panel cmd" data-cd="${esc(x.ma)}"><div class="cmh"><b>${esc(x.ten)}</b><span class="cmt ${CM_MAU[x.tt] || ''}">${esc(x.tt)}</span></div><div class="mut">${esc([x.dia_chi, x.quan].join(', '))}</div>
      <div>${esc([x.chu, x.sdt || 'Không có SĐT', x.chuoi, x.vat].filter(Boolean).join(' · '))}</div><div>Thanh toán: <b>${esc((CM_THU[x.thanh_toan] || [x.thanh_toan])[0])}</b> · <a href="https://www.google.com/maps?q=${encodeURIComponent(x.toa_do)}" target="_blank" rel="noopener">Xem vị trí</a></div>${kv ? `<div>Sale <b>${esc(kv.sale)}</b> · giao <b>${esc(kv.giao)}</b></div>` : ''}
      ${nem.length ? `<div>${nem.map((y) => `${esc(y.sp)} <b>${soVN(x.gia[y.sp])}</b>`).join(' · ')}</div>` : ''}${bo.length ? `<div class="mut">Không bán: ${esc(bo.map((y) => y.sp).join(', '))}</div>` : ''}
      ${x.khac ? `<div class="warn">${esc(x.khac)}</div>` : ''}${x.ghi_chu ? `<div>💬 ${esc(x.ghi_chu)}</div>` : ''}${x.ly_do ? `<div class="bad">Lý do trả lại: ${esc(x.ly_do)}</div>` : ''}
      <div class="mut">${esc(x.nguoi)} nhập ${esc(ddmmJ(x.luc.slice(0, 10)))}${x.tt === 'Đã vào danh mục' ? ` · ${x.co_ma ? 'đã có mã MISA' : 'chờ kế toán tạo mã MISA'}` : ''}</div>
      ${nut ? `<div class="loc">${nut}</div>` : ''}</div>`;
  }).join('') || '<div class="panel mut">Chưa có cửa hàng nào.</div>';
  o.querySelectorAll('[data-v]').forEach((b) => (b.onclick = async () => {
    const x = ds.find((y) => y.ma === b.closest('[data-cd]').dataset.cd), v = b.dataset.v;
    if (v === 'sua') { CM.f = x; CM.tab = 'dm'; veChMoi(body); return; } if (v === 'don') return cmLenDon(x.ten); if (v === 'tra') return cmTra(x, body);
    if (v === 'duyet') {
      const gui = async (them) => { b.disabled = true; bao('Đang ghi vào danh mục…'); const k = await api('chdm_gui', { ...x, msk: taoMsk(), ...them, khac: (them && them.khac) || [] }); if (k.trung) { b.disabled = false; return cmHopTrung(k, gui); } if (!k.ok) { b.disabled = false; return hop(`<h3>Chưa duyệt được</h3><p>${esc(k.loi)}</p><div class="hang"><button class="btn p" onclick="dongHop()">Đóng</button></div>`); } if (body.isConnected) manChMoi(body); cmXong(k); };
      return gui();
    }
    if (!confirm(`Hủy phiếu "${x.ten}"?`)) return; b.disabled = true; const k = await api('chdm_xl', { ma: x.ma, ban: x.ban, viec: 'huy' }); bao(k.ok ? 'Đã hủy.' : k.loi); if (k.ok && body.isConnected) manChMoi(body); else b.disabled = false;
  }));
}
/* Trả lại phiếu cho người nhập, phải ghi lý do */
function cmTra(x, body) {
  hop(`<h3>Trả lại ${esc(x.ten)}</h3><label for="cmly">${esc(x.nguoi)} cần sửa gì *</label><textarea class="o" id="cmly" rows="2" maxlength="300" placeholder="Ví dụ: giá nem chua chưa đúng"></textarea><div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="cmtr">Trả lại</button></div>`); $('#hop').onclick = null;
  $('#cmtr').onclick = async (e) => { const ly = $('#cmly').value.trim(); if (ly.length < 5) return ($('#hl').textContent = 'Ghi lý do (từ 5 chữ).'); e.target.disabled = true; $('#hl').textContent = 'Đang gửi…'; const k = await api('chdm_xl', { ma: x.ma, ban: x.ban, viec: 'tra', ly_do: ly }); if (!k.ok) { if (e.target.isConnected) { e.target.disabled = false; $('#hl').textContent = k.loi; } else bao(k.loi); return; } dongHop(); bao('Đã trả lại.'); if (body.isConnected) manChMoi(body); };
}
/* Kế toán: cửa hàng đang bán chưa có mã khách MISA (V-261226-25) */
async function manChMisa(body) {
  body.innerHTML = '<h2 class="t">Cửa hàng chờ mã MISA</h2><div class="panel"><div class="tai">Đang tải…</div></div>';
  const r = await api('chdm_xem', { misa: 1 }); if (!body.isConnected || !body.querySelector('.tai')) return;
  if (!r.ok) { body.innerHTML = `<h2 class="t">Cửa hàng chờ mã MISA</h2><div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="cmlai">Thử lại</button></div>`; $('#cmlai').onclick = () => manChMisa(body); return; }
  const dong = (n, v) => (v ? `<div><span class="mut">${n}:</span> ${esc(v)}</div>` : '');
  body.innerHTML = `<h2 class="t">Cửa hàng chờ mã MISA (${r.cho.length})</h2><p class="mut">Tạo khách trên MISA rồi nhập mã vào đây. App ghi vào cột Mã khách hàng của danh mục.</p>${r.cho.map((x, i) => `<div class="panel cmd"><div class="cmh"><b>${esc(x.ten)}</b>${x.luc ? `<span class="cmt y">${esc(x.ai)} thêm ${esc(ddmmJ(x.luc.slice(0, 10)))}</span>` : ''}</div>
      ${dong('Địa chỉ', x.dc)}${dong('Chủ cửa hàng', x.chu)}${dong('SĐT', x.sdt)}${dong('Chuỗi', x.chuoi)}${dong('Công ty', x.cty)}${dong('Mã số thuế', x.mst)}${dong('Email', x.email)}${dong('Xuất VAT', x.vat)}${dong('Thanh toán', x.thu === 'TT luôn' ? 'Thu luôn' : x.thu)}
      ${x.goi ? `<div class="warn">Chuỗi ${esc(x.chuoi)} đang dùng chung mã ${esc(x.goi)}. Đúng thì bấm Lưu mã.</div>` : ''}
      <div class="cmms"><input class="o" id="cmm${i}" aria-label="Mã khách MISA của ${esc(x.ten)}" placeholder="KH00123" maxlength="7" autocapitalize="characters" autocomplete="off" value="${esc(x.goi)}"><button class="btn p" data-mm="${i}">Lưu mã</button></div><div class="loi" id="cmn${i}" role="alert"></div></div>`).join('') || '<div class="panel mut">Cửa hàng nào cũng đã có mã.</div>'}
    ${r.xong.length ? `<div class="panel"><h3>Vừa nhập</h3>${r.xong.map((x, i) => `<div class="nti"><span><b>${esc(x.ten)}</b><span class="mut">${esc(x.ai)} nhập ${esc(ddmmJ(x.luc.slice(0, 10)))}</span></span><span class="cmxs"><b>${esc(x.ma)}</b><button class="btn nho" data-ms="${i}">Sửa</button></span></div>`).join('')}</div>` : ''}`;
  const luu = async (ten, ma, cu, nut, loi) => {
    ma = ma.trim().toUpperCase(); if (!/^KH\d{5}$/.test(ma)) return loi('Mã gồm KH và 5 số, ví dụ KH00123.'); nut.disabled = true; loi('Đang ghi…');
    let k = await api('chdm_xl', { viec: 'misa', ten, ma_misa: ma, cu }); if (!k.ok && k.dung) { if (!confirm(`${k.loi}\n${k.dung.join(', ')}${k.so > 3 ? '…' : ''}\nVẫn dùng mã này cho ${ten}?`)) { nut.disabled = false; return loi(''); } k = await api('chdm_xl', { viec: 'misa', ten, ma_misa: ma, cu, chac: 1 }); }
    if (!k.ok) { if (nut.isConnected) { nut.disabled = false; loi(k.loi); } else bao(k.loi); return; } bao(`${ten}: ${ma}`); dongHop(); if (body.isConnected) manChMisa(body);
  };
  body.querySelectorAll('[data-mm]').forEach((b) => (b.onclick = () => { const i = b.dataset.mm; luu(r.cho[i].ten, $('#cmm' + i).value, '', b, (t) => ($('#cmn' + i).textContent = t)); }));
  body.querySelectorAll('[data-ms]').forEach((b) => (b.onclick = () => { const x = r.xong[b.dataset.ms]; hop(`<h3>Sửa mã ${esc(x.ten)}</h3><label for="cmsm">Mã khách MISA *</label><input class="o" id="cmsm" maxlength="7" value="${esc(x.ma)}" autocomplete="off"><div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="cmsl">Lưu mã</button></div>`); $('#cmsl').onclick = (e) => luu(x.ten, $('#cmsm').value, x.ma, e.target, (t) => ($('#hl').textContent = t)); }));
}
function veChGhim(body, goc) {
  const msk = taoMsk(), chon = (id, ds) => `<select class="o" id="${id}"><option value="">— chọn —</option>${ds.map((x) => `<option>${esc(x)}</option>`).join('')}</select>`;
  body.innerHTML = `<div class="panel"><p class="mut">Lưu nơi vừa chào, kèm ảnh và vị trí. Chưa vào danh mục.</p>
    <label>Tên cửa hàng *</label><input class="o" id="cmten"><label>Loại *</label>${chon('cmloai', CM_LOAI)}<label>Chủ / SĐT</label><input class="o" id="cmchu">
    <label>Ảnh mặt tiền *</label><input type="file" id="cmanh" accept="image/*" capture="environment">
    <label>Kết quả chào *</label>${chon('cmkq', CM_KQ)}<label>Ghi chú</label><textarea class="o" id="cmgc" rows="2"></textarea>
    <div class="loi" id="cml"></div><button class="btn p" id="cmok">Lưu cửa hàng</button></div>`;
  $('#cmok').onclick = async () => {
    const loi = (t) => ($('#cml').textContent = t), nut = $('#cmok'), v = (id) => $('#' + id).value.trim(), f = $('#cmanh').files[0];
    const d = { msk, ten: v('cmten'), loai_ch: v('cmloai'), chu: v('cmchu'), ket_qua: v('cmkq'), ghi_chu: v('cmgc') };
    if (d.ten.length < 3) return loi('Nhập tên cửa hàng.'); if (!d.loai_ch) return loi('Chọn loại cửa hàng.'); if (!f) return loi('Chụp ảnh mặt tiền trước.'); if (!d.ket_qua) return loi('Chọn kết quả chào.');
    nut.disabled = true; loi('Đang lấy GPS (đứng tại cửa hàng)…');
    const g = await layGPS((ss) => loi(`GPS ±${soVN(ss)} m…`));
    if (g.loi) { nut.disabled = false; return loi(g.loi); }
    Object.assign(d, { lat: g.lat, lng: g.lng, sai_so: g.sai_so, anh: await nhoAnh(f, 960, 400000) });
    loi('Đang gửi…');
    let r = await api('ch_moi_gui', d);
    if (!r.ok && r.gan && r.gan.length && confirm(`Gần đây đã có: ${r.gan.join(', ')}.\nVẫn lưu cửa hàng mới?`)) r = await api('ch_moi_gui', Object.assign(d, { xac_nhan_gan: true }));
    if (!r.ok) { nut.disabled = false; return loi(r.loi); }
    bao('Đã lưu cửa hàng mới ✅'); if (nut.isConnected) manChMoi(goc);
  };
}

/* ---------- BẢN ĐỒ CỬA HÀNG ---------- */
const BD_S = { cuaToi: true, tim: '' };
function napLeaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((ok, loi) => {
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(c);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = ok; s.onerror = loi; document.head.appendChild(s);
  });
}
/* Vận đơn hôm nay (V-261222-06): đọc từ app giao hàng cũ, bấm trạng thái thì ghi về đúng tab cũ. */
const VD_S = { loc: 'Chua giao', tatCa: false, tim: '' };
const VD_TEN = { 'Chua giao': 'Chưa giao', Hoan: 'Hoãn', 'Da giao': 'Đã giao', 'Khong giao': 'Không giao' };
async function manVanDon(body, moi) {
  const quanLy = ['chu', 'ql'].includes((S.toi || {}).vai);
  body.innerHTML = '<h2 class="t">Vận đơn hôm nay</h2><div class="panel"><div class="tai">Đang tải vận đơn…</div></div>';
  const r = await api('vd_hom_nay', { tat_ca: quanLy && VD_S.tatCa, moi: !!moi });
  if ($('#body') !== body || !body.querySelector('.tai')) return;
  if (!r.ok) { body.innerHTML = `<h2 class="t">Vận đơn hôm nay</h2><div class="panel bad">${esc(r.loi)} <button class="btn nho" id="vdlai">Thử lại</button></div>`; $('#vdlai').onclick = () => manVanDon(body); return; }
  const nayVN = homNay(), hoan = r.hoan || [];
  r.ds.forEach((x) => { const h = hoan.find((y) => y.ngay === nayVN && y.cua_hang === x.cua_hang && y.nv === x.nv); if (h && x.tt === 'Chua giao') { x.tt = 'Hoan'; x.hoan = h; } });
  const ve = () => {
    const den = hoan.filter((y) => y.quay_lai <= nayVN && y.ngay < nayVN);
    const dem = (t) => r.ds.filter((x) => x.tt === t).length, ds = r.ds.filter((x) => x.tt === VD_S.loc).sort((a, b) => (b.gap ? 1 : 0) - (a.gap ? 1 : 0) || a.quan.localeCompare(b.quan));
    body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Vận đơn hôm nay</h2><span class="sp"></span>
      ${quanLy ? `<button class="btn nho ${VD_S.tatCa ? '' : 'p'}" data-ai="0">Của tôi</button><button class="btn nho ${VD_S.tatCa ? 'p' : ''}" data-ai="1">Tất cả</button>` : ''}<button class="btn nho" id="vdmoi">↻ Làm mới</button></div>
      ${den.length ? `<div class="panel" style="border-color:#d68a10"><h3>⏰ Đến hẹn quay lại (${den.length})</h3>${den.map((y) => `<div style="margin:8px 0"><b>${esc(y.cua_hang)}</b><div class="mut">Hoãn ${esc(ddmmJ(y.ngay))} · còn ${esc(y.sl_ton)} · hẹn ${esc(ddmmJ(y.quay_lai))}${y.ghi_chu ? ' · ' + esc(y.ghi_chu) : ''}</div><button class="btn nho" data-ha="${esc(y.tep_id)}">Xem ảnh</button> <button class="btn nho p" data-hx="${esc(y.ma)}">✓ Đã ghé lại</button></div>`).join('')}</div>` : ''}
      <div class="loc">${Object.keys(VD_TEN).map((t) => `<button class="btn nho ${VD_S.loc === t ? 'p' : ''}" data-loc="${t}">${VD_TEN[t]} (${dem(t)})</button>`).join('')}</div>
      <div id="vdday"></div>
      <input class="o" id="vdtim" placeholder="Tìm cửa hàng, quận, đường…" value="${esc(VD_S.tim)}">
      ${ds.map((x) => `<div class="panel" data-i="${r.ds.indexOf(x)}"><b>${esc(x.cua_hang)}</b> ${x.gap ? '<span class="st s3">Gấp</span>' : ''}
        <div class="mut">${esc([quanLy && VD_S.tatCa ? x.nv : '', x.quan, x.dia_chi].filter(Boolean).join(' · '))}</div>
        ${x.ghi_chu_ch ? `<div class="mut">📌 ${esc(x.ghi_chu_ch)}</div>` : ''}
        <div>${x.sp.map((s) => `${esc(s.sp)} × <b>${esc(s.sl)}</b>${s.don ? ' <span class="st s2">đơn đặt</span>' : ''}${s.ghi_chu ? ` <span class="mut">(${esc(s.ghi_chu)})</span>` : ''}`).join('<br>')}</div>
        <div class="loc">${x.toa_do || x.map ? `<a class="btn nho" href="${esc(x.toa_do ? 'https://www.google.com/maps/dir/?api=1&destination=' + x.toa_do.replace(/\s/g, '') : x.map)}" target="_blank" rel="noopener">Chỉ đường</a>` : ''}<button class="btn nho" data-hd>🧾 Nhập hóa đơn</button><span class="sp"></span>
          ${x.ch_id && !x.toa_do ? '<button class="btn nho" data-gm>📍 Ghim vị trí</button>' : x.toa_do ? '<button class="btn nho" data-gs>Báo ghim sai</button>' : ''}
          ${x.tt === 'Chua giao' ? '<button class="btn nho" data-hoan>⏸ Hoãn</button><button class="btn nho" data-tt="Khong giao">Không giao</button><button class="btn nho p" data-tt="Da giao">✓ Đã giao</button>' : x.tt === 'Hoan' ? `<span class="mut">Quay lại ${esc(ddmmJ(x.hoan.quay_lai))} · còn ${esc(x.hoan.sl_ton)}</span><button class="btn nho" data-bohoan>Bỏ hoãn</button>` : '<button class="btn nho" data-tt="Chua giao">Bỏ đánh dấu</button>'}</div></div>`).join('') || '<div class="panel mut">Không có cửa hàng nào ở mục này.</div>'}`;
    body.querySelectorAll('[data-loc]').forEach((b) => (b.onclick = () => { VD_S.loc = b.dataset.loc; ve(); }));
    body.querySelectorAll('[data-ai]').forEach((b) => (b.onclick = () => { VD_S.tatCa = b.dataset.ai === '1'; manVanDon(body); }));
    $('#vdmoi').onclick = () => manVanDon(body, true);
    body.querySelectorAll('[data-ha]').forEach((b) => (b.onclick = () => moTep(b.dataset.ha, 'vd_hoan_anh')));
    body.querySelectorAll('[data-hx]').forEach((b) => (b.onclick = async () => { b.disabled = true; const k = await api('vd_hoan_xong', { ma: b.dataset.hx }); if (!k.ok) { b.disabled = false; return bao(k.loi); } hoan.splice(hoan.findIndex((y) => y.ma === b.dataset.hx), 1); ve(); }));
    veViecDay($('#vdday'));
    const locTim = () => body.querySelectorAll('[data-i]').forEach((o) => { const x = r.ds[+o.dataset.i]; o.style.display = boDauJ(`${x.cua_hang} ${x.quan} ${x.dia_chi}`).includes(boDauJ(VD_S.tim.trim())) ? '' : 'none'; });
    $('#vdtim').oninput = (e) => { VD_S.tim = e.target.value; locTim(); }; locTim();
    body.querySelectorAll('[data-i]').forEach((o) => {
      const x = r.ds[+o.dataset.i];
      const bh = o.querySelector('[data-hoan]'), bb = o.querySelector('[data-bohoan]');
      if (bh) bh.onclick = () => formHoan(x, () => manVanDon(body));
      if (bb) bb.onclick = async () => { bb.disabled = true; const k = await api('vd_hoan_xong', { ma: x.hoan.ma }); if (!k.ok) { bb.disabled = false; return bao(k.loi); } hoan.splice(hoan.indexOf(x.hoan), 1); x.tt = 'Chua giao'; x.hoan = null; ve(); };
      const gm = o.querySelector('[data-gm]'), gs = o.querySelector('[data-gs]'), chG = { id: x.ch_id, ten: x.cua_hang, td: x.toa_do };
      if (gm) gm.onclick = () => formGhim(chG, false, (k) => { x.toa_do = k.toa_do; if ($('#body') === body) ve(); });
      if (gs) gs.onclick = () => formGhim(chG, true, (k) => { if (k.toa_do) x.toa_do = k.toa_do; });
      o.querySelector('[data-hd]').onclick = () => (docNhap() || dsThieu().length ? vaoHoaDon() : moFormHD({ cua_hang: x.cua_hang, chi_tiet: x.sp.filter((s) => s.sl > 0).map((s) => ({ san_pham: s.sp, so_luong: s.sl })) }));
      o.querySelectorAll('[data-tt]').forEach((b) => (b.onclick = async () => {
        const tt = b.dataset.tt, chu = b.textContent; b.disabled = true; b.textContent = 'Đang ghi…';
        const k = await api('vd_trang_thai', { cua_hang: x.cua_hang, tt, nv: x.nv });
        if (!k.ok) { bao(k.loi); b.disabled = false; b.textContent = chu; return; }
        x.tt = tt; if ($('#body') === body && o.isConnected) ve();
      }));
    });
  };
  ve();
}
/* Hoãn giao (anh 22/12, như app cũ): còn hàng → số tồn, ngày quay lại, ảnh kệ. */
function formHoan(x, xong) {
  hop(`<h3>⏸ Hoãn giao — cửa hàng còn hàng</h3><p class="mut">${esc(x.cua_hang)}</p>
    <label>Số lượng còn tồn tại cửa hàng *</label><input type="number" class="o" id="hgsl" min="0" inputmode="numeric">
    <label>Quay lại kiểm sau *</label><select class="o" id="hgsau"><option value="2">2 ngày</option><option value="3" selected>3 ngày</option><option value="7">1 tuần</option></select>
    <label>Ghi chú</label><input class="o" id="hgnd" maxlength="300">
    <label>Ảnh kệ hàng *</label><input type="file" accept="image/*" capture="environment" class="o" id="hgf">
    <p class="mut" id="hgloi" style="color:#c0392b"></p><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hgok">Xác nhận hoãn</button></div>`);
  $('#hgok').onclick = async () => {
    const sl = $('#hgsl').value.trim(), f = $('#hgf').files[0], bt = $('#hgok'), loi = (t) => { bt.disabled = false; $('#hgloi').textContent = t; };
    if (sl === '') return loi('Nhập số lượng còn tồn.');
    if (!f) return loi('Chụp ảnh kệ hàng.');
    bt.disabled = true; $('#hgloi').textContent = 'Đang gửi…';
    let tep; try { tep = await docTep(f); } catch (e) { return loi(e.message || 'Không đọc được ảnh'); }
    const k = await api('vd_hoan', { cua_hang: x.cua_hang, sl_ton: sl, sau: $('#hgsau').value, ghi_chu: $('#hgnd').value, tep });
    if (!k.ok) return loi(k.loi);
    dongHop(); bao('Đã hoãn, app sẽ nhắc khi đến hẹn'); xong();
  };
}
/* Việc và đơn đẩy từ Telegram (tab "Nhiệm vụ" của app giao hàng cũ). Bấm Nhận / Xong ghi về đúng sổ của bot. */
async function veViecDay(o, khiTrong) {
  if (!o) return;
  const r = await api('nv_cu');
  if (!o.isConnected) return;
  if (!r.ok) { o.innerHTML = `<p class="mut">Chưa đọc được việc được đẩy: ${esc(r.loi)}</p>`; return; }
  const viec = r.viec.filter((v) => !/xong/i.test(boDauJ(v.trangThai)));
  if (!viec.length && !r.don.length) { o.innerHTML = khiTrong ? `<div class="panel trong">${khiTrong}</div>` : ''; return; }
  o.innerHTML = `<div class="panel"><h3>Được đẩy cho bạn (${viec.length + r.don.length})</h3>
    ${viec.map((v) => `<div style="margin:8px 0"><b>${esc(v.viec)}</b><div class="mut">${esc([v.nguoiGiao && 'từ ' + v.nguoiGiao, v.han && 'hạn ' + v.han, v.trangThai].filter(Boolean).join(' · '))}</div>
      <button class="btn nho" data-ma="${esc(v.ma)}" data-lam="nhan">Nhận</button> <button class="btn nho p" data-ma="${esc(v.ma)}" data-lam="xong">✓ Xong</button></div>`).join('')}
    ${r.don.map((d) => `<div style="margin:8px 0"><b>Đơn đặt: ${esc(d.doiTac || '')}</b> ${d.choXacNhan ? '<span class="st s2">chờ xác nhận</span>' : ''}<div class="mut">${esc([d.ngayGiao && 'giao ' + d.ngayGiao, d.sdt, d.diaChi].filter(Boolean).join(' · '))}</div>
      <div>${(d.dong || []).map((x) => `${esc(x.sp)} × <b>${esc(x.sl)}</b> ${esc(x.dvt || '')}`).join('<br>')}</div>${d.ghiChu ? `<div class="mut">${esc(d.ghiChu)}</div>` : ''}</div>`).join('')}</div>`;
  o.querySelectorAll('[data-ma]').forEach((b) => (b.onclick = async () => {
    b.disabled = true; const k = await api('nv_cu_bam', { ma: b.dataset.ma, lam: b.dataset.lam });
    if (!k.ok) { bao(k.loi); b.disabled = false; return; }
    bao(b.dataset.lam === 'xong' ? 'Đã báo xong' : 'Đã nhận việc'); veViecDay(o, khiTrong);
  }));
}

/* Ghim vị trí cửa hàng / báo ghim sai (anh 22/12) — dùng chung thẻ vận đơn + bản đồ. x = { id, ten, td } */
function formGhim(x, sai, xong) {
  hop(`<h3>${sai ? '⚠️ Báo ghim sai' : '📍 Ghim vị trí'}</h3><p><b>${esc(x.ten)}</b></p>
    ${sai ? `<p class="mut"><a href="https://www.google.com/maps?q=${esc(x.td)}" target="_blank" rel="noopener">Xem chỗ đang ghim</a>. ${['chu', 'ql'].includes(S.toi.vai) ? 'Quản lý gửi là sửa luôn.' : 'Vị trí cũ giữ nguyên tới khi quản lý duyệt.'}</p><label>Ghim cũ sai thế nào? *</label><input class="o" id="gmly" maxlength="300" placeholder="VD: ghim nhầm sang cửa hàng bên cạnh">` : ''}
    <button class="btn p" id="gmgps" style="width:100%;padding:14px">📍 Lấy vị trí tôi đang đứng</button><p class="mut">Chỉ bấm khi đang đứng tại cửa hàng.</p>
    <label>Hoặc dán link Google Maps / dãy số toạ độ</label><input class="o" id="gmlink" autocomplete="off"><p id="gmloi" style="color:#c0392b"></p>
    <div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn" id="gmgui">Gửi link</button></div>`);
  const nut = [$('#gmgps'), $('#gmgui')], bam = nut[0], con = () => bam.isConnected, loi = (t) => { if (!con()) return bao(t); nut.forEach((b) => (b.disabled = false)); bam.textContent = '📍 Lấy vị trí tôi đang đứng'; $('#gmloi').textContent = t; };
  const lyDo = () => (sai ? $('#gmly').value.trim() : ''), thieu = () => (sai && lyDo().length < 5 ? (loi('Ghi rõ ghim cũ sai thế nào (ít nhất 5 chữ).'), true) : false);
  const gui = async (d) => {
    $('#gmloi').textContent = 'Đang gửi…';
    const k = await api(sai ? 'ghim_sai' : 'ghim_toa_do', Object.assign({ cua_hang_id: x.id, ly_do: lyDo() }, d));
    if (!k.ok) return loi(k.loi);
    if (con()) dongHop();
    bao((k.cho_duyet ? 'Đã gửi quản lý duyệt.' : (sai ? 'Đã sửa vị trí ' : 'Đã ghim ') + x.ten) + (k.loi_cu ? ' — app cũ: ' + k.loi_cu : '')); xong(k);
  };
  nut[0].onclick = async () => {
    if (thieu()) return; nut.forEach((b) => (b.disabled = true)); bam.textContent = 'Đang lấy GPS…'; $('#gmloi').textContent = '';
    const g = await layGPS((ss) => (bam.textContent = `GPS ±${soVN(ss)} m…`));
    if (!con()) return; if (g.loi) return loi(g.loi);
    gui({ lat: g.lat, lng: g.lng, sai_so: g.sai_so });
  };
  nut[1].onclick = () => { const s = $('#gmlink').value.trim(); if (!s) return loi('Dán link hoặc toạ độ trước.'); if (thieu()) return; nut.forEach((b) => (b.disabled = true)); gui({ link: s }); };
}
async function veGhimSai(body) {
  if (!['chu', 'ql'].includes(S.toi.vai)) return;
  const r = await api('ghim_sai_ds'), o = $('#bdsai'); if ($('#body') !== body || !o || !r.ok) return;
  const lk = (t, chu) => `<a href="https://www.google.com/maps?q=${esc(t)}" target="_blank" rel="noopener">${chu}</a>`;
  o.innerHTML = r.ds.length ? `<div class="panel" style="border-color:#d68a10"><h3>⚠️ Báo ghim sai chờ duyệt (${r.ds.length})</h3>${r.ds.map((x) => `<div style="margin:8px 0"><b>${esc(x.cua_hang)}</b><div class="mut">${esc(x.nv)} · ${esc(x.luc)} · lệch ${soVN(x.lech)} m · ${esc(x.ly_do)}</div>${lk(x.cu, 'Chỗ cũ')} · ${lk(x.moi, 'Chỗ mới')} <button class="btn nho" data-gd="Từ chối" data-ma="${esc(x.ma)}">Từ chối</button> <button class="btn nho p" data-gd="Duyệt" data-ma="${esc(x.ma)}">Duyệt</button></div>`).join('')}</div>` : '';
  o.querySelectorAll('[data-gd]').forEach((b) => (b.onclick = async () => {
    b.disabled = true; const k = await api('ghim_sai_duyet', { ma: b.dataset.ma, trang_thai: b.dataset.gd });
    if (!k.ok) { b.disabled = false; return bao(k.loi); }
    bao((b.dataset.gd === 'Duyệt' ? 'Đã duyệt, vị trí mới đã dùng' : 'Đã từ chối') + (k.loi_cu ? ' — app cũ: ' + k.loi_cu : '')); if ($('#body') === body) manBanDo(body);
  }));
}
/* ---------- CẦN GIẢI TRÌNH (V-261225-24): lệch ở đâu bộ phận đó trả lời, chỉ Giám đốc đóng dòng. Màn Kho lệch = nhóm kho của màn này ---------- */
const GX = { chi: '', nhom: '', ngay: '', loai: '', tab: 'mo', chon: new Set(), r: null };
const GX_TT = { cho: ['s2', 'Chờ giải trình'], hoi: ['s2', 'Cần bổ sung'], tra: ['s4', 'Đã phản hồi'], xong: ['s1', 'Đã xong'] };
const gxTab = (x) => (x.tt === 'cho' || x.tt === 'hoi' ? 'mo' : x.tt);
/* Kho trả lời xong máy so lại (V-261230-07): hết lệch / hàng đổi lệch ít thì máy tự đóng, còn lại Giám đốc quyết */
function gxLai(x) {
  if (x.n !== 'kho' || !(x.sm || []).length && x.dk !== 'chua') return '';
  const chu = x.dk === 'chua' ? 'Chưa có sổ kho của người này, chưa so lại được.' : x.dk === 'mo' ? 'Giám đốc đã mở lại dòng này.' : x.dk === 'con' ? 'Kho đã trả lời nhưng số chưa khớp.' : x.dk === 'cham' ? 'Hàng đổi lệch ít, được châm chước.' : 'Số đã khớp.';
  return `<div class="klgt gxlai${x.dk === 'con' && x.tt !== 'xong' ? ' gxh' : ''}">🔁 <b>${chu}</b>${(x.sm || []).length ? `<div>Số bây giờ: ${x.sm.map(([a, b]) => esc(a) + ' <b>' + esc(b) + '</b>').join(' · ')}</div>` : ''}<div class="mut">Máy so lại ${esc(x.sl)}</div></div>`;
}
const gxTen = (x) => [x.nv, x.ch, x.n === 'kho' ? x.sp : ''].filter(Boolean).join(' · ');
async function manGiaiTrinh(body, chi) {
  if (GX.chi !== chi) { GX.nhom = GX.loai = ''; GX.tab = 'mo'; } GX.chi = chi; GX.chon.clear(); const ten = chi ? 'Kho lệch · Hà Nội' : 'Cần giải trình';
  body.innerHTML = `<h2 class="t">${ten}</h2><div class="panel"><div class="tai">Đang tải…</div></div>`;
  const r = await api('gtr_ds', chi ? { nhom: chi } : {}); if ($('#body') !== body || GX.chi !== chi) return;
  if (!r.ok) { body.innerHTML = `<h2 class="t">${ten}</h2><div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="gxlai">Thử lại</button></div>`; $('#gxlai').onclick = () => manGiaiTrinh(body, chi); return; }
  GX.r = r; if (!r.nhom.includes(GX.nhom)) GX.nhom = r.nhom.length === 1 ? r.nhom[0] : ''; veGiaiTrinh(body);
}
function gxDong(x, r) {
  const t = GX_TT[x.tt], mo = x.tt !== 'xong';
  return `<div class="panel klthe" data-gx="${esc(x.k)}"><div class="kldau"><label class="gxc">${mo && (r.duyet || x.n !== 'anh') ? `<input type="checkbox" data-gc ${GX.chon.has(x.k) ? 'checked' : ''} aria-label="Chọn dòng">` : ''}<b>${esc(gxTen(x))}</b></label><span class="st ${x.qua ? 's3' : t[0]}">${x.qua ? 'Quá hạn' : x.n === 'anh' && x.tt === 'cho' ? 'Chờ bổ sung ảnh' : t[1]}</span></div>
    <div class="mut">${esc(ddmmJ(x.ng))} · ${esc(x.l)}${mo && x.tt !== 'tra' && x.han ? ' · hạn ' + esc(ddmmJ(x.han)) : ''}${mo ? '' : ' · ' + esc(x.kq) + (x.dn ? ' · ' + esc(x.dn) : '')}</div>
    ${x.so.length === 1 ? `<div>${esc(x.so[0][0])}: <b>${esc(x.so[0][1])}</b></div>` : x.so.length ? `<div class="klso3${x.n === 'tien' ? ' gxt3' : ''}">${x.so.map(([a, b]) => `<div><span class="mut">${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>` : ''}
    ${x.n !== 'kho' && x.sp ? `<div class="mut">${esc(x.sp)}</div>` : ''}${x.gc ? `<div class="mut">${esc(x.gc)}</div>` : ''}${x.het ? '<div class="mut">Số nay đã khớp, chờ Giám đốc duyệt.</div>' : ''}
    ${x.don && x.don.length ? `<details class="cnd"><summary>${x.don.length} đơn đã thu trong ngày</summary>${x.don.map((d) => `<div class="cni"><div><b>${esc(d.ch)}</b><span>${soVN(d.tien)}</span></div>${anhPhieu(d.anh)}</div>`).join('')}</details>` : ''}
    ${x.hd && (x.anh || x.n === 'tien') ? anhPhieu(x.anh || '') : ''}
    ${x.n !== 'anh' && x.tn && x.l !== 'Sổ quỹ chưa khớp' ? `<div class="gxtn">${x.n === 'kho' ? 'Người liên quan' : 'Sale phụ trách'}: <b>${esc(x.tn)}</b>${mo && x.n === 'kho' && r.doi_nguoi ? ' <button class="btn nho" data-gn>Đổi người</button>' : ''}</div>` : ''}
    ${x.ly || x.gt ? `<div class="klgt">💬 <b>${esc(x.ly)}</b>${x.gt ? (x.ly ? ': ' : '') + esc(x.gt) : ''}${x.am ? ` · <a href="${esc(x.am)}" target="_blank" rel="noopener">Xem ảnh mới</a>` : ''}<div class="mut">${esc(x.gn)} · ${esc(x.gl)}</div></div>` : ''}
    ${x.hoi ? `<div class="klgt gxh">❓ Giám đốc hỏi: ${esc(x.hoi)}<div class="mut">${esc(x.hl)}</div></div>` : ''}
    ${gxLai(x)}
    ${!mo && r.duyet && x.n === 'kho' && x.dn ? '<div class="hang"><button class="btn nho" data-gm>Mở lại</button></div>' : ''}
    ${mo && r.duyet && x.n === 'kho' ? '<div class="hang" style="flex-wrap:wrap"><button class="btn nho p" data-gcc>Châm chước</button><button class="btn nho" data-gh>Hỏi thêm</button><button class="btn nho" data-gtl>Tính lỗi</button></div>' : mo ? `<div class="hang" style="flex-wrap:wrap">${r.duyet ? '<button class="btn nho p" data-gd>Đóng dòng</button>' + (x.n === 'anh' ? '' : '<button class="btn nho" data-gh>Hỏi thêm</button>') : ''}<button class="btn nho ${r.duyet ? '' : 'p'}" data-gt>${x.n === 'anh' ? 'Bổ sung ảnh' : x.gt || x.ly ? 'Sửa trả lời' : 'Giải trình'}</button></div>` : ''}</div>`;
}
function veGiaiTrinh(body) {
  const r = GX.r, ten = GX.chi ? 'Kho lệch · Hà Nội' : r.nhom.join() === 'anh' ? 'Bổ sung ảnh hóa đơn' : 'Cần giải trình', nhieu = r.nhom.length > 1, trong = r.dong.filter((x) => !GX.nhom || x.n === GX.nhom), dem = (t) => trong.filter((x) => gxTab(x) === t).length;
  const tabs = trong.filter((x) => gxTab(x) === GX.tab), ngays = [...new Set(tabs.map((x) => x.ng))], loais = [...new Set(tabs.map((x) => x.l))];
  if (GX.ngay && !ngays.includes(GX.ngay)) ngays.unshift(GX.ngay); if (GX.loai && !loais.includes(GX.loai)) GX.loai = '';
  const ds = tabs.filter((x) => (!GX.ngay || x.ng === GX.ngay) && (!GX.loai || x.l === GX.loai)); [...GX.chon].forEach((k) => { if (!ds.some((x) => x.k === k)) GX.chon.delete(k); });
  const ve = () => veGiaiTrinh(body), co = new Map(r.dong.map((x) => [x.k, x])), tim = (e) => co.get(e.closest('[data-gx]').dataset.gx);
  body.innerHTML = `<h2 class="t">${ten}</h2><p class="mut">${GX.nhom === 'kho' ? `Đơn vị: gói. Sổ kho so với vận đơn.${r.luc ? ' Kiểm lần cuối ' + esc(r.luc) + '.' : ''} ` : ''}${GX.nhom === 'kho' ? `Kho trả lời xong máy so lại: hết lệch thì tự đóng, hàng đổi lệch từ ${r.cham_goi} gói trở xuống được châm chước, ${r.duyet ? 'còn lại anh quyết.' : 'còn lại Giám đốc xem. Trả lời trong 2 ngày.'}` : r.duyet ? 'Chỉ anh đóng được dòng.' : GX.nhom === 'anh' ? 'Bổ sung ảnh trong 2 ngày. Có ảnh là xong.' : 'Trả lời trong 2 ngày. Giám đốc xem rồi đóng dòng.'}</p>
    ${!r.mo && !GX.chi && r.duyet ? '<div class="panel ntthu">Đang chạy thử, bộ phận Thanh toán và Ảnh hóa đơn chưa thấy mục này.</div>' : ''}
    ${nhieu ? `<div class="gxb">${r.nhom.map((n) => { const a = r.dong.filter((x) => x.n === n), q = a.filter((x) => x.qua).length, c = a.filter((x) => gxTab(x) === 'mo').length, t = a.filter((x) => x.tt === 'tra').length; return `<button data-gn1="${n}" class="${GX.nhom === n ? 'on' : ''}" aria-pressed="${GX.nhom === n}"><b>${esc(r.ten[n])}</b><span>Chờ trả lời <b>${c}</b></span><span class="${q ? 'bad' : ''}">Quá hạn <b>${q}</b></span><span>Chờ duyệt <b>${t}</b></span></button>`; }).join('')}</div>` : ''}
    ${!GX.nhom || GX.nhom === 'kho' ? r.chua_so.map((c) => `<div class="klso">${esc(ddmmJ(c.ngay))}: ${c.ca_ngay ? 'chưa có sổ kho, chưa so được' : 'chưa có sổ kho của ' + esc(c.nv.join(', '))}</div>`).join('') : ''}
    <div class="seg">${[['mo', 'Chờ trả lời'], ['tra', 'Chờ duyệt'], ['xong', 'Đã xong']].map(([k, t]) => `<button data-gb="${k}" class="${GX.tab === k ? 'on' : ''}">${t} (${dem(k)})</button>`).join('')}</div>
    ${GX.nhom === 'kho' && r.cham.length ? `<details class="cnd panel"><summary>Đã châm chước theo người</summary>${[...new Set(r.cham.map((c) => c.th))].map((th) => `<div class="mut">Tháng ${esc(th.slice(5) + '/' + th.slice(0, 4))}</div>${r.cham.filter((c) => c.th === th).map((c) => `<div class="cni"><div><b>${esc(c.nv)}</b><span>${c.n} lần · ${soVN(c.goi)} gói</span></div></div>`).join('')}`).join('')}</details>` : ''}
    ${GX.nhom === 'kho' && GX.tab === 'tra' && r.duyet && ds.length ? '<button class="btn nho" id="gxsl">🔁 So lại ngay</button>' : ''}
    <div class="klloc">${loais.length > 1 ? loais.map((l) => `<button class="btn nho ${GX.loai === l ? 'p' : ''}" data-gl="${esc(l)}">${esc(l)} ${tabs.filter((x) => x.l === l).length}</button>`).join('') : ''}
      <select class="o" id="gxng" aria-label="Lọc theo ngày"><option value="">Mọi ngày</option>${ngays.map((d) => `<option value="${esc(d)}" ${d === GX.ngay ? 'selected' : ''}>${esc(ddmmJ(d))}</option>`).join('')}</select></div>
    ${ds.length > 1 && GX.tab !== 'xong' && (r.duyet || GX.nhom !== 'anh') ? `<label class="gxc gxall"><input type="checkbox" id="gxall"> Chọn cả ${ds.length} dòng</label>` : ''}
    ${ds.map((x) => gxDong(x, r)).join('') || `<div class="panel mut">${{ mo: 'Không có dòng nào chờ trả lời.', tra: 'Không có dòng nào chờ duyệt.', xong: 'Chưa có dòng nào đóng trong 30 ngày qua.' }[GX.tab]}</div>`}<div id="gxtb"></div>`;
  const thanh = () => { const n = GX.chon.size, a = $('#gxall'); if (a) { a.checked = n === ds.length; a.indeterminate = n > 0 && n < ds.length; }
    const c = [...GX.chon].map((k) => co.get(k)), mot = new Set(c.map((x) => x.lg || x.n)).size === 1 && c[0].n !== 'anh';
    $('#gxtb').innerHTML = n ? `<div class="gxbar"><b>${n} dòng</b>${r.duyet && c.every((x) => x.n === 'kho') ? '<button class="btn nho p" id="gxcc">Châm chước</button><button class="btn nho" id="gxh">Hỏi thêm</button><button class="btn nho" id="gxtl">Tính lỗi</button>' : r.duyet ? '<button class="btn nho p" id="gxd">Đóng dòng</button>' + (c.some((x) => x.n === 'anh') ? '' : '<button class="btn nho" id="gxh">Hỏi thêm</button>') : ''}${mot && !(r.duyet && c[0].n === 'kho') ? '<button class="btn nho" id="gxt">Giải trình chung</button>' : ''}</div>` : '';
    if ($('#gxcc')) { $('#gxcc').onclick = () => gxHopKho(c, 'Châm chước', ve); $('#gxtl').onclick = () => gxHopKho(c, 'Tính lỗi', ve); }
    if ($('#gxd')) $('#gxd').onclick = () => gxHopDong(c, ve); if ($('#gxh')) $('#gxh').onclick = () => gxHopHoi(c, ve); if ($('#gxt')) $('#gxt').onclick = () => gxHopTra(c, ve); };
  const bam = (s, f) => body.querySelectorAll(s).forEach((b) => (b.onclick = () => f(b)));
  bam('[data-gn1]', (b) => { GX.nhom = GX.nhom === b.dataset.gn1 ? '' : b.dataset.gn1; GX.loai = GX.ngay = ''; ve(); });
  bam('[data-gb]', (b) => { GX.tab = b.dataset.gb; ve(); }); bam('[data-gl]', (b) => { GX.loai = GX.loai === b.dataset.gl ? '' : b.dataset.gl; ve(); });
  $('#gxng').onchange = (e) => { GX.ngay = e.target.value; ve(); };
  body.querySelectorAll('[data-gc]').forEach((i) => (i.onchange = () => { const k = tim(i).k; if (i.checked) GX.chon.add(k); else GX.chon.delete(k); thanh(); }));
  if ($('#gxall')) $('#gxall').onchange = (e) => { GX.chon.clear(); if (e.target.checked) ds.forEach((x) => GX.chon.add(x.k)); body.querySelectorAll('[data-gc]').forEach((i) => (i.checked = e.target.checked)); thanh(); };
  bam('[data-gcc]', (b) => gxHopKho([tim(b)], 'Châm chước', ve)); bam('[data-gtl]', (b) => gxHopKho([tim(b)], 'Tính lỗi', ve)); bam('[data-gm]', (b) => { b.disabled = true; gxGui([tim(b)], { viec: 'mo' }, ve).then((ok) => { if (!ok && b.isConnected) b.disabled = false; }); });
  if ($('#gxsl')) $('#gxsl').onclick = (e) => { e.target.disabled = true; e.target.textContent = 'Đang so lại…'; gxSoLai(ds, ve, true); };
  bam('[data-gd]', (b) => gxHopDong([tim(b)], ve)); bam('[data-gh]', (b) => gxHopHoi([tim(b)], ve)); bam('[data-gt]', (b) => gxHopTra([tim(b)], ve)); bam('[data-gn]', (b) => gxHopNguoi(tim(b), ve)); thanh();
}
/** Gửi theo từng nhóm, mỗi lượt tối đa 100 dòng. Dòng nào máy chủ báo xong mới đổi trên màn. */
async function gxGui(ds, p, ve) {
  let n = 0, loi = '', chuaBao = false; const body = $('#body');
  for (const nhom of [...new Set(ds.map((x) => x.n))]) { const a = ds.filter((x) => x.n === nhom);
    for (let i = 0; i < a.length && !loi; i += 100) {
      const k = await api('gtr_ghi', { nhom, khoa: a.slice(i, i + 100).map((x) => x.k), ...p }); if (!k.ok) { loi = k.loi; break; }
      const m = k.moi; n += k.xong.length; chuaBao = chuaBao || k.chua_bao;
      a.filter((x) => k.xong.includes(x.k)).forEach((x) => { GX.chon.delete(x.k);
        if (p.viec === 'tra') Object.assign(x, { tt: 'tra', qua: false, ly: m.ly_do, gt: m.giai_trinh, gn: m.gt_nguoi, gl: 'vừa xong' }, m.anh_moi ? { am: m.anh_moi } : {}, m.ket_qua ? { tt: 'xong', kq: m.ket_qua, dn: m.dong_nguoi } : {}); if (p.viec === 'hoi') Object.assign(x, { tt: 'hoi', qua: false, hoi: m.hoi_them, hl: 'vừa xong', han: m.han });
        if (p.viec === 'dong') Object.assign(x, { tt: 'xong', qua: false, kq: m.ket_qua, dn: m.dong_nguoi }); if (p.viec === 'mo') Object.assign(x, { tt: 'tra', kq: '', dn: '', dk: 'mo' }); if (p.viec === 'tra' && x.n === 'kho') Object.assign(x, { sm: [], sl: '', dk: '' }); if (p.viec === 'nguoi') x.tn = m.trach_nhiem; });
      if (k.hong.length) loi = `${k.hong.length} dòng chưa đóng được vì Sheet vừa đổi. Mở lại mục này rồi thử tiếp.`;
    } }
  if (n && $('#body') === body && body.querySelector('#gxng')) ve();
  if (n) taiTB(true);
  if (loi) { bao(n ? `Xong ${n} dòng. ${loi}` : loi); return false; }
  bao(chuaBao ? 'Đã lưu, nhưng chưa gửi được thông báo.' : { tra: p.tep ? 'Đã bổ sung ảnh' : 'Đã gửi trả lời', hoi: 'Đã hỏi lại bộ phận', dong: `Đã đóng ${n} dòng`, nguoi: 'Đã đổi người', mo: 'Đã mở lại, nằm ở Chờ duyệt' }[p.viec]);
  if (p.viec === 'tra' && ds[0].n === 'kho') gxSoLai(ds, ve); return true;
}
/** Máy so lại các dòng kho đã trả lời, mỗi lượt tối đa 4 ngày. Lỗi thì lượt chạy 7h, 13h, 19h của máy chủ làm tiếp. */
async function gxSoLai(ds, ve, tay) {
  const body = $('#body'), ng = [...new Set(ds.map((x) => x.ng))], d = { het: 0, cham: 0, con: 0, chua: 0 }; let loi = '', thieu = '';
  for (let i = 0; i < ng.length && !loi; i += 4) {
    const a = ds.filter((x) => ng.slice(i, i + 4).includes(x.ng)), k = await api('gtr_lai', { khoa: a.map((x) => x.k) }); if (!k.ok) { loi = k.loi; break; } if (k.loi) thieu = 'Có ngày chưa đọc được sổ.';
    Object.keys(d).forEach((n) => (d[n] += k.dem[n])); const m = new Map(k.dong.map((x) => [x.k, x])); a.forEach((x) => { if (m.has(x.k)) Object.assign(x, m.get(x.k)); });
  }
  loi = loi || thieu; if ($('#body') === body && body.querySelector('#gxng')) ve(); taiTB(true); const n = d.het + d.cham + d.con + d.chua;
  if (n) bao(`Máy so lại ${n} dòng: ${[d.het && d.het + ' đã khớp', d.cham && d.cham + ' châm chước', d.con && d.con + ' còn lệch', d.chua && d.chua + ' chưa có sổ kho'].filter(Boolean).join(', ')}.${loi ? ' ' + loi : ''}`); else if (loi || tay) bao(loi || 'Không có dòng nào cần so lại.');
}
const gxDau = (ds) => (ds.length === 1 ? `<p><b>${esc(gxTen(ds[0]))}</b><br><span class="mut">${esc(ddmmJ(ds[0].ng))} · ${ds[0].so.map(([a, b]) => esc(a + ' ' + b)).join(' · ') || esc(ds[0].l)}</span></p>` : `<p class="mut">Áp cho ${ds.length} dòng đang chọn.</p>`);
/** nut: id nút gửi. lam() trả true khi xong → đóng hộp. */
function gxNut(nut, lam) { const b = $(nut); b.onclick = async () => { b.disabled = true; let ok = false; try { ok = await lam(); } finally { if (b.isConnected) { b.disabled = false; if (ok) dongHop(); } } }; }
function gxHopDong(ds, ve) {
  const chua = ds.filter((x) => gxTab(x) === 'mo').length;
  hop(`<h3>Đóng ${ds.length} dòng</h3>${gxDau(ds)}${chua ? `<p class="bad">${chua} dòng chưa có trả lời của bộ phận.</p>` : ''}<p class="mut">"Đã sửa": số đã được sửa hoặc đã rõ. "Không phải lỗi": bỏ khỏi danh sách lệch.</p>
    <div class="hang" style="flex-wrap:wrap"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn" id="gxk">Không phải lỗi</button><button class="btn p" id="gxs">Đã sửa</button></div>`);
  [['#gxs', 'Đã sửa'], ['#gxk', 'Không phải lỗi']].forEach(([i, v]) => gxNut(i, () => gxGui(ds, { viec: 'dong', ket_qua: v }, ve)));
}
function gxHopKho(ds, kq, ve) {
  const chua = ds.filter((x) => gxTab(x) === 'mo').length, cc = kq === 'Châm chước', kl = ds.some((x) => x.l === 'Kho lệch'), khac = ds.some((x) => x.l !== 'Kho lệch');
  hop(`<h3>${kq} ${ds.length} dòng</h3>${gxDau(ds)}${chua ? `<p class="bad">${chua} dòng kho chưa trả lời.</p>` : ''}<p class="mut">${cc ? 'Đóng dòng, không trừ tiền. Số lệch vẫn được cộng vào bảng châm chước theo người.' : [khac ? 'Tạo khoản trừ lệch kho cho người liên quan, chờ anh duyệt ở mục Thưởng / trừ.' : '', kl ? 'Dòng Kho lệch: khoản trừ có sẵn ở mục Thưởng / trừ được giữ nguyên.' : ''].filter(Boolean).join(' ')}</p>
    <div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="gxok">${kq}</button></div>`);
  gxNut('#gxok', () => gxGui(ds, { viec: 'dong', ket_qua: kq }, ve));
}
function gxHopHoi(ds, ve) {
  hop(`<h3>Hỏi thêm</h3>${gxDau(ds)}<textarea class="o" id="gxv" rows="3" maxlength="500" placeholder="Cần bộ phận nói rõ điều gì?" aria-label="Nội dung hỏi thêm"></textarea><p class="mut">Bộ phận nhận thông báo, có thêm 2 ngày để trả lời.</p><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="gxok">Gửi</button></div>`);
  gxNut('#gxok', () => { const v = $('#gxv').value.trim(); if (v.length < 5) { bao('Ghi rõ cần hỏi gì (ít nhất 5 chữ).'); return false; } return gxGui(ds, { viec: 'hoi', noi_dung: v }, ve); });
}
function gxHopTra(ds, ve) {
  const x = ds[0], anh = x.n === 'anh', msk = Date.now().toString(36) + Math.random().toString(36).slice(2, 10), cu = ds.length === 1 && x.ly !== 'Đã gắn ảnh mới' ? x : {}; let tep = null;
  hop(`<h3>${anh ? 'Bổ sung ảnh hóa đơn' : 'Giải trình'}</h3>${gxDau(ds)}
    ${anh ? '<label class="btn p" id="gxchon">📷 Chọn ảnh phiếu<input type="file" accept="image/*" id="gxf" hidden></label><div class="mut" id="gxft" style="margin:6px 0">Ảnh cũ vẫn giữ nguyên.</div>' : `
    <label>Lý do<select class="o" id="gxl"><option value="">Chọn lý do</option>${GX.r.ly[x.lg || x.n].map((l) => `<option ${l === cu.ly ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label>Nói rõ thêm<textarea class="o" id="gxv" rows="3" maxlength="500" placeholder="Chuyện gì đã xảy ra?">${esc(cu.gt || '')}</textarea></label>`}<div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="gxok">Gửi</button></div>`);
  if (anh) $('#gxf').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; tep = null;
    try { const t = await docTep(f); if (!/^image\/(jpeg|png|webp)$/.test(t.mime)) throw new Error('Chọn ảnh JPG hoặc PNG.'); const xau = await kiemAnh(t); if (xau && !confirm(`${NHAC_ANH[xau]}. Bấm "Hủy" để chọn ảnh khác, "OK" để vẫn dùng ảnh này.`)) { e.target.value = ''; return; } tep = t; if ($('#gxft')) $('#gxft').innerHTML = `✅ Đã chọn ${esc(f.name)}. Bấm Gửi.`; }
    catch (er) { bao(er.message || 'Không đọc được ảnh'); } };
  gxNut('#gxok', () => { if (anh && !tep) { bao('Chọn ảnh phiếu.'); return false; } const l = anh ? '' : $('#gxl').value, v = anh ? '' : $('#gxv').value.trim();
    if (!tep) { if (!l) { bao('Chọn lý do.'); return false; } if (v.length < 5) { bao('Nói rõ thêm (ít nhất 5 chữ).'); return false; } } else bao('Đang gửi ảnh…');
    return gxGui(ds, { viec: 'tra', ly_do: l, noi_dung: v, ...(tep ? { tep, ma_su_kien: msk } : {}) }, ve); });
}
async function gxHopNguoi(x, ve) {
  await dsChon(); hop(`<h3>Người liên quan</h3>${gxDau([x])}<select class="o" id="gxv" aria-label="Người liên quan">${((DS_CHON && DS_CHON.nguoi) || []).map((n) => `<option ${n === x.tn ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="gxok">Lưu</button></div>`);
  gxNut('#gxok', () => gxGui([x], { viec: 'nguoi', noi_dung: $('#gxv').value }, ve));
}
/* ---------- NỘP TIỀN CUỐI NGÀY (V-261223-19): người giao khai, thủ quỹ nhận. Chưa mở cho nhân viên: máy chủ chỉ trả cho Giám đốc ---------- */
const NT_S = { ngay: '', nv: '', r: null, f: null };
const ntSo = (s) => Number(String(s == null ? '' : s).replace(/\D/g, '')) || 0;
const ntTT = (k) => ({ khong: ['s4', 'Không có tiền'], chua: k.tre ? ['s3', 'Quá hạn, chưa nộp'] : ['s4', 'Chưa nộp'], cho: ['s2', 'Chờ nhận'], khop: ['s1', 'Khớp'], lech: ['s3', `${k.lech < 0 ? 'Thiếu' : 'Thừa'} ${soVN(Math.abs(k.lech))}`] }[k.tt]);
const ntNhan = (k) => { const t = ntTT(k); return `<span class="st ${t[0]}">${t[1]}</span>`; };
const NT_K = { tm: 'Tiền mặt', ck: 'Khách chuyển khoản', chua: 'Thật ra chưa thu' };
async function manNopTien(body, giu) {
  if (!NT_S.ngay) { const d = new Date(Date.now() + 7 * 3600e3); if (d.getUTCHours() < 15) d.setUTCDate(d.getUTCDate() - (d.getUTCDay() === 1 ? 2 : 1)); NT_S.ngay = d.toISOString().slice(0, 10); }
  const ngay = NT_S.ngay; if (!giu) { body.innerHTML = qtDau() + '<div class="panel"><div class="tai">Đang cộng đơn trả ngay…</div></div>'; qtNoi(body); }
  const r = await api('nt_xem', { ngay }); if ($('#body') !== body || NT_S.ngay !== ngay || (S.toi.quy_tm && QT_S.man !== 'nop')) return;
  if (!r.ok) { body.innerHTML = `${qtDau()}<div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="ntlai">Thử lại</button></div>`; qtNoi(body); $('#ntlai').onclick = () => manNopTien(body); return; }
  NT_S.r = r; NT_S.f = null; if (!r.het) NT_S.nv = r.ds[0].id; veNopTien(body);
}
function ntDau(r) { return `${qtDau()}${ktMoQuyO(r.mo)}<div class="klloc"><input class="o" type="date" id="ntd" aria-label="Ngày giao" value="${r.ngay}" min="${r.dau}" max="${r.nay}">`; }
function veNopTien(body) {
  const r = NT_S.r, k = NT_S.nv ? r.ds.find((x) => x.id === NT_S.nv) : null; if (NT_S.nv && !k) NT_S.nv = '';
  if (k) return veNopMot(body, k);
  const ds = r.ds, T = ds.reduce((a, x) => a + x.phai, 0), xong = ds.filter((x) => x.tt === 'khop').length, co = ds.filter((x) => x.tt !== 'khong').length;
  body.innerHTML = `${ntDau(r)}</div>
    <div class="panel"><div class="mut">Phải nộp ngày giao ${ddmmJ(r.ngay)}</div><div class="sllto">${soVN(T)} đ</div><div class="mut">${co ? `${xong}/${co} người đã khớp tiền` : 'Ngày này không có đơn trả ngay.'}</div></div>
    ${ds.length ? `<div class="panel ntds">${ds.map((x) => `<button class="ntn" data-nv="${esc(x.id)}"><span><b>${esc(x.ten)}</b><span class="mut">${x.hd.length} đơn trả ngay${x.dl.length ? ` · ${x.dl.length} đơn lẻ` : ''}${x.doi.length ? ' · đơn sửa sau khi nộp' : ''}${x.phan.length ? ` · ${x.phan.length} phiếu thu một phần` : ''}</span></span><span class="ntp"><b>${soVN(x.phai)}</b>${ntNhan(x)}</span></button>`).join('')}</div>` : ''}
    <p class="mut">Hạn nộp trước ${esc(r.han)} sáng hôm sau, vẫn tính cho ngày giao. Chuyển khoản là số người giao khai, chưa khớp sao kê.</p>`;
  qtNoi(body); $('#ntd').onchange = (e) => { if (!e.target.value) return; NT_S.ngay = e.target.value; manNopTien(body); };
  body.querySelectorAll('[data-nv]').forEach((b) => (b.onclick = () => { NT_S.nv = b.dataset.nv; NT_S.f = null; veNopTien(body); window.scrollTo(0, 0); }));
}
function ntForm(k) { // số đang nhập; mở lại lượt đã nộp thì lấy số cũ
  const b = k.ban, f = { msk: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), kieu: {}, no: [], ck: 0, tm: null, ly: '', anh: [], coAnh: b ? b.anh : 0 };
  if (b) { b.ct.forEach((x) => { if (x.l === 'hd') f.kieu[x.id] = x.kieu; if (x.l === 'no') f.no.push({ ch: x.ch, tien: x.tien, kieu: x.kieu }); }); f.ck = b.ck; f.tm = b.tm; f.ly = b.ly || ''; }
  return f;
}
function ntCong(k, f) {
  const t = { tm: 0, ck: 0, chua: 0 }; k.hd.forEach((x) => (t[f.kieu[x.id] || 'tm'] += x.tien)); k.dl.forEach((x) => (t[x.kieu] += x.tien)); f.no.forEach((x) => (t[x.kieu] += x.tien || 0));
  const tm = f.tm === null ? Math.max(0, t.tm - f.ck) : f.tm; return { ...t, phai: t.tm + t.ck + t.chua, nop: tm, chenh: tm + f.ck - t.tm };
}
function veNopMot(body, k) {
  const r = NT_S.r, b = k.ban, khoa = S.toi.xem_thay, sua = !khoa && k.nop && (!b || (NT_S.f && b.tt !== 'da_nhan')) && (k.hd.length || k.dl.length || NT_S.f);
  if (sua && !NT_S.f) NT_S.f = ntForm(k); const f = NT_S.f;
  const dong = (x, phai) => `<div class="nti"><span><b>${esc(x.ch)}</b>${sllAnh(x.anh)}${phai}</span><b>${soVN(x.tien)}</b></div>`, dl = k.dl.map((x) => dong(x, `<span class="mut">${x.kieu === 'ck' ? 'Khách chuyển khoản' : 'Tiền mặt'}</span>`)).join('');
  let trong;
  if (sua) trong = `<div class="panel">${k.hd.map((x) => dong(x, `<select class="o ntk" data-k="${esc(x.id)}" aria-label="Cách thu ${esc(x.ch)}">${Object.keys(NT_K).map((y) => `<option value="${y}" ${(f.kieu[x.id] || 'tm') === y ? 'selected' : ''}>${NT_K[y]}</option>`).join('')}</select>`)).join('')}${dl}
      ${f.no.map((x, i) => `<div class="ntno"><label for="nc${i}">Nợ cũ của cửa hàng *</label><input class="o" id="nc${i}" data-no="${i}" data-c="ch" maxlength="80" value="${esc(x.ch)}"><div class="ntho"><input class="o" inputmode="numeric" data-no="${i}" data-c="tien" aria-label="Số tiền nợ cũ" placeholder="Số tiền *" value="${x.tien ? soVN(x.tien) : ''}"><select class="o" data-no="${i}" data-c="kieu" aria-label="Cách thu nợ cũ"><option value="tm">Tiền mặt</option><option value="ck" ${x.kieu === 'ck' ? 'selected' : ''}>Khách chuyển khoản</option></select><button class="btn nho" data-bo="${i}" aria-label="Bỏ dòng nợ cũ">✕</button></div></div>`).join('')}
      <button class="btn nho" id="ntthem">+ Thu nợ cũ</button></div>
    <div class="panel"><label for="ntck">Mình chuyển khoản vào công ty (đ)</label><input class="o" id="ntck" inputmode="numeric" value="${f.ck ? soVN(f.ck) : ''}" placeholder="0">
      <label for="nttm">Nộp tiền mặt (đ)</label><input class="o" id="nttm" inputmode="numeric" value="${soVN(ntCong(k, f).nop)}">
      <label>Ảnh chuyển khoản</label><div class="ntho"><button class="btn nho" id="ntanh">Chọn ảnh</button><span class="mut" id="ntsa"></span></div><input type="file" id="ntf" accept="image/*" multiple hidden>
      <div id="ntke" class="ntke"></div><div id="ntly" hidden><label for="ntl">Lý do chênh *</label><textarea class="o" id="ntl" rows="2" maxlength="300">${esc(f.ly)}</textarea></div>
      <div class="loi" id="ntloi"></div><button class="btn p" id="ntgui" style="width:100%;margin-top:10px">${b ? 'Nộp lại' : 'Nộp tiền'}</button></div>`;
  else trong = `${b ? `<div class="panel">${b.ct.map((x) => dong({ ...x, ch: (x.l === 'no' ? 'Nợ cũ · ' : '') + x.ch }, `<span class="mut">${NT_K[x.kieu]}</span>`)).join('')}</div>
    <div class="panel"><div class="nti"><span>Nộp tiền mặt</span><b>${soVN(b.tm)}</b></div><div class="nti"><span>Người giao chuyển khoản</span><b>${soVN(b.ck)}</b></div><div class="nti"><span>Khách chuyển khoản công ty</span><b>${soVN(b.kh)}</b></div>
      ${b.chua ? `<div class="nti"><span class="bad">Khai thật ra chưa thu</span><b>${soVN(b.chua)}</b></div>` : ''}${b.ly ? `<p>Lý do: ${esc(b.ly)}</p>` : ''}<div class="mut">${esc(b.boi)} nộp ${esc(String(b.luc).replace('T', ' ').slice(0, 16))}${b.anh ? ` · <button class="ttten" id="ntxa">Xem ${b.anh} ảnh</button>` : ''}</div>
      ${b.tt === 'da_nhan' ? `<div class="ntke"><b>Đã nhận</b> tiền mặt ${soVN(b.ntm)} · chuyển khoản ${soVN(b.nck)}${b.nly ? `<br>Lý do: ${esc(b.nly)}` : ''}<br><span class="mut">${esc(b.nboi)} nhận ${esc(String(b.nluc).replace('T', ' ').slice(0, 16))}</span></div>` : ''}
      ${khoa ? '' : `<div class="ntnut">${k.nhan ? (b.tt === 'da_nhan' ? '<button class="btn nho" data-v="nhan">Sửa số đã nhận</button>' : '<button class="btn p" data-v="dung">Nhận đúng</button><button class="btn" data-v="nhan">Nhận khác số</button>') : ''}${k.nop && b.tt !== 'da_nhan' ? '<button class="btn" data-v="lai">Nộp lại</button>' : ''}${S.toi.vai === 'chu' ? '<button class="btn" data-v="huy">Hủy lượt nộp</button>' : ''}</div>`}</div>
    ${b.nk.length > 1 ? `<details class="panel"><summary><b>Nhật ký</b></summary>${b.nk.slice().reverse().map((x) => `<div class="nti"><span>${esc(x.ai)} ${esc(x.viec)}<span class="mut">${esc(String(x.luc).replace('T', ' ').slice(0, 16))}${x.ly ? ' · ' + esc(x.ly) : ''}</span></span><span>${x.tm == null ? '' : soVN(x.tm + x.ck)}</span></div>`).join('')}</details>` : ''}`
    : `<div class="panel">${k.hd.map((x) => dong(x, '')).join('') + dl || '<div class="mut">Không có đơn trả ngay trong ngày này.</div>'}</div>${k.nop && !khoa ? '<button class="btn" id="ntmo">Nộp nợ cũ thu được</button>' : ''}`}`;
  body.innerHTML = `${ntDau(r)}${r.het ? '<button class="btn" id="ntve">Mọi người</button>' : ''}</div>
    <div class="panel"><div class="nti"><span><b>${esc(k.ten)}</b><span class="mut">Phải nộp ngày ${ddmmJ(r.ngay)}</span></span>${ntNhan(k)}</div><div class="sllto" id="ntphai">${soVN(sua ? ntCong(k, f).phai : k.phai)} đ</div>
      ${k.doi.length ? `<div class="ttph"><b>Đơn sửa sau khi nộp</b>${k.doi.map((x) => `<br>${esc(x.ch)}: ${soVN(x.cu)} → ${soVN(x.moi)}`).join('')}</div>` : ''}${k.phan.length ? `<p class="mut">Phiếu thu một phần chưa cộng ở đây: ${k.phan.map((x) => esc(x.ch)).join(', ')}. Bấm "+ Thu nợ cũ" để ghi số đã thu.</p>` : ''}</div>${trong}`;
  qtNoi(body); $('#ntd').onchange = (e) => { if (!e.target.value) return; NT_S.ngay = e.target.value; manNopTien(body); };
  if ($('#ntve')) $('#ntve').onclick = () => { NT_S.nv = ''; NT_S.f = null; veNopTien(body); };
  if ($('#ntmo')) $('#ntmo').onclick = () => { NT_S.f = ntForm(k); NT_S.f.no.push({ ch: '', tien: 0, kieu: 'tm' }); veNopMot(body, k); };
  if ($('#ntxa')) $('#ntxa').onclick = () => ntXemAnh('nt_anh', { ngay: r.ngay, nv_id: k.id }, 'Ảnh chuyển khoản');
  body.querySelectorAll('[data-v]').forEach((x) => (x.onclick = () => { if (x.dataset.v === 'lai') { NT_S.f = ntForm(k); return veNopMot(body, k); } ntHopNhan(body, k, x.dataset.v); }));
  if (!sua) return;
  const tinh = () => { const c = ntCong(k, f), e = $('#ntke'); $('#ntphai').textContent = soVN(c.phai) + ' đ'; if (f.tm === null) $('#nttm').value = soVN(c.nop);
    e.innerHTML = `Phải đưa công ty: <b>${soVN(c.tm)}</b>${c.ck ? ` · khách đã chuyển ${soVN(c.ck)}` : ''}${c.chua ? ` · chưa thu ${soVN(c.chua)}` : ''}<br>${c.chenh ? `<span class="bad">Đang ${c.chenh < 0 ? 'thiếu' : 'thừa'} ${soVN(Math.abs(c.chenh))} đ</span>` : '<span class="ttc">Đủ tiền</span>'}`; $('#ntly').hidden = !c.chenh;
    $('#ntsa').textContent = f.anh.length ? `${f.anh.length} ảnh` : f.coAnh ? `đang có ${f.coAnh} ảnh` : f.ck ? 'bắt buộc khi có chuyển khoản' : 'không bắt buộc'; };
  const tien = (o, fn) => { o.oninput = () => { fn(ntSo(o.value), o.value.trim()); tinh(); }; o.onblur = () => { if (o.value.trim()) o.value = soVN(ntSo(o.value)); }; };
  body.querySelectorAll('.ntk').forEach((o) => (o.onchange = () => { f.kieu[o.dataset.k] = o.value; tinh(); }));
  body.querySelectorAll('[data-no]').forEach((o) => { const x = f.no[o.dataset.no], c = o.dataset.c; if (c === 'tien') tien(o, (n) => (x.tien = n)); else o.oninput = () => { x[c] = o.value; tinh(); }; });
  body.querySelectorAll('[data-bo]').forEach((o) => (o.onclick = () => { f.no.splice(o.dataset.bo, 1); if (!f.no.length && !k.hd.length && !k.dl.length) NT_S.f = null; veNopMot(body, k); }));
  $('#ntthem').onclick = () => { f.no.push({ ch: '', tien: 0, kieu: 'tm' }); veNopMot(body, k); $(`#nc${f.no.length - 1}`).focus(); };
  tien($('#ntck'), (n) => (f.ck = n)); tien($('#nttm'), (n, s) => (f.tm = s ? n : null)); $('#ntl').oninput = () => (f.ly = $('#ntl').value);
  $('#ntanh').onclick = () => $('#ntf').click();
  $('#ntf').onchange = async (e) => { const fs = [...e.target.files].slice(0, 3); $('#ntsa').textContent = 'Đang đọc ảnh…'; const a = []; for (const x of fs) { const d = await nhoAnh(x, 480); if (d && d.length <= 48000) a.push(d); } f.anh = a; if (!$('#ntsa') || NT_S.f !== f) return; tinh(); if (a.length < fs.length) $('#ntloi').textContent = 'Có ảnh không đọc được, chọn ảnh khác.'; };
  $('#ntgui').onclick = async () => { const L = (s) => ($('#ntloi').textContent = s), c = ntCong(k, f), nut = $('#ntgui');
    if (f.no.some((x) => !x.ch.trim() || !x.tien)) return L('Nợ cũ: ghi cửa hàng và số tiền.'); if (c.chenh && f.ly.trim().length < 5) return L('Ghi lý do chênh (từ 5 chữ).'); if (f.ck && !f.anh.length && !f.coAnh) return L('Thêm ảnh chuyển khoản.');
    nut.disabled = true; L('Đang ghi…'); const g = await api('nt_nop', { ngay: r.ngay, nv_id: k.id, ma_su_kien: f.msk, phai_don: k.hd.concat(k.dl).reduce((a, x) => a + x.tien, 0), kieu: f.kieu, no: f.no, tm: c.nop, ck: f.ck, ly_do: c.chenh ? f.ly.trim() : '', anh: f.anh });
    if (!nut.isConnected) { if (!g.ok) bao(g.loi); return; } if (!g.ok) { nut.disabled = false; return L(g.loi); }
    bao('Đã nộp, chờ nhận'); NT_S.f = null; manNopTien(body, true); };
  tinh();
}
async function ntXemAnh(goi, d, ten) {
  hop('<div class="tai">Đang tải ảnh…</div>'); const h = $('#hop').firstElementChild, a = await api(goi, d); if (!h.isConnected) return;
  hop(`<h3>${ten}</h3>${a.ok ? a.anh.filter((x) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x)).map((x) => `<img src="${x}" alt="${ten}" style="width:100%;border-radius:8px;margin-top:8px">`).join('') || '<p class="mut">Không có ảnh.</p>' : `<p class="bad">${esc(a.loi)}</p>`}<div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
}
function ntHopNhan(body, k, viec) {
  const r = NT_S.r, b = k.ban, ck = b.ck + b.kh, huy = viec === 'huy', dung = viec === 'dung', sua = b.tt === 'da_nhan';
  hop(`<h3>${huy ? 'Hủy lượt nộp' : dung ? 'Nhận đúng số' : sua ? 'Sửa số đã nhận' : 'Nhận khác số'}</h3><p>${esc(k.ten)} · ngày ${ddmmJ(r.ngay)}</p>
    ${huy ? '<p class="mut">Dùng khi nhập thử hoặc nhầm. Người giao phải nộp lại từ đầu, nhật ký vẫn giữ.</p>' : dung ? `<div class="nti"><span>Tiền mặt đã đếm</span><b>${soVN(b.tm)}</b></div><div class="nti"><span>Chuyển khoản đã khai</span><b>${soVN(ck)}</b></div>` : `<label for="ntn1">Tiền mặt thực nhận (đ) *</label><input class="o" id="ntn1" inputmode="numeric" value="${soVN(sua ? b.ntm : b.tm)}"><label for="ntn2">Chuyển khoản (đ) *</label><input class="o" id="ntn2" inputmode="numeric" value="${soVN(sua ? b.nck : ck)}">`}
    ${dung ? '' : '<label for="ntn3">Lý do *</label><textarea class="o" id="ntn3" rows="2" maxlength="300"></textarea>'}<div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">${huy ? 'Hủy lượt này' : 'Xác nhận'}</button></div>`);
  $('#hok').onclick = async (e) => { const nut = e.target, L = (s) => ($('#hl').textContent = s), ly = dung ? '' : $('#ntn3').value.trim(); if (!dung && ly.length < 5) return L('Ghi lý do (từ 5 chữ).');
    if (!dung && !huy && (!$('#ntn1').value.trim() || !$('#ntn2').value.trim())) return L('Nhập đủ hai số, không có thì ghi 0.');
    nut.disabled = true; L('Đang ghi…'); const g = await (huy ? api('nt_huy', { ngay: r.ngay, nv_id: k.id, ly_do: ly }) : api('nt_nhan', { ngay: r.ngay, nv_id: k.id, nop_luc: b.luc, nhan_luc: b.nluc, tm: dung ? b.tm : ntSo($('#ntn1').value), ck: dung ? ck : ntSo($('#ntn2').value), ly_do: ly }));
    if (!nut.isConnected) { if (!g.ok) bao(g.loi); return; } if (!g.ok) { nut.disabled = false; return L(g.loi); }
    dongHop(); bao(huy ? 'Đã hủy lượt nộp' : 'Đã nhận'); NT_S.f = null; if ($('#body') === body) manNopTien(body, true); };
}
/** Ô Tiền trong Chốt ngày: tải riêng để không làm chậm các ô khác. */
const NT_O = {};
async function ntOTien(o, ngay) {
  if (!o || !S.toi.nop_tien || S.toi.nop_tien !== 'het') return; const c = NT_O[ngay];
  if (!c || Date.now() - c.t > 30000) NT_O[ngay] = { t: Date.now(), p: api('nt_xem', { ngay }) }; o.innerHTML = '<div class="mut">Tiền: đang cộng…</div>';
  const r = await NT_O[ngay].p; if (!r.ok) delete NT_O[ngay]; if (!o.isConnected) return; if (!r.ok) { o.innerHTML = `<div class="mut">Tiền: ${esc(r.loi)}</div>`; return; }
  if (r.sq) return sqVeO(o, ngay, r);
  const ds = r.ds.filter((x) => x.tt !== 'khong'), du = ds.every((x) => x.tt === 'khop');
  o.innerHTML = `<div class="nti"><b>Tiền nộp về</b>${ds.length ? `<span class="st ${du ? 's1' : 's2'}">${du ? 'Khớp hết' : `${ds.filter((x) => x.tt === 'khop').length}/${ds.length} khớp`}</span>` : '<span class="mut">không có đơn trả ngay</span>'}</div>${ds.map((x) => `<button class="ntn" data-nv="${esc(x.id)}"><span>${esc(x.ten)}</span><span class="ntp"><b>${soVN(x.phai)}</b>${ntNhan(x)}</span></button>`).join('')}${r.mo ? '' : '<div class="mut">Đang chạy thử, chỉ anh thấy, chưa tính vào kết luận trọn vẹn.</div>'}`;
  o.querySelectorAll('[data-nv]').forEach((b) => (b.onclick = () => { NT_S.ngay = ngay; NT_S.nv = b.dataset.nv; QT_S.man = 'nop'; diMan('nop_tien'); }));
}

/* ---------- ẢNH SỔ QUỸ trong ô Tiền (V-261223-28): anh gửi ảnh, lịch tối đọc, so với Phải nộp. Chỉ Giám đốc ---------- */
const SQ_TT = { cho: ['s2', 'Chờ đọc ảnh'], loi: ['s3', 'Ảnh không đọc được'], khong: ['s4', 'Sổ chưa có ngày này'], nghi: ['s2', 'Đọc chưa chắc'], khop: ['s1', 'Khớp'] };
const SQ_ANH = { cho_doc: ['s2', 'Chờ đọc'], da_doc: ['s1', 'Đã đọc'], khong_doc_duoc: ['s3', 'Không đọc được'] };
const sqLech = (n) => ['s3', `${n < 0 ? 'Thiếu' : 'Thừa'} ${soVN(Math.abs(n))}`];
function sqVeO(o, ngay, r) {
  const A = r.sq.anh, nhan = (x) => x.ban && x.ban.tt === 'da_nhan', coSo = (x) => x.sq.tien != null, khop = (x) => (coSo(x) || nhan(x)) && (!coSo(x) || x.sq.tt === 'khop') && (!nhan(x) || x.tt === 'khop');
  const ds = r.ds.filter((x) => x.tt !== 'khong' || x.sq.tien), n = ds.filter(khop).length, bang = A.length || r.sq.co;
  const dong = (x) => { if (!bang) return `<span>${esc(x.ten)}</span><span class="ntp"><b>${soVN(x.phai)}</b>${ntNhan(x)}</span>`;
    const t = !x.sq.tt ? ntTT(x) : x.sq.tt === 'lech' ? sqLech(x.sq.lech) : SQ_TT[x.sq.tt], nop = x.ban ? (nhan(x) ? x.ban.ntm + x.ban.nck : x.ban.tm + x.ban.ck + x.ban.kh) : null;
    const phu = [nop != null && nop !== x.sq.tien && `Nộp tiền ${nhan(x) ? 'đã nhận' : 'khai'} ${soVN(nop)}`, x.sq.ck && `có ${soVN(x.sq.ck)} chuyển khoản`, x.sq.gc && esc(x.sq.gc)].filter(Boolean).join(' · ');
    return `<span>${esc(x.ten)}</span><b>${soVN(x.phai)}</b><b>${coSo(x) ? soVN(x.sq.tien) : '…'}</b><span class="sqd"><span class="mut">${phu}</span><span class="st ${t[0]}">${t[1]}</span></span>`; };
  o.dataset.ngay = ngay; o.innerHTML = `<div class="nti"><b>Tiền nộp về</b>${ds.length ? `<span class="st ${n === ds.length ? 's1' : 's2'}">${n === ds.length ? 'Khớp hết' : `${n}/${ds.length} khớp`}</span>` : '<span class="mut">không có đơn trả ngay</span>'}</div>
    <div class="sqn">${S.toi.xem_thay ? '' : '<button class="btn nho" type="button" id="sqg">+ Gửi ảnh sổ quỹ</button>'}${A.length ? `<button class="ttten" type="button" id="sqx">${A.length} ảnh · gửi ${A[A.length - 1].luc.slice(0, 10) === ngay ? '' : ddmmJ(A[A.length - 1].luc.slice(0, 10)) + ' '}${A[A.length - 1].luc.slice(11, 16)}</button>` : ''}</div><div class="loi" id="sql" role="status"></div>
    ${bang && ds.length ? '<div class="sqh mut"><span>Người</span><span>Phải nộp</span><span>Sổ quỹ ghi</span></div>' : ''}${ds.map((x) => `<button class="ntn${bang ? ' sqr' : ''}" data-nv="${esc(x.id)}">${dong(x)}</button>`).join('')}${r.mo ? '' : '<div class="mut">Đang chạy thử, chỉ anh thấy, chưa tính vào kết luận trọn vẹn.</div>'}`;
  o.querySelectorAll('[data-nv]').forEach((b) => (b.onclick = () => { NT_S.ngay = ngay; NT_S.nv = b.dataset.nv; QT_S.man = 'nop'; diMan('nop_tien'); }));
  if ($('#sqx')) $('#sqx').onclick = () => sqXem(ngay, A); if (!$('#sqg')) return;
  $('#sqg').onclick = () => { const f = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true, hidden: true }); document.body.append(f); f.onchange = () => { f.remove(); sqGui(ngay, [...f.files]); }; f.oncancel = () => f.remove(); f.click(); }; // ô này tự vẽ lại khi sổ kho về, nên ô chọn ảnh nằm ngoài
}
const sqO = (ngay) => { const o = $('#cnTien'); return o && o.dataset.ngay === ngay ? o : null; };
const sqLai = (ngay) => { delete NT_O[ngay]; if (sqO(ngay)) ntOTien(sqO(ngay), ngay); };
async function sqGui(ngay, fs) {
  if (!fs.length) return; const L = (s) => { if (!sqO(ngay)) return; if ($('#sql')) $('#sql').textContent = s; if ($('#sqg')) $('#sqg').disabled = true; }; let xong = 0; const hong = [], xau = [];
  for (let i = 0; i < fs.length; i++) {
    L(`Đang gửi ảnh ${i + 1}/${fs.length}, đừng tắt màn…`); let t; try { t = await docTep(fs[i], 2400); if (!/^image\/(jpeg|png|webp)$/.test(t.mime)) throw 0; } catch (e) { hong.push(`Ảnh ${i + 1} không đọc được`); continue; }
    const x = await kiemAnh(t), d = { ngay, ma: 'SQ' + qtMsk(), tep: { mime: t.mime, b64: t.b64 } }; let g = await api('sq_gui', d); if (!g.ok && /^Không kết nối/.test(g.loi)) g = await api('sq_gui', d);
    if (g.ok) { xong++; if (x) xau.push(`Ảnh ${i + 1}: ${NHAC_ANH[x].toLowerCase()}`); } else hong.push(`Ảnh ${i + 1}: ${g.loi}`);
  }
  if (xong) bao(`Đã gửi ${xong} ảnh sổ quỹ`);
  if (hong.length || xau.length) hop(`<h3>${hong.length ? 'Có ảnh chưa gửi được' : 'Ảnh hơi khó đọc'}</h3>${hong.map((s) => `<p class="bad">${esc(s)}</p>`).join('')}${xau.map((s) => `<p>${esc(s)}, nên chụp lại rồi bỏ ảnh cũ.</p>`).join('')}<div class="hang"><button class="btn p" onclick="dongHop()">Đã hiểu</button></div>`);
  sqLai(ngay);
}
async function sqXem(ngay, A) {
  hop(`<h3>Ảnh sổ quỹ ngày ${ddmmJ(ngay)}</h3>${A.map((a, i) => `<div class="sqa" data-a="${i}"><div class="nti"><span>Ảnh ${i + 1}<span class="mut">gửi ${ddmmJ(a.luc.slice(0, 10))} ${a.luc.slice(11, 16)}${a.gc ? ' · ' + esc(a.gc) : ''}</span></span><span class="st ${(SQ_ANH[a.tt] || SQ_ANH.cho_doc)[0]}">${(SQ_ANH[a.tt] || SQ_ANH.cho_doc)[1]}</span></div><div data-h><div class="mut">Đang tải ảnh…</div></div><div class="ntnut"><button class="btn nho" type="button" data-to>Mở to</button>${S.toi.xem_thay ? '' : '<button class="btn nho" type="button" data-bo>Bỏ ảnh này</button>'}</div></div>`).join('')}<div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
  $('#hop').querySelectorAll('[data-a]').forEach((d) => { const a = A[d.dataset.a], b = d.querySelector('[data-bo]');
    d.querySelector('[data-to]').onclick = () => moTep(a.ma, 'sq_anh');
    if (b) b.onclick = async () => { if (!b.dataset.chac) { b.dataset.chac = 1; b.textContent = 'Bấm lần nữa để bỏ'; return; } b.disabled = true; const g = await api('sq_bo', { ma: a.ma }); if (!g.ok) { b.disabled = false; if ($('#hl')) $('#hl').textContent = g.loi; return; } bao('Đã bỏ ảnh'); if (d.isConnected) { d.remove(); if (!$('#hop').querySelector('[data-a]')) dongHop(); } sqLai(ngay); };
    api('sq_anh', { id: a.ma }).then((g) => { const h = d.querySelector('[data-h]'); if (h.isConnected) h.innerHTML = g.ok && /^image\/[a-z]+$/.test(g.mime) && /^[A-Za-z0-9+/=]+$/.test(g.b64) ? `<img src="data:${g.mime};base64,${g.b64}" alt="Ảnh sổ quỹ ${Number(d.dataset.a) + 1}" style="width:100%;border-radius:8px;margin-top:8px">` : `<p class="bad">${esc(g.loi || 'Ảnh không mở được.')}</p>`; }); });
}

/* ---------- QUỸ TIỀN MẶT (V-261223-21): thu tự vào từ Nộp tiền, ghi chi, thu khác, kiểm quỹ. Chỉ Giám đốc ---------- */
const QT_S = { man: '', ngay: '', r: null };
const qtDau = () => (S.toi.quy_tm ? `<h2 class="t">Quỹ tiền mặt</h2><div class="qttab"><button class="btn nho" data-qt="quy" aria-pressed="${QT_S.man !== 'nop'}">Thu chi</button><button class="btn nho" data-qt="nop" aria-pressed="${QT_S.man === 'nop'}">Nộp tiền</button></div>` : '<h2 class="t">Nộp tiền</h2>');
function qtNoi(body) { body.querySelectorAll('[data-qt]').forEach((b) => (b.onclick = () => { QT_S.man = b.dataset.qt; NT_S.nv = ''; manQuy(body); })); }
function manQuy(body) { return S.toi.quy_tm && QT_S.man !== 'nop' ? manThuChi(body) : manNopTien(body); }
async function manThuChi(body, giu) {
  const ngay = QT_S.ngay || homNay(); if (!giu) { body.innerHTML = qtDau() + '<div class="panel"><div class="tai">Đang cộng quỹ…</div></div>'; qtNoi(body); }
  const r = await api('qt_xem', { ngay }); if ($('#body') !== body || QT_S.man === 'nop' || (QT_S.ngay || homNay()) !== ngay || (!giu && !body.querySelector('.tai'))) return;
  if (!r.ok) { body.innerHTML = `${qtDau()}<div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="qtlai">Thử lại</button></div>`; qtNoi(body); $('#qtlai').onclick = () => manThuChi(body); return; }
  QT_S.r = r; veThuChi(body);
}
const qtTien = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + soVN(Math.abs(n));
const qtGio = (s) => String(s).slice(11, 16);
function qtTien_(e) { return e.l === 'dem' ? (e.lech == null ? soVN(e.tien) : e.lech ? `<span class="bad">${e.lech < 0 ? 'Thiếu' : 'Thừa'} ${soVN(Math.abs(e.lech))}</span>` : '<span class="ttc">Đủ</span>') : `<span class="${e.l === 'chi' ? 'bad' : 'ttc'}">${qtTien(e.l === 'chi' ? -e.tien : e.tien)}</span>`; }
function veThuChi(body) {
  const r = QT_S.r, T = r.tong, M = r.thang, moi = r.ton === null, d = (a, b) => `<div class="nti"><span>${a}</span><b>${b}</b></div>`;
  if (moi) body.innerHTML = `${qtDau()}<div class="panel"><b>Mở sổ quỹ Hà Nội</b><p class="mut">Đếm tiền trong két rồi nhập số đó. Tiền anh bấm nhận từ lúc này sẽ tự cộng vào quỹ.</p><button class="btn p" id="qtdem">Nhập số đầu kỳ</button></div>`;
  else body.innerHTML = `${qtDau()}<div class="panel"><div class="mut">Tiền mặt phải có lúc này</div><div class="sllto${r.ton < 0 ? ' bad' : ''}">${r.ton < 0 ? '−' : ''}${soVN(Math.abs(r.ton))} đ</div><div class="mut">Đếm két gần nhất ${ddmmJ(r.dem.luc.slice(0, 10))} lúc ${qtGio(r.dem.luc)}: ${soVN(r.dem.tien)}</div>
      <div class="ntnut"><button class="btn p" id="qtchi">+ Chi</button><button class="btn" id="qtthu">+ Thu khác</button><button class="btn" id="qtdem">Kiểm quỹ</button></div></div>
    <div class="klloc"><input class="o" type="date" id="qtd" aria-label="Ngày xem sổ" value="${r.ngay}" min="${r.tu}" max="${r.nay}"></div>
    <div class="panel">${T.moSo ? d('Số đầu kỳ', soVN(T.moSo)) : d('Đầu ngày', soVN(r.dau))}${d('Thu', T.thu ? qtTien(T.thu) : '0')}${d('Chi', T.chi ? qtTien(-T.chi) : '0')}${T.lech ? d('Lệch khi kiểm quỹ', qtTien(T.lech)) : ''}${d('Cuối ngày', soVN(r.cuoi))}</div>
    <div class="panel">${r.ds.map((e, i) => `<button class="ntn${e.huy ? ' qthuy' : ''}" data-i="${i}"><span><b>${esc(e.l === 'nop' ? 'Nhận tiền ' + e.ai : e.nd || e.muc)}</b><span class="mut">${esc(e.l === 'nop' ? 'Từ Nộp tiền · ' + e.nd.toLowerCase() + ' · ' + qtGio(e.luc) : [e.nd ? e.muc : '', e.ai, e.anh ? e.anh + ' ảnh' : '', e.k === e.luc ? qtGio(e.luc) : 'ghi bù ' + ddmmJ(e.luc.slice(0, 10))].filter(Boolean).join(' · '))}${e.huy ? ' · đã hủy' : e.ngoai ? ' · trước khi mở sổ, không cộng' : ''}</span></span><span class="ntp"><b>${qtTien_(e)}</b></span></button>`).join('') || '<div class="mut">Ngày này chưa có thu chi.</div>'}</div>
    <details class="panel"><summary><b>Cả tháng ${r.ngay.slice(5, 7)}/${r.ngay.slice(0, 4)}</b></summary>${d('Thu', soVN(M.thu))}${d('Chi', soVN(M.chi))}${M.chuyen_vao ? d('Rút ngân hàng, nhận từ quỹ khác', soVN(M.chuyen_vao)) : ''}${M.chuyen_ra ? d('Nộp ngân hàng, chuyển quỹ khác', soVN(M.chuyen_ra)) : ''}${M.lech ? d('Lệch khi kiểm quỹ', qtTien(M.lech)) : ''}${M.loai.length ? '<p class="mut" style="margin:12px 0 0">Chi theo loại</p>' + M.loai.map((x) => d(esc(x.muc), soVN(x.tien))).join('') : ''}</details>`;
  qtNoi(body); $('#qtdem').onclick = () => qtHopDem(body); if (moi) return;
  $('#qtchi').onclick = () => qtHopGhi(body, 'chi'); $('#qtthu').onclick = () => qtHopGhi(body, 'thu');
  $('#qtd').onchange = (e) => { if (e.target.value) { QT_S.ngay = e.target.value; manThuChi(body); } };
  body.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => qtHopXem(body, r.ds[b.dataset.i])));
}
const qtMsk = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function qtGui(nut, body, goi, d, xong) { // ghi rồi tải lại sổ; lỗi thì giữ nguyên phiếu đang nhập
  const L = (s) => { if ($('#hl')) $('#hl').textContent = s; }; nut.disabled = true; L('Đang ghi…'); const g = await api(goi, d);
  if (!nut.isConnected) { if (!g.ok) bao(g.loi); return g; } if (!g.ok) { nut.disabled = false; L(g.loi); return g; }
  dongHop(); bao(typeof xong === 'function' ? xong(g) : xong); if ($('#body') === body) manThuChi(body, true); return g;
}
function qtHopDem(body) {
  const r = QT_S.r, moi = r.ton === null, msk = qtMsk();
  hop(`<h3>${moi ? 'Số đầu kỳ' : 'Kiểm quỹ'}</h3>${moi ? '' : `<div class="nti"><span>Theo sổ</span><b>${soVN(r.ton)}</b></div>`}<label for="qd1">Đếm được trong két (đ) *</label><input class="o" id="qd1" inputmode="numeric"><div id="qdl" class="ntke" hidden></div><div id="qdb" hidden><label for="qd2">Lý do lệch *</label><textarea class="o" id="qd2" rows="2" maxlength="300"></textarea></div><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Ghi</button></div>`);
  const o = $('#qd1'), lech = () => (moi ? 0 : ntSo(o.value) - r.ton);
  o.oninput = () => { const l = lech(), co = !moi && !!o.value.trim(); $('#qdl').hidden = !co; $('#qdb').hidden = !co || !l; $('#qdl').innerHTML = l ? `<span class="bad">${l < 0 ? 'Thiếu' : 'Thừa'} ${soVN(Math.abs(l))} đ</span>` : '<span class="ttc">Đủ tiền</span>'; }; o.onblur = () => { if (o.value.trim()) o.value = soVN(ntSo(o.value)); };
  $('#hok').onclick = (e) => { if (!/\d/.test(o.value)) return ($('#hl').textContent = 'Nhập số đếm được, không có tiền thì ghi 0.'); const ly = $('#qd2').value.trim(); if (lech() && ly.length < 5) return ($('#hl').textContent = 'Ghi lý do lệch (từ 5 chữ).'); QT_S.ngay = ''; qtGui(e.target, body, 'qt_dem', { tien: ntSo(o.value), so: r.ton, ly_do: lech() ? ly : '', ma_su_kien: msk }, moi ? 'Đã mở sổ' : 'Đã ghi kiểm quỹ'); };
}
function qtHopGhi(body, loai, cu) {
  const r = QT_S.r, msk = qtMsk(), chi = loai === 'chi'; let anh = [], vuot = false;
  hop(`<h3>${cu ? 'Sửa phiếu' : chi ? 'Chi tiền mặt' : 'Thu khác'}</h3>${chi || cu ? '' : '<p class="mut">Tiền người giao nộp đã tự vào quỹ khi anh bấm nhận, không ghi lại ở đây.</p>'}
    <label for="qg1">Loại ${chi ? 'chi' : 'thu'} *</label><select class="o" id="qg1"><option value="">Chọn</option>${(chi ? r.chi : r.thu).map((x) => `<option ${cu && cu.muc === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
    <label for="qg2">Số tiền (đ) *</label><input class="o" id="qg2" inputmode="numeric" value="${cu ? soVN(cu.tien) : ''}">
    <div id="qga"><label for="qg3">Nhân viên *</label><select class="o" id="qg3"><option value="">Chọn</option>${r.nguoi.map((x) => `<option value="${esc(x.id)}" ${cu && cu.nv === x.id ? 'selected' : ''}>${esc(x.ten)}</option>`).join('')}</select></div>
    <div id="qgb"><label for="qg4">${chi ? 'Người nhận' : 'Người nộp'}</label><input class="o" id="qg4" maxlength="80" value="${cu && !cu.nv ? esc(cu.ai) : ''}"></div>
    <label for="qg5">Nội dung *</label><input class="o" id="qg5" maxlength="300" value="${cu ? esc(cu.nd) : ''}">
    ${cu ? '' : `<label for="qg6">Ngày</label><input class="o" type="date" id="qg6" value="${r.ngay}" min="${r.tu}" max="${r.nay}">`}
    <div class="ntho" style="margin-top:12px"><button class="btn nho" id="qg7">${cu && cu.anh ? 'Thay ảnh' : 'Chụp hóa đơn'}</button><span class="mut" id="qg8">${cu && cu.anh ? `đang có ${cu.anh} ảnh` : 'không bắt buộc'}</span></div><input type="file" id="qg9" accept="image/*" multiple hidden>
    ${cu ? '<label for="qg10">Lý do sửa *</label><textarea class="o" id="qg10" rows="2" maxlength="300"></textarea>' : ''}<div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">${cu ? 'Lưu sửa' : chi ? 'Ghi chi' : 'Ghi thu'}</button></div>`);
  const L = (s) => ($('#hl').textContent = s), nv = () => r.can_nv.includes($('#qg1').value), doi = () => { $('#qga').hidden = !nv(); $('#qgb').hidden = nv(); vuot = false; }; $('#qg1').onchange = doi; doi();
  $('#qg2').oninput = () => (vuot = false); $('#qg2').onblur = (e) => { if (e.target.value.trim()) e.target.value = soVN(ntSo(e.target.value)); };
  $('#qg7').onclick = () => $('#qg9').click();
  $('#qg9').onchange = async (e) => { const o = $('#qg8'), fs = [...e.target.files].slice(0, 3), a = []; o.textContent = 'Đang đọc ảnh…'; for (const x of fs) { const d = await nhoAnh(x, 480); if (d && d.length <= 48000) a.push(d); } anh = a; if (o.isConnected) o.textContent = a.length < fs.length ? 'Có ảnh không đọc được, chọn lại.' : `${a.length} ảnh`; };
  $('#hok').onclick = async (e) => { const d = { loai_phieu: loai, muc: $('#qg1').value, tien: ntSo($('#qg2').value), nv_id: nv() ? $('#qg3').value : '', nguoi: nv() ? '' : $('#qg4').value.trim(), noi_dung: $('#qg5').value.trim(), anh, ma_su_kien: msk, vuot };
    if (!d.muc) return L(`Chọn loại ${chi ? 'chi' : 'thu'}.`); if (!d.tien) return L('Nhập số tiền.'); if (nv() && !d.nv_id) return L('Chọn nhân viên.'); if (d.noi_dung.length < 3) return L('Ghi nội dung.');
    if (cu) { d.ma = cu.ma; d.ly_do = $('#qg10').value.trim(); if (d.ly_do.length < 5) return L('Ghi lý do sửa (từ 5 chữ).'); } else if (!(d.ngay = $('#qg6').value)) return L('Chọn ngày.');
    if (!cu) QT_S.ngay = d.ngay; const g = await qtGui(e.target, body, 'qt_ghi', d, (g) => (g.truoc ? 'Đã ghi. Khoản này trước lần đếm két nên tiền đang có không đổi' : 'Đã ghi')); if (g.vuot) vuot = true; };
}
function qtHopXem(body, e) {
  if (e.l === 'nop') { QT_S.man = 'nop'; NT_S.ngay = e.ng; NT_S.nv = e.nv; manNopTien(body); return window.scrollTo(0, 0); }
  const d = (a, b) => (b ? `<div class="nti"><span>${a}</span><b class="qtv">${b}</b></div>` : '');
  hop(`<h3>${esc(e.muc)}${e.huy ? ' (đã hủy)' : ''}</h3>${d('Số tiền', soVN(e.tien) + ' đ')}${e.l === 'dem' && e.so != null ? d('Theo sổ lúc đếm', soVN(e.so)) : ''}${d(e.l === 'chi' ? 'Người nhận' : 'Người nộp', esc(e.ai))}${d(e.l === 'dem' ? 'Lý do' : 'Nội dung', esc(e.nd))}${d('Ngày', ddmmJ(e.ngay))}${e.anh ? '<button class="btn nho" id="qxa" style="margin-top:10px">Xem ảnh</button>' : ''}
    <p class="mut" style="margin:12px 0 0">Nhật ký</p>${e.nk.slice().reverse().map((x) => `<div class="nti"><span>${esc(x.ai)} ${esc(x.viec)}<span class="mut">${esc(String(x.luc).replace('T', ' ').slice(0, 16))}${x.muc ? ' · ' + esc(x.muc) : ''}${x.nd ? ' · nội dung cũ: ' + esc(x.nd) : ''}${x.nguoi ? ' · người cũ: ' + esc(x.nguoi) : ''}${x.ly ? ' · ' + esc(x.ly) : ''}</span></span><span>${x.tien == null ? '' : (x.cu != null && x.cu !== x.tien ? soVN(x.cu) + ' → ' : '') + soVN(x.tien)}</span></div>`).join('')}
    ${e.huy ? '' : '<div id="qxh" hidden><label for="qxl">Lý do hủy *</label><textarea class="o" id="qxl" rows="2" maxlength="300"></textarea></div>'}<div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button>${e.huy ? '' : '<button class="btn" id="qx1">Hủy phiếu</button>'}${e.huy || e.l === 'dem' ? '' : '<button class="btn p" id="qx2">Sửa</button>'}</div>`);
  if ($('#qxa')) $('#qxa').onclick = () => ntXemAnh('qt_anh', { ma: e.ma }, 'Ảnh hóa đơn'); if ($('#qx2')) $('#qx2').onclick = () => qtHopGhi(body, e.l, e);
  if ($('#qx1')) $('#qx1').onclick = (v) => { const h = $('#qxh'); if (h.hidden) { h.hidden = false; $('#qx1').textContent = 'Hủy phiếu này'; $('#qxl').focus(); return; } const ly = $('#qxl').value.trim(); if (ly.length < 5) return ($('#hl').textContent = 'Ghi lý do hủy (từ 5 chữ).'); qtGui(v.target, body, 'qt_huy', { ma: e.ma, ly_do: ly }, 'Đã hủy phiếu'); };
}

/* ---------- THƯỞNG / TRỪ THƯỞNG (V-261223-16): app tự tìm lỗi còn tồn tại, nhân viên phản hồi, quản lý khối duyệt. Trước ngày áp dụng chỉ nhắc ---------- */
const TT_S = { thang: '', nv: '', loc: 'cho', r: null };
const ttTien = (t) => `${t > 0 ? '+' : t < 0 ? '−' : ''}${soVN(Math.abs(t))} đ`;
const TT_TT = { nhac: ['s4', 'Nhắc, chưa trừ'], cho: ['s2', 'Chờ duyệt'], duyet: ['s1', 'Đã duyệt'], bo: ['s4', 'Đã bỏ'] };
async function manThuongTru(body) {
  TT_S.thang = TT_S.thang || homNay().slice(0, 7); const th = TT_S.thang;
  body.innerHTML = '<h2 class="t">Thưởng / trừ</h2><div class="panel"><div class="tai">Đang tải…</div></div>';
  await apiDem('tt_xem', { thang: th }, (r) => { if ($('#body') !== body || TT_S.thang !== th) return;
    if (!r.ok) { body.innerHTML = `<h2 class="t">Thưởng / trừ</h2><div class="panel bad">${esc(r.loi)}</div>`; return; }
    TT_S.r = r; veThuongTru(body); });
}
function veThuongTru(body) {
  const r = TT_S.r, nay = homNay().slice(0, 7), d0 = new Date(nay + '-15T00:00:00Z'); d0.setUTCMonth(d0.getUTCMonth() - 1); const thangs = [nay, d0.toISOString().slice(0, 7)].filter((x) => x >= '2026-12');
  const khoa = S.toi.xem_thay, ten = {}; r.tong.forEach((t) => (ten[t.id] = t.ten)); if (TT_S.nv && !ten[TT_S.nv]) TT_S.nv = '';
  const nv = r.nhieu ? TT_S.nv : r.toi, cua = r.ds.filter((x) => !nv || x.nv === nv), dem = (k) => cua.filter((x) => x.tt === k || (k === 'cho' && x.tt === 'duyet' && x.ph && !(x.xl_luc > x.ph_luc))).length;
  const chuaAp = r.thang < r.tu.slice(0, 7), loc = r.nhieu ? (TT_S.loc === 'cho' && !dem('cho') && dem('nhac') ? 'nhac' : TT_S.loc) : 'het';
  const ds = cua.filter((x) => loc === 'het' || x.tt === loc || (loc === 'cho' && x.tt === 'duyet' && x.ph && !(x.xl_luc > x.ph_luc))), t = nv ? r.tong.find((x) => x.id === nv) : null, dc = khoa ? [] : ds.filter((x) => x.duyet && x.tt === 'cho');
  const the = (x) => { const s = x.chay ? ['s2', 'Đang tăng, chờ việc xong'] : TT_TT[x.tt], L = r.loai[x.l] || { ten: x.l };
    return `<div class="ttd" data-k="${esc(x.k)}"><div class="ttn"><b>${r.nhieu && !nv ? esc(ten[x.nv]) + ' · ' : ''}${esc(L.ten)}</b><div>${esc(x.nd)}${sllAnh(x.anh)}</div><div class="mut">${esc(sllThu(x.ngay))}${x.tay ? ' · ' + esc(x.tay) + ' nhập' : ''}${x.boi ? ` · ${x.tt === 'bo' ? 'bỏ' : 'duyệt'}: ${esc(x.boi)}` : ''}</div>${x.ly ? `<div class="mut">Lý do: ${esc(x.ly)}</div>` : ''}${x.ph ? `<div class="ttph">Phản hồi: ${esc(x.ph)}</div>` : ''}</div>
      <div class="ttp"><b class="${x.tt === 'bo' || x.tt === 'nhac' ? 'mut' : x.t > 0 ? 'ttc' : 'ttt'}">${x.t ? ttTien(x.t) : ''}</b><span class="st ${s[0]}">${s[1]}</span></div>
      ${khoa ? '' : `<div class="ttb">${x.duyet && (x.tt !== 'duyet' || (x.ph && !(x.xl_luc > x.ph_luc))) ? `<button class="btn nho p" data-xl="duyet">${x.tt === 'duyet' ? 'Giữ nguyên' : 'Duyệt'}</button>` : ''}${x.duyet && x.tt !== 'bo' ? '<button class="btn nho" data-xl="bo">Bỏ</button>' : ''}${x.nv === r.toi && ['cho', 'duyet'].includes(x.tt) && (!x.ph || x.xl_luc > x.ph_luc) ? '<button class="btn nho" data-ph="1">Phản hồi</button>' : ''}</div>`}</div>`; };
  body.innerHTML = `<h2 class="t">Thưởng / trừ</h2>
    <div class="klloc"><select class="o" id="ttth" aria-label="Tháng">${thangs.map((x) => `<option value="${x}" ${x === r.thang ? 'selected' : ''}>Tháng ${sllT(x)}</option>`).join('')}</select>${r.nhieu ? `<select class="o" id="ttnv" aria-label="Nhân viên"><option value="">Mọi người</option>${r.tong.map((x) => `<option value="${esc(x.id)}" ${x.id === nv ? 'selected' : ''}>${esc(x.ten)}</option>`).join('')}</select>` : ''}</div>
    ${chuaAp ? `<div class="panel">Áp dụng từ <b>${ddmmJ(r.tu)}/${r.tu.slice(0, 4)}</b>. Tháng này app chỉ nhắc, chưa trừ. Riêng việc được giao đã áp dụng từ 16/12.</div>` : r.quyet ? `<div class="panel">Tháng ${sllT(r.thang)} vẫn ghi lỗi, phản hồi và duyệt như bình thường. Trừ hay không do <b>Giám đốc quyết cuối tháng</b>.${r.loai.doi_pho ? ' Riêng <b>chụp ảnh đối phó</b> (từ hóa đơn 25/12) trừ luôn.' : ''}</div>` : ''}
    ${t ? `<div class="panel"><div class="mut">Đã duyệt tháng ${sllT(r.thang)}</div><div class="sllto">${ttTien(t.cong - t.tru)}</div><div class="mut">Cộng ${soVN(t.cong)} đ · trừ ${soVN(t.tru)} đ${t.cho ? ` · ${t.cho} khoản chờ duyệt` : ''}${t.nhac ? ` · ${t.nhac} khoản nhắc` : ''}</div></div>`
      : `<div class="panel"><table class="sllb"><thead><tr><th>Nhân viên</th><th>Cộng</th><th>Trừ</th><th>Chờ</th>${chuaAp ? '<th>Nhắc</th>' : ''}</tr></thead><tbody>${r.tong.map((x) => `<tr><td><button class="ttten" data-nv="${esc(x.id)}">${esc(x.ten)}</button></td><td>${soVN(x.cong)}</td><td>${soVN(x.tru)}</td><td>${x.cho}</td>${chuaAp ? `<td>${x.nhac}</td>` : ''}</tr>`).join('')}</tbody></table></div>`}
    ${r.nhieu ? `<div class="chips" style="margin:8px 0">${[['cho', 'Chờ duyệt'], ...(dem('nhac') ? [['nhac', 'Nhắc']] : []), ['duyet', 'Đã duyệt'], ['bo', 'Đã bỏ']].map(([k, n]) => `<button class="btn nho ${loc === k ? 'p' : ''}" data-loc="${k}" aria-pressed="${loc === k}">${n} · ${dem(k)}</button>`).join(' ')}</div>` : ''}
    ${r.them.length && !khoa ? '<div style="margin:8px 0"><button class="btn nho" id="ttthem">+ Thêm khoản cộng / trừ</button></div>' : ''}
    ${loc === 'cho' && dc.length > 1 ? `<div style="margin:8px 0"><button class="btn nho" id="ttca">Duyệt ${Math.min(100, dc.length)} khoản đang hiện</button></div>` : ''}
    <div class="panel ttds">${ds.slice(0, 200).map(the).join('') || '<div class="mut">Không có khoản nào.</div>'}${ds.length > 200 ? `<div class="mut">Còn ${ds.length - 200} khoản, chọn từng nhân viên để xem hết.</div>` : ''}</div>
    <details class="panel"><summary><b>Mức thưởng / trừ</b></summary><table class="sllb"><tbody>${Object.keys(r.loai).filter((k) => r.loai[k].tien).map((k) => `<tr><td>${esc(r.loai[k].ten)}</td><td>${ttTien(r.loai[k].tien)}</td></tr>`).join('')}</tbody></table>
      <p class="mut">Đi muộn là vào sau 08:15, trừ ngày có lý do được duyệt. Lỗi giá và lệch kho tính từ hôm sau, lệch thanh toán tính sau 2 ngày. Lỗi sửa xong trước khi duyệt thì không tính. Việc được giao theo mục Kỷ luật việc giao. Các khoản trừ chỉ trừ vào tiền thưởng, hết thưởng thì dừng, không trừ vào lương.</p></details>`;
  $('#ttth').onchange = (e) => { TT_S.thang = e.target.value; manThuongTru(body); };
  if ($('#ttnv')) $('#ttnv').onchange = (e) => { TT_S.nv = e.target.value; veThuongTru(body); };
  body.querySelectorAll('[data-nv]').forEach((b) => (b.onclick = () => { TT_S.nv = b.dataset.nv; veThuongTru(body); }));
  body.querySelectorAll('[data-loc]').forEach((b) => (b.onclick = () => { TT_S.loc = b.dataset.loc; veThuongTru(body); }));
  const tim = (b) => r.ds.find((x) => x.k === b.closest('[data-k]').dataset.k);
  body.querySelectorAll('.ttd [data-xl]').forEach((b) => (b.onclick = () => ttHop(body, [tim(b)], b.dataset.xl, ten)));
  body.querySelectorAll('[data-ph]').forEach((b) => (b.onclick = () => ttHop(body, [tim(b)], 'ph', ten)));
  if ($('#ttca')) $('#ttca').onclick = () => ttHop(body, dc.slice(0, 100), 'duyet', ten);
  if ($('#ttthem')) $('#ttthem').onclick = () => ttHopThem(body, ten);
}
function ttHop(body, ds, viec, ten) {
  const r = TT_S.r, tong = ds.reduce((a, x) => a + x.t, 0), x = ds[0], td = { duyet: 'Duyệt', bo: 'Bỏ khoản này', ph: 'Phản hồi' }[viec];
  hop(`<h3>${td}${ds.length > 1 ? ` ${ds.length} khoản` : ''}</h3><p>${ds.length > 1 ? `${new Set(ds.map((y) => y.nv)).size} nhân viên, tổng <b>${ttTien(tong)}</b>.` : `${esc(ten[x.nv])} · ${esc(r.loai[x.l].ten)} · ${esc(sllThu(x.ngay))} · <b>${ttTien(x.t)}</b><br><span class="mut">${esc(x.nd)}</span>`}</p>
    ${viec === 'duyet' ? '<p class="mut">Nhân viên sẽ nhận thông báo.</p>' : `<label for="ttly">${viec === 'bo' ? 'Lý do bỏ *' : 'Nội dung *'}</label><textarea class="o" id="ttly" rows="3" maxlength="${viec === 'bo' ? 300 : 500}"></textarea>`}
    <div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">${viec === 'ph' ? 'Gửi' : viec === 'bo' ? 'Bỏ khoản' : 'Duyệt'}</button></div>`);
  $('#hok').onclick = async (e) => { const nut = e.target, L = (s) => ($('#hl').textContent = s), nd = $('#ttly') ? $('#ttly').value.trim() : ''; if (viec !== 'duyet' && nd.length < 5) return L('Ghi rõ từ 5 chữ.');
    nut.disabled = true; L('Đang ghi…'); const k = await (viec === 'ph' ? api('tt_ph', { thang: r.thang, khoa: x.k, noi_dung: nd }) : api('tt_xl', { thang: r.thang, khoa: ds.map((y) => y.k), kq: viec, ly_do: nd }));
    if (!nut.isConnected) { if (!k.ok) bao(k.loi); else if ($('#body') === body) manThuongTru(body); return; } if (!k.ok) { nut.disabled = false; return L(k.loi); }
    dongHop(); bao(viec === 'ph' ? 'Đã gửi quản lý' : viec === 'bo' ? 'Đã bỏ' : 'Đã duyệt'); if ($('#body') === body) manThuongTru(body); };
}
function ttHopThem(body, ten) {
  const r = TT_S.r, msk = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  hop(`<h3>Thêm khoản cộng / trừ</h3><label for="ttan">Nhân viên *</label><select class="o" id="ttan"><option value="">Chọn</option>${r.tong.filter((x) => x.id !== r.toi).map((x) => `<option value="${esc(x.id)}" ${x.id === TT_S.nv ? 'selected' : ''}>${esc(x.ten)}</option>`).join('')}</select>
    <label for="ttal">Loại *</label><select class="o" id="ttal"><option value="">Chọn</option>${r.them.map((k) => `<option value="${k}">${esc(r.loai[k].ten)}</option>`).join('')}</select>
    <label for="ttad">Ngày *</label><input class="o" type="date" id="ttad" value="${homNay()}" min="${r.tu}" max="${homNay()}">
    <div id="ttasl" hidden><label for="ttaq">Số cái *</label><input class="o" id="ttaq" inputmode="numeric" maxlength="5"></div>
    <div id="ttat" hidden><label for="ttak">Cộng hay trừ *</label><select class="o" id="ttak"><option value="1">Cộng thưởng</option><option value="-1">Trừ thưởng</option></select><label for="ttam">Số tiền (đ) *</label><input class="o" id="ttam" inputmode="numeric" maxlength="11"></div>
    <label for="ttan2">Nội dung *</label><textarea class="o" id="ttan2" rows="3" maxlength="300" placeholder="Ví dụ: phiếu ở cửa hàng nào, sai gì"></textarea>
    <div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Lưu</button></div>`);
  $('#ttal').onchange = () => { $('#ttasl').hidden = $('#ttal').value !== 'qua_date'; $('#ttat').hidden = $('#ttal').value !== 'khac'; };
  const so = (s) => Number(String(s).replace(/[.\s,]/g, '')) || 0;
  $('#hok').onclick = async (e) => { const nut = e.target, L = (s) => ($('#hl').textContent = s), l = $('#ttal').value, nd = $('#ttan2').value.trim();
    if (!$('#ttan').value) return L('Chọn nhân viên.'); if (!l) return L('Chọn loại.'); if (!$('#ttad').value) return L('Chọn ngày.'); if (l === 'qua_date' && !so($('#ttaq').value)) return L('Nhập số cái.'); if (l === 'khac' && !so($('#ttam').value)) return L('Nhập số tiền.'); if (nd.length < 5) return L('Ghi rõ nội dung (từ 5 chữ).');
    nut.disabled = true; L('Đang ghi…'); const k = await api('tt_them', { ma_su_kien: msk, nv_id: $('#ttan').value, ngay: $('#ttad').value, loai: l, so_luong: so($('#ttaq').value), tien: so($('#ttam').value) * Number($('#ttak').value), noi_dung: nd });
    if (!nut.isConnected) { if (!k.ok) bao(k.loi); return; } if (!k.ok) { nut.disabled = false; return L(k.loi); }
    dongHop(); bao(k.duyet === false ? 'Đã lưu, chờ quản lý duyệt' : 'Đã lưu'); if ($('#body') === body) manThuongTru(body); };
}

/* ---------- SẢN LƯỢNG LƯƠNG (V-261223-15): giao hàng xem số cái giao / đổi từng ngày, sale xem doanh số mở mới cộng dồn 3 tháng; có nút Báo sai. Không hiện tiền lương ---------- */
const SLL_S = { thang: '', nv: '', r: null, mo: {}, ct: {} };
const sllT = (t) => `${t.slice(5, 7)}/${t.slice(0, 4)}`;
const sllThu = (d) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()] + ' ' + ddmmJ(d);
const SLL_THU_TU = ['Nem chua, nem vuông', 'Nem thính', 'Nem nướng', 'Nem cối', 'Bánh bao', 'Nước mắm, mắm', 'Mã khác'];
const sllAnh = (s) => String(s || '').split(/[\s,;]+/).filter((u) => /^https:\/\//.test(u)).map((u, i) => ` <a href="${esc(u)}" target="_blank" rel="noopener">ảnh${i ? ' ' + (i + 1) : ''}</a>`).join('');
const sllBang = (l, tieu) => `<table class="sllb"><thead><tr><th>${tieu}</th><th>Giao</th><th>Đổi</th></tr></thead><tbody>${SLL_THU_TU.filter((k) => l[k]).map((k) => `<tr><td>${k}</td><td><b>${soVN(l[k][0])}</b></td><td>${soVN(l[k][1])}</td></tr>`).join('')}</tbody></table>`;
const SLL_TT = { mo: ['s2', 'Đã báo, chờ xem'], da_sua: ['s1', 'Đã sửa'], khong_sai: ['s4', 'Số đang đúng'] };
async function manSanLuong(body) {
  SLL_S.thang = SLL_S.thang || homNay().slice(0, 7); const th = SLL_S.thang, nv = SLL_S.nv; SLL_S.mo = {}; SLL_S.ct = {};
  body.innerHTML = '<h2 class="t">Sản lượng lương</h2><div class="panel"><div class="tai">Đang tải…</div></div>';
  await apiDem('sll_thang', { thang: th, nv_id: nv }, (r) => { if ($('#body') !== body || SLL_S.thang !== th || SLL_S.nv !== nv) return;
    if (!r.ok) { body.innerHTML = `<h2 class="t">Sản lượng lương</h2><div class="panel bad">${esc(r.loi)}</div>`; return; }
    SLL_S.r = r; veSanLuong(body); });
}
function sllBaoThe(b, xl) {
  const t = SLL_TT[b.tt] || SLL_TT.mo;
  return `<div class="sllbs" data-bs="${esc(b.ma)}"><span class="st ${t[0]}">${t[1]}</span> ${xl ? `<b>${esc(b.ten)}</b> · ${esc(sllThu(b.ngay))} · ` : ''}${esc([b.ch, b.ly].filter(Boolean).join(' · '))}
    <div class="mut">${esc([b.app && 'App ghi ' + b.app, b.dung !== '' && 'số đúng ' + soVN(b.dung), b.gc].filter(Boolean).join(' · '))}</div>${b.tl || b.boi ? `<div class="mut">${esc(b.boi)}: ${esc(b.tl || 'đã sửa')}</div>` : ''}
    ${xl && !S.toi.xem_thay && b.nv !== S.toi.id ? '<div class="hang" style="justify-content:flex-start"><button class="btn nho p" data-xl="da_sua">Đã sửa phiếu</button><button class="btn nho" data-xl="khong_sai">Số đang đúng</button></div>' : ''}</div>`;
}
function veSanLuong(body) {
  const r = SLL_S.r, nay = homNay().slice(0, 7), d0 = new Date(nay + '-15T00:00:00Z'); d0.setUTCMonth(d0.getUTCMonth() - 1); const thangs = [nay, d0.toISOString().slice(0, 7)], s = r.sale, coGiao = Object.keys(r.tong).length > 0;
  const bao = {}; r.bao.forEach((b) => (bao[b.ngay] = bao[b.ngay] || []).push(b));
  let dau = '';
  if (s) {
    const tong = s.dot.reduce((a, x) => a + x.tien, 0), m = s.dot[0], bac = [[12.5, '6,5%'], [25, '8%'], [37.5, '10%']].find((b) => m.m0 < b[0] * 1e6), pt = Math.min(100, Math.max(0, Math.round((m.m0 * 100) / s.moc)));
    dau += `<div class="panel"><div class="mut">Doanh số mở mới tính lương tháng ${sllT(r.thang)}</div><div class="sllto">${dlTien(tong)}</div>
      <table class="sllb"><thead><tr><th>Mã mở trong</th><th>Doanh số</th><th>Tỷ lệ</th></tr></thead><tbody>${s.dot.filter((x, i) => !i || x.n).map((x) => `<tr><td>Tháng ${sllT(x.th)}<div class="mut">tháng thứ ${x.thu}/3 · ${x.n} mã</div></td><td>${dlTien(x.tien)}</td><td>${x.bac == null ? '—' : String(x.bac).replace('.', ',') + '%'}${x.bac != null ? `<div class="mut">${x.khoa ? 'đã khóa' : 'tạm tính'}</div>` : ''}</td></tr>`).join('')}</tbody></table>
      ${m.da_tra ? `<p class="mut">Tháng này đã trả lương theo doanh số ${dlTien(m.da_tra)}. Hóa đơn sửa sau ngày trả lương không đổi tỷ lệ đã khóa.</p>` : `${kpiThanh(pt)}<p class="mut">Mở mới tháng ${sllT(r.thang)} đạt ${pt}% mốc ${soVN(s.moc / 1e6)} triệu${bac && !m.khoa ? `, còn ${dlTien(Math.ceil(bac[0] * 1e6 - m.m0))} lên mức ${bac[1]}` : ''}.</p>`}
      <p class="mut">Doanh số mọi cửa hàng mình quản lý trong tháng: ${dlTien(s.kv)}</p></div>`;
  }
  if (coGiao || !s) dau += `<div class="panel">${coGiao ? sllBang(r.tong, s ? 'Hàng tự giao cả tháng' : 'Cả tháng') : '<div class="mut">Chưa có hóa đơn giao nào trong tháng.</div>'}<p class="mut">Nem chua, nem vuông tính theo cái (1 gói = 10 cái). Loại khác theo số trên hóa đơn. Hàng tặng, thu hồi không tính.</p></div>`;
  const cho = (r.cho || []).slice().sort((a, b) => (a.ngay < b.ngay ? 1 : -1));
  body.innerHTML = `<h2 class="t">Sản lượng lương${r.toi ? '' : ' · ' + esc(r.nguoi.ten)}</h2>
    <div class="klloc"><select class="o" id="sllth" aria-label="Tháng">${thangs.map((t) => `<option value="${t}" ${t === r.thang ? 'selected' : ''}>Tháng ${sllT(t)}</option>`).join('')}</select>${r.het ? `<select class="o" id="sllnv" aria-label="Nhân viên">${(r.ds_nv.some((n) => n.id === r.nguoi.id) ? r.ds_nv : [r.nguoi].concat(r.ds_nv)).map((n) => `<option value="${esc(n.id)}" ${n.id === r.nguoi.id ? 'selected' : ''}>${esc(n.ten)}</option>`).join('')}</select>` : ''}</div>
    ${cho.length ? `<details class="panel" id="sllcho" ${SLL_S.moCho ? 'open' : ''}><summary><b>Báo sai chờ xử lý (${cho.length})</b></summary>${cho.map((b) => sllBaoThe(b, true)).join('')}</details>` : ''}
    ${dau}<h3 class="sllh">Từng ngày</h3>
    ${r.ngay.map((x) => { const b = bao[x.d] || [], g = SLL_THU_TU.filter((k) => x.l[k]).map((k) => `${k} <b>${soVN(x.l[k][0])}</b>${x.l[k][1] ? ` đổi ${soVN(x.l[k][1])}` : ''}`), mo = Object.keys(x.mo).sort().reverse().map((t) => `Mở tháng ${t.slice(5)}: <b>${dlTien(x.mo[t])}</b>`);
      return `<div class="panel sllng" data-d="${x.d}"><button class="slld" aria-expanded="${!!SLL_S.mo[x.d]}"><b>${sllThu(x.d)}</b><span class="mut">${x.ch ? x.ch + ' cửa hàng đã giao ' : ''}${SLL_S.mo[x.d] ? '▴' : '▾'}</span></button>
        ${mo.length ? `<div>${mo.join('<br>')}</div>` : ''}${s && x.kv ? `<div class="mut">Mọi cửa hàng của mình: ${dlTien(x.kv)}</div>` : ''}${g.length ? `<div>${s ? '<span class="mut">Tự giao:</span> ' : ''}${g.join(' · ')}</div>` : ''}
        ${b.map((y) => sllBaoThe(y)).join('')}<div class="sllct" ${SLL_S.mo[x.d] ? '' : 'hidden'}></div></div>`; }).join('') || '<div class="panel mut">Chưa có số nào trong tháng.</div>'}
    ${r.toi && !S.toi.xem_thay ? '<div class="panel"><b>Thiếu hẳn một ngày?</b> <button class="btn nho" id="sllthieu">Báo thiếu ngày</button></div>' : ''}
    ${s && s.ma.length ? `<details class="panel"><summary><b>Mã đang tính (${s.ma.length})</b></summary><table class="sllb"><tbody>${s.ma.map((m) => `<tr><td>${esc(m.ch)} · ${esc(m.sp)}<div class="mut">mở ${ddmmJ(m.mo)} · tính hết tháng ${sllT(m.het)}</div></td><td>${dlTien(m.tien)}</td></tr>`).join('')}</tbody></table></details>` : ''}
    <p class="mut">Số lấy từ hóa đơn, cập nhật khoảng 15 phút một lần${s ? '; doanh số mở mới khoảng 30 phút một lần, cộng từng ngày có lúc lệch tổng tháng do chiết khấu hoặc hàng thu hồi trước ngày mở mã' : ''}. Phiếu lương cuối tháng mới là số chính thức.</p>`;
  $('#sllth').onchange = (e) => { SLL_S.thang = e.target.value; manSanLuong(body); };
  if ($('#sllnv')) $('#sllnv').onchange = (e) => { SLL_S.nv = e.target.value; manSanLuong(body); };
  if ($('#sllcho')) $('#sllcho').ontoggle = (e) => (SLL_S.moCho = e.target.open);
  if ($('#sllthieu')) $('#sllthieu').onclick = () => moBaoSai(body, {});
  body.querySelectorAll('[data-xl]').forEach((n) => (n.onclick = () => xuLyBaoSai(body, cho.find((b) => b.ma === n.closest('[data-bs]').dataset.bs), n.dataset.xl)));
  body.querySelectorAll('.slld').forEach((n) => { const the = n.closest('.sllng'), d = the.dataset.d; n.onclick = () => { SLL_S.mo[d] = !SLL_S.mo[d]; n.setAttribute('aria-expanded', !!SLL_S.mo[d]); n.lastElementChild.textContent = n.lastElementChild.textContent.replace(/[▴▾]/, SLL_S.mo[d] ? '▴' : '▾'); $('.sllct', the).hidden = !SLL_S.mo[d]; if (SLL_S.mo[d]) sllMoNgay(body, the, d); }; if (SLL_S.mo[d]) sllMoNgay(body, the, d); });
}
async function sllMoNgay(body, the, d) {
  const r = SLL_S.r, o = $('.sllct', the), duoc = r.toi && !S.toi.xem_thay;
  if (!SLL_S.ct[d]) { o.innerHTML = '<div class="tai">Đang tải…</div>'; const k = await api('sll_ngay', { ngay: d, nv_id: r.nguoi.id }); if (!o.isConnected || SLL_S.r !== r) return; if (!k.ok) { o.innerHTML = `<div class="loi">${esc(k.loi)}</div>`; return; } SLL_S.ct[d] = k; }
  const c = SLL_S.ct[d], q = (x) => `${esc(x.sp)} ${x.doi ? 'đổi ' : ''}<b>${soVN(x.q)}</b>`, nut = (loai, i) => (duoc ? `<button class="btn nho" data-bao="${loai}${i}">Báo sai</button>` : '');
  o.innerHTML = (c.mo.length ? '<div class="mut">Doanh số mở mới</div>' + c.mo.map((x, i) => `<div class="slldg"><div>${esc(x.ch)} · ${esc(x.sp)}<div class="mut">mở tháng ${sllT(x.th)}${sllAnh(x.anh)}</div></div><div class="sllp"><b>${dlTien(x.tien)}</b>${nut('m', i)}</div></div>`).join('') : '')
    + (c.giao.length ? '<div class="mut">Phiếu đã giao</div>' + c.giao.map((x, i) => `<div class="slldg"><div><b>${esc(x.ch)}</b><div>${x.ct.map(q).join(' · ')}</div><div class="mut">${esc(x.hd)}${sllAnh(x.anh)}</div></div><div class="sllp">${nut('g', i)}</div></div>`).join('') : '')
    + (duoc ? '<div class="hang" style="justify-content:flex-start"><button class="btn nho" data-bao="n">Thiếu phiếu trong ngày này</button></div>' : '');
  o.querySelectorAll('[data-bao]').forEach((b) => (b.onclick = () => { const k = b.dataset.bao, x = k[0] === 'g' ? c.giao[+k.slice(1)] : k[0] === 'm' ? c.mo[+k.slice(1)] : null;
    moBaoSai(body, { ngay: d, ch: x ? x.ch : '', phan: k[0] === 'm' ? 'sale' : k[0] === 'g' ? 'giao' : '', app: !x ? '' : k[0] === 'm' ? `${x.sp} ${dlTien(x.tien)}` : `${x.hd}: ` + x.ct.map((y) => `${y.sp} ${y.doi ? 'đổi ' : ''}${soVN(y.q)}`).join(', ') }); }));
}
function moBaoSai(body, x) {
  const sale = !!SLL_S.r.sale, phan = x.phan || (sale && !Object.keys(SLL_S.r.tong).length ? 'sale' : 'giao'), msk = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const ly = x.phan === 'sale' ? ['Sai doanh số', 'Khác'] : x.phan === 'giao' ? ['Sai số giao', 'Sai số đổi', 'Không phải tôi giao', 'Khác'] : ['Thiếu phiếu'].concat(sale ? ['Thiếu mã mở mới'] : [], ['Khác']);
  hop(`<h3>Báo sai sản lượng</h3>${x.app ? `<p><b>${esc(x.ch)}</b> · ${esc(sllThu(x.ngay))}<br><span class="mut">App ghi: ${esc(x.app)}</span></p>` : ''}
    ${x.ngay ? '' : `<label for="bsng">Ngày *</label><input class="o" type="date" id="bsng" max="${homNay()}">`}${x.app ? '' : '<label for="bsch">Cửa hàng</label><input class="o" id="bsch" maxlength="120">'}
    <label for="bsly">Sai ở đâu *</label><select class="o" id="bsly"><option value="">Chọn</option>${ly.map((t) => `<option>${t}</option>`).join('')}</select>
    <div id="bsso" hidden><label for="bsd">Số đúng *</label><input class="o" id="bsd" inputmode="numeric" maxlength="14"></div>
    <label for="bsg">Ghi chú</label><textarea class="o" id="bsg" rows="3" maxlength="500" placeholder="Ví dụ: phiếu ghi 5 gói, app ghi 3 gói"></textarea>
    <div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Gửi</button></div>`);
  $('#bsly').onchange = () => { $('#bsso').hidden = !/^Sai/.test($('#bsly').value); };
  $('#hok').onclick = async (e) => { const nut = e.target, L = (t) => ($('#hl').textContent = t), l = $('#bsly').value, ngay = x.ngay || $('#bsng').value;
    if (!ngay) return L('Chọn ngày.'); if (!l) return L('Chọn sai ở đâu.'); if (/^Sai/.test(l) && !/\d/.test($('#bsd').value)) return L('Nhập số đúng.'); if (!/^Sai/.test(l) && $('#bsg').value.trim().length < 5) return L('Ghi rõ thêm ở ô Ghi chú (từ 5 chữ).');
    nut.disabled = true; L('Đang gửi…'); const k = await api('sll_bao', { ma_su_kien: msk, ngay, cua_hang: x.app ? x.ch : $('#bsch').value.trim(), phan: l === 'Thiếu mã mở mới' ? 'sale' : phan, ly_do: l, so_dung: /^Sai/.test(l) ? $('#bsd').value : '', ghi_chu: $('#bsg').value, app_ghi: x.app || '' });
    if (!nut.isConnected) { if (!k.ok) bao(k.loi); return; } if (!k.ok) { nut.disabled = false; return L(k.loi); }
    if (!SLL_S.r.bao.some((b) => b.ma === k.bao.ma) && k.bao.ngay.slice(0, 7) === SLL_S.r.thang) SLL_S.r.bao.push(k.bao); dongHop(); bao('Đã gửi quản lý và kế toán'); if ($('#body') === body) veSanLuong(body); };
}
function xuLyBaoSai(body, b, kq) {
  hop(`<h3>${kq === 'da_sua' ? 'Đã sửa phiếu' : 'Số đang đúng'} · ${esc(b.ten)}</h3><p>${esc([sllThu(b.ngay), b.ch, b.ly].filter(Boolean).join(' · '))}</p>${kq === 'da_sua' ? '<p class="mut">Nút này chỉ báo lại cho nhân viên. Phiếu phải sửa ở mục Chốt số ngày hoặc trên Sheet trước.</p>' : ''}
    <label for="xltl">Trả lời ${kq === 'da_sua' ? '' : '*'}</label><textarea class="o" id="xltl" rows="3" maxlength="500"></textarea><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Gửi trả lời</button></div>`);
  $('#hok').onclick = async (e) => { const nut = e.target; if (kq !== 'da_sua' && $('#xltl').value.trim().length < 5) return ($('#hl').textContent = 'Ghi lý do số đang đúng (từ 5 chữ).');
    nut.disabled = true; $('#hl').textContent = 'Đang gửi…'; const k = await api('sll_xl', { ma: b.ma, kq, tra_loi: $('#xltl').value }); if (!nut.isConnected) { if (!k.ok) bao(k.loi); return; } if (!k.ok) { nut.disabled = false; return ($('#hl').textContent = k.loi); }
    const r = SLL_S.r; r.cho = r.cho.filter((y) => y.ma !== b.ma); r.bao = r.bao.map((y) => (y.ma === b.ma ? k.bao : y)); dongHop(); bao('Đã trả lời nhân viên'); if ($('#body') === body) veSanLuong(body); };
}

/* ---------- ĐƠN LẺ HÀ NỘI (V-261223-13): nhập đơn lẻ kho HN, thêm dòng vào sổ kho cũ. Loại nhiều cái / gói nhập theo cái như sổ cũ. ---------- */
const DL_S = { thang: '', loc: '', r: null };
const dlTien = (n) => (n < 0 ? '−' : '') + soVN(Math.abs(n)) + ' đ';
const dlSoN = (v) => Number(String(v || '').replace(/[.\s]/g, '').replace(',', '.')) || 0;
const dlNV = () => ((DS_CHON && DS_CHON.nguoi_ct) || []).map((x) => x.g);
const dlOpt = (ds, v, trong) => (trong ? `<option value="">${trong}</option>` : '') + ds.map((n) => `<option ${n === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
async function manDonLe(body) {
  DL_S.thang = DL_S.thang || homNay().slice(0, 7);
  body.innerHTML = '<h2 class="t">Đơn lẻ Hà Nội</h2><div class="panel"><div class="tai">Đang tải…</div></div>';
  dsChon(); const th = DL_S.thang;
  await apiDem('dl_ds', { thang: th }, (r) => { if ($('#body') !== body || DL_S.thang !== th) return;
    if (!r.ok) { body.innerHTML = `<h2 class="t">Đơn lẻ Hà Nội</h2><div class="panel bad">${esc(r.loi)}</div>`; return; }
    DL_S.r = r; veDonLe(body); });
}
function veDonLe(body) {
  const r = DL_S.r, song = r.ds.filter((x) => !x.huy), no = song.filter((x) => !x.thu), tm = song.filter((x) => x.thu && x.tt === 'Tiền mặt');
  const gom = (ds, k) => { const m = {}; ds.forEach((x) => (m[x[k]] = (m[x[k]] || 0) + x.tong)); return Object.keys(m).sort((a, b) => m[b] - m[a]).map((n) => `${esc(n)} <b>${dlTien(m[n])}</b>`).join(' · ') || 'không có'; };
  const ds = r.ds.filter((x) => (DL_S.loc === 'no' ? !x.huy && !x.thu : DL_S.loc === 'thu' ? !x.huy && x.thu : true)), thangs = Array.from({ length: 6 }, (_, i) => { const d = new Date(homNay().slice(0, 7) + '-15T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - i); return d.toISOString().slice(0, 7); });
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Đơn lẻ Hà Nội</h2><span class="sp"></span>${chiXem() ? '' : '<button class="btn p" id="dlmoi">+ Đơn lẻ</button>'}</div>
    <div class="klloc"><select class="o" id="dlth" aria-label="Tháng">${thangs.map((t) => `<option value="${t}" ${t === r.thang ? 'selected' : ''}>Tháng ${t.slice(5)}/${t.slice(0, 4)}</option>`).join('')}</select>
      <select class="o" id="dlloc" aria-label="Lọc đơn"><option value="">Mọi đơn</option><option value="no" ${DL_S.loc === 'no' ? 'selected' : ''}>Còn công nợ</option><option value="thu" ${DL_S.loc === 'thu' ? 'selected' : ''}>Đã thu tiền</option></select><button class="btn" id="dlz">Chép Zalo</button></div>
    <div class="panel dltong"><div><span class="mut">Công nợ:</span> ${gom(no, 'no')}</div><div><span class="mut">Tiền mặt đã thu:</span> ${gom(tm, 'thu')}</div>${r.het ? '' : '<div class="mut">Chỉ gồm đơn bạn nhập, đơn khách của bạn, đơn bạn nợ hoặc thu tiền.</div>'}</div>
    ${ds.map((x) => `<div class="panel dlthe" data-dl="${esc(x.ma)}"><div class="kldau"><b>${esc(x.khach)}${x.loai === 'nv' ? ' (nhân viên mua)' : ''}</b><b>${dlTien(x.tong)}</b></div>
      <div class="mut">${esc(ddmmJ(x.ngay))}${x.loai === 'nv' ? '' : ' · khách của ' + esc(x.nv)} · ${esc(x.nhap)} nhập</div>
      <div>${x.ct.map((c) => `${esc(c.sp)} ${soVN(c.sl)} × ${soVN(c.gia)}`).join('<br>')}</div>
      ${x.giam ? `<div class="mut">Giảm ${dlTien(x.giam)}: ${esc(x.ly_giam)}</div>` : ''}${x.ship ? `<div class="mut">Ship ${dlTien(x.ship)}, ${x.ship_ai === 'minh' ? 'mình trả' : 'khách trả'}</div>` : ''}
      ${x.sdt ? `<div><a href="tel:${esc(x.sdt)}">${esc(x.sdt)}</a>${x.dc ? ' · ' + esc(x.dc) : ''}</div>` : x.dc || x.ly_sdt ? `<div class="mut">${esc([x.ly_sdt && 'Không có SĐT: ' + x.ly_sdt, x.dc].filter(Boolean).join(' · '))}</div>` : ''}
      <div class="dlcuoi"><span class="st ${x.huy || x.loi ? 's3' : x.thu ? 's1' : 's2'}">${x.huy ? 'Đã hủy bởi ' + esc(x.huy) : x.loi ? 'Chưa ghi xong vào sổ kho' : x.thu ? esc(x.thu) + ' đã thu, ' + esc(x.tt.toLowerCase()) : 'Công nợ của ' + esc(x.no)}</span>${chiXem() ? '' : `${x.duoc_thu && !S.toi.xem_thay ? '<button class="btn nho p" data-dt>Đã thu tiền</button>' : ''}${x.duoc_huy ? '<button class="btn nho" data-dh>Hủy đơn</button>' : ''}${x.loi ? '<button class="btn nho p" data-dg>Ghi nốt</button>' : ''}`}</div></div>`).join('') || '<div class="panel mut">Chưa có đơn nào.</div>'}
    <p class="mut">Danh sách gồm đơn nhập trên One. Đơn nhập ở app kho cũ xem ở mục Kho Hà Nội.</p>`;
  if ($('#dlmoi')) $('#dlmoi').onclick = () => moDonLe(body);
  $('#dlz').onclick = () => moZalo([...new Set(song.map((x) => x.ngay))].sort().reverse().slice(0, 5).map((d) => [ddmmJ(d), zlLe(r.ds, d)]));
  $('#dlth').onchange = (e) => { DL_S.thang = e.target.value; manDonLe(body); };
  $('#dlloc').onchange = (e) => { DL_S.loc = e.target.value; veDonLe(body); };
  const tim = (b) => r.ds.find((x) => x.ma === b.closest('[data-dl]').dataset.dl);
  const sua = async (x, d, nut) => { nut.disabled = true; $('#hl').textContent = 'Đang ghi vào sổ kho…'; const k = await api('dl_sua', Object.assign({ ma: x.ma }, d));
    if (!k.ok) { if (nut.isConnected) { nut.disabled = false; $('#hl').textContent = k.loi; } else bao(k.loi); return; }
    r.ds[r.ds.indexOf(x)] = k.don; if (nut.isConnected) dongHop(); bao(d.viec === 'huy' ? 'Đã hủy đơn' : 'Đã ghi thu tiền'); if ($('#body') === body && DL_S.r === r) veDonLe(body); };
  body.querySelectorAll('[data-dt]').forEach((b) => (b.onclick = async () => { const x = tim(b); await dsChon();
    hop(`<h3>Thu tiền · ${esc(x.khach)}</h3><p><b>${dlTien(x.tong)}</b> · công nợ đang ghi ${esc(x.no)}</p><label for="dlta">Ai thu tiền *</label><select class="o" id="dlta">${dlOpt(dlNV(), S.toi.ten_goi, 'Chọn nhân viên')}</select>
      <label for="dltk">Kiểu thu *</label><select class="o" id="dltk"><option value="tm">Tiền mặt</option><option value="ck">Chuyển khoản</option></select><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Ghi đã thu</button></div>`);
    $('#hok').onclick = (e) => { if (!$('#dlta').value) return ($('#hl').textContent = 'Chọn người thu tiền.'); sua(x, { viec: 'thu', thu_ai: $('#dlta').value, kieu: $('#dltk').value }, e.target); }; }));
  body.querySelectorAll('[data-dg]').forEach((b) => (b.onclick = async () => { const x = tim(b); b.disabled = true; const k = await api('dl_sua', { ma: x.ma, viec: 'tiep' }); if (!k.ok) { b.disabled = false; return bao(k.loi); } r.ds[r.ds.indexOf(x)] = k.don; bao('Đã ghi xong vào sổ kho'); if ($('#body') === body && DL_S.r === r) veDonLe(body); }));
  body.querySelectorAll('[data-dh]').forEach((b) => (b.onclick = () => { const x = tim(b);
    hop(`<h3>Hủy đơn · ${esc(x.khach)}</h3><p>${x.ct.map((c) => `${esc(c.sp)} ${soVN(c.sl)}`).join(', ')} · ${dlTien(x.tong)}</p><p class="mut">Số lượng và tiền của đơn này trên sổ kho về 0. Đơn vẫn hiện ở đây kèm tên người hủy.</p><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Hủy đơn này</button></div>`);
    $('#hok').onclick = (e) => sua(x, { viec: 'huy' }, e.target); }));
}
async function moDonLe(body) {
  await dsChon(); const sps = (DS_CHON && DS_CHON.san_pham) || [], nvs = dlNV(), toi = S.toi.ten_goi, msk = taoMsk(), cpt = (DL_S.r && DL_S.r.cpt) || {};
  if (!sps.length || !nvs.length) return bao('Chưa tải được danh mục. Thử lại sau vài giây.');
  const dong = (sp) => `<div class="hdr dlsp"><div class="hdr1"><select class="o" data-c="sp" aria-label="Sản phẩm">${dlOpt(sps, sp, '— Chọn sản phẩm —')}</select><button class="btn nho" type="button" data-xoa aria-label="Bỏ sản phẩm">✕</button></div>
    <div class="dl2"><label><span data-ls>Số lượng</span><input class="o" data-c="sl" inputmode="decimal" autocomplete="off"></label><label><span data-lg>Giá (đ)</span><input class="o" data-c="gia" inputmode="numeric" autocomplete="off"></label></div><div class="dlphu mut"><span data-goi></span><span data-tien></span></div></div>`;
  hop(`<h3>Đơn lẻ Hà Nội</h3><p class="mut">Người nhập: ${esc(toi)}</p>
    <label for="dlng">Ngày *</label><input type="date" class="o" id="dlng" value="${homNay()}" max="${homNay()}">
    <label>Ai mua *</label><div class="seg" id="dlai"><button type="button" data-m="khach" class="on" aria-pressed="true">Khách</button><button type="button" data-m="nv" aria-pressed="false">Nhân viên mua</button></div>
    <div id="dlkh"><label for="dlten">Tên khách *</label><input class="o" id="dlten" maxlength="80" autocomplete="off">
      <label for="dlsdt">SĐT khách *</label><input class="o" id="dlsdt" inputmode="tel" maxlength="16" autocomplete="off"><label class="hdvat"><input type="checkbox" id="dlks"> Không có SĐT</label>
      <div id="dllyb" hidden><label for="dlly">Lý do không có SĐT *</label><input class="o" id="dlly" maxlength="200" placeholder="Ví dụ: khách mua tại kho, không cho số"></div></div>
    <label for="dlnv" id="dlnvl">Khách của nhân viên nào *</label><select class="o" id="dlnv">${dlOpt(nvs, '', 'Chọn nhân viên')}</select>
    <label for="dldc">Địa chỉ (nếu có)</label><input class="o" id="dldc" maxlength="200" autocomplete="off">
    <label>Sản phẩm *</label><div id="dlds">${dong(sps.find((x) => boDauJ(x) === 'nem chua'))}</div><button class="btn nho" type="button" id="dlthem">+ Thêm sản phẩm</button>
    <div class="dl2"><label>Giảm giá<input class="o" id="dlgg" inputmode="decimal" placeholder="0"></label><label>Kiểu giảm<select class="o" id="dlgk"><option value="d">Số tiền (đ)</option><option value="pt">Phần trăm (%)</option></select></label></div>
    <div id="dlgyb" hidden><label for="dlgy">Tên ưu đãi / lý do giảm *</label><input class="o" id="dlgy" maxlength="120" placeholder="Ví dụ: khách quen"></div>
    <div class="dl2"><label>Phí ship (đ)<input class="o" id="dlsh" inputmode="numeric" placeholder="0"></label><label>Ai trả ship<select class="o" id="dlsa"><option value="khach">Khách trả</option><option value="minh">Mình trả</option></select></label></div>
    <div class="hdtong"><div><span>Tiền hàng</span><b id="dlt1"></b></div><div><span>Giảm giá</span><b id="dlt2"></b></div><div><span id="dlt3n"></span><b id="dlt3"></b></div><div class="cuoi"><span>Tổng đơn</span><b id="dlt4"></b></div></div>
    <label for="dltt">Thanh toán *</label><select class="o" id="dltt"><option value="no">Chưa thu, ghi công nợ</option><option value="tm">Đã thu tiền mặt</option><option value="ck">Đã chuyển khoản</option></select>
    <label for="dlai2" id="dlai2l"></label><select class="o" id="dlai2">${dlOpt(nvs, '', 'Chọn nhân viên')}</select><div class="dlkq" id="dlkq" aria-live="polite"></div>
    <div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" type="button" id="dldong">Đóng</button><button class="btn p" id="hok">Lưu đơn</button></div>`);
  const h = $('#hop'), ds = $('#dlds'), khung = h.querySelector('.k2'); let mua = 'khach', tay = false, dangLuu = false;
  h.onclick = null; // chạm nhầm ra ngoài không mất phiếu đang nhập
  const doc = () => [...ds.querySelectorAll('.dlsp')].map((r) => ({ r, sp: r.querySelector('[data-c=sp]').value, sl: dlSoN(r.querySelector('[data-c=sl]').value), gia: dlSoN(r.querySelector('[data-c=gia]').value), coGia: r.querySelector('[data-c=gia]').value.trim() !== '' }));
  const tinh = () => {
    let hang = 0; doc().forEach((x) => { const c = cpt[boDauJ(x.sp)] || 0, t = Math.round(x.sl * x.gia); hang += t;
      x.r.querySelector('[data-ls]').textContent = c > 1 ? 'Số cái' : 'Số lượng'; x.r.querySelector('[data-lg]').textContent = c > 1 ? 'Giá 1 cái (đ)' : 'Giá (đ)';
      x.r.querySelector('[data-goi]').textContent = c > 1 && x.sl ? '= ' + soVN(Math.round(x.sl / c * 100) / 100) + ' gói' : ''; x.r.querySelector('[data-tien]').textContent = t ? dlTien(t) : ''; });
    const g0 = dlSoN($('#dlgg').value), giam = $('#dlgk').value === 'pt' ? Math.round(hang * g0 / 100) : Math.round(g0), ship = Math.round(dlSoN($('#dlsh').value)), minh = $('#dlsa').value === 'minh', tong = hang - giam + (minh ? -ship : ship), no = $('#dltt').value === 'no', nv = $('#dlnv').value;
    if (!tay) $('#dlai2').value = no ? nv : nvs.includes(toi) ? toi : '';
    $('#dlgyb').hidden = !giam; $('#dlt1').textContent = dlTien(hang); $('#dlt2').textContent = dlTien(-giam); $('#dlt3n').textContent = minh ? 'Ship mình trả' : 'Ship khách trả'; $('#dlt3').textContent = dlTien(minh ? -ship : ship); $('#dlt4').textContent = dlTien(tong);
    $('#dlai2l').textContent = no ? 'Công nợ ghi cho ai *' : 'Ai thu tiền *'; const ai = $('#dlai2').value; $('#dlkq').hidden = !ai || !tong; $('#dlkq').className = 'dlkq ' + (no ? 'no' : 'co'); $('#dlkq').textContent = no ? `Công nợ ${dlTien(tong)} ghi cho ${ai}.` : `${ai} đã thu ${dlTien(tong)}.`;
    return { hang, giam, tong };
  };
  const ganDong = (r) => { r.querySelector('[data-xoa]').onclick = () => { if (ds.children.length > 1) { r.remove(); tinh(); } else bao('Cần ít nhất 1 sản phẩm'); }; };
  ganDong(ds.firstElementChild); $('#dlthem').onclick = () => { ds.insertAdjacentHTML('beforeend', dong('')); ganDong(ds.lastElementChild); tinh(); };
  $('#dlai').querySelectorAll('button').forEach((b) => (b.onclick = () => { mua = b.dataset.m; $('#dlai').querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('#dlkh').hidden = mua === 'nv'; $('#dlnvl').textContent = mua === 'nv' ? 'Nhân viên nào mua *' : 'Khách của nhân viên nào *'; tay = false; tinh(); }));
  $('#dlks').onchange = () => { $('#dllyb').hidden = !$('#dlks').checked; $('#dlsdt').disabled = $('#dlks').checked; };
  $('#dlnv').onchange = $('#dltt').onchange = () => { tay = false; tinh(); }; $('#dlai2').onchange = () => { tay = true; tinh(); };
  khung.addEventListener('input', (e) => { $('#hl').textContent = ''; if (e.target.matches('[data-c=gia],#dlsh') || (e.target.id === 'dlgg' && $('#dlgk').value === 'd')) { const n = dlSoN(e.target.value); e.target.value = e.target.value.trim() && !isNaN(n) ? soVN(n) : ''; } tinh(); });
  $('#dlgk').onchange = tinh; $('#dldong').onclick = () => { if (dangLuu || !($('#dlten').value.trim() || doc().some((x) => x.sl)) || confirm('Bỏ phiếu đang nhập?')) dongHop(); };
  tinh();
  $('#hok').onclick = async () => {
    const L = (s) => { $('#hl').textContent = s; }, sp = doc(), t = tinh(), ks = $('#dlks').checked, khach = mua === 'khach', no = $('#dltt').value === 'no';
    if (!$('#dlng').value) return L('Chọn ngày.');
    if (khach && !$('#dlten').value.trim()) return L('Nhập tên khách.');
    if (khach && !ks && !/^(0|\+?84)\d{9}$/.test($('#dlsdt').value.replace(/[\s.\-]/g, ''))) return L('Nhập SĐT đủ 10 số, hoặc tích "Không có SĐT" và ghi lý do.');
    if (khach && ks && $('#dlly').value.trim().length < 5) return L('Ghi lý do không có SĐT (ít nhất 5 chữ).');
    if (!$('#dlnv').value) return L(khach ? 'Chọn khách của nhân viên nào.' : 'Chọn nhân viên mua.');
    if (sp.some((x) => !x.sp || !x.sl || !x.coGia)) return L('Mỗi dòng cần đủ sản phẩm, số lượng và giá. Hàng tặng thì ghi giá 0.');
    if (t.giam > t.hang) return L('Giảm giá lớn hơn tiền hàng.'); if (t.giam && !$('#dlgy').value.trim()) return L('Ghi tên ưu đãi hoặc lý do giảm.'); if (t.tong < 0) return L('Tổng đơn đang âm, xem lại giảm giá và ship.');
    if (!$('#dlai2').value) return L(no ? 'Chọn công nợ ghi cho ai.' : 'Chọn người thu tiền.');
    const d = { ngay: $('#dlng').value, loai_mua: mua, nhan_vien: $('#dlnv').value, ten_khach: $('#dlten').value, sdt: ks ? '' : $('#dlsdt').value, ly_do_sdt: ks ? $('#dlly').value : '', dia_chi: $('#dldc').value, chi_tiet: sp.map((x) => ({ sp: x.sp, sl: x.sl, gia: x.gia })), giam: dlSoN($('#dlgg').value), giam_kieu: $('#dlgk').value, ly_do_giam: $('#dlgy').value, ship: dlSoN($('#dlsh').value), ship_ai: $('#dlsa').value, thanh_toan: $('#dltt').value };
    d[no ? 'no_ai' : 'thu_ai'] = $('#dlai2').value;
    // khóa phiếu lúc đang lưu: phần đã gửi và phần trên màn hình luôn là một
    const o = [...khung.querySelectorAll('input,select,button')].filter((x) => !x.disabled && x.id !== 'dldong'); o.forEach((x) => (x.disabled = true)); dangLuu = true; L('Đang ghi vào sổ kho…');
    const k = await api('dl_ghi', { dong: d, ma_su_kien: msk }); dangLuu = false;
    if (!k.ok) { if (!khung.isConnected) return bao('Đơn lẻ chưa lưu xong: ' + k.loi); $('#hok').disabled = false; if (!k.dang_do && !/Không kết nối/.test(k.loi)) o.forEach((x) => (x.disabled = false)); return L(/Không kết nối/.test(k.loi) ? 'Mạng chậm, chưa rõ đã lưu chưa. Bấm Lưu đơn lại, không bị ghi đôi.' : k.loi); }
    if (khung.isConnected) dongHop(); bao(`Đã lưu đơn ${dlTien(k.don.tong)}`); if ($('#body') !== body || !body.querySelector('#dlmoi')) { DL_S.r = null; return; }
    if (k.don.ngay.slice(0, 7) === DL_S.thang) { DL_S.r.ds = [k.don].concat(DL_S.r.ds.filter((x) => x.ma !== k.don.ma)); DL_S.loc = ''; veDonLe(body); } else { DL_S.thang = k.don.ngay.slice(0, 7); DL_S.loc = ''; manDonLe(body); }
  };
}
/* ---------- NHẬP KHO HÀ NỘI (V-261226-19): hàng giao theo người + nhập / hủy / tặng, ghi thẳng sổ kho cũ. Số nhập theo cái như sổ cũ. ---------- */
const KH_S = { ngay: '', r: null };
const KH_O = [['di1', 'Mang đi'], ['di2', 'Chuyến 2'], ['ve_moi', 'Về mới'], ['ve_cu', 'Về cũ'], ['thu', 'Thu hồi']], KH_KIEU = { giao: 'Hàng giao', nhap: 'Nhập từ xưởng', huy: 'Hủy hàng cũ', tang: 'Tặng' };
const khGoi = (sp, sl) => { const c = ((KH_S.r && KH_S.r.cpt) || {})[boDauJ(sp)] || 0; return c > 1 && sl ? soVN(Math.round(sl / c * 100) / 100) + ' gói' : ''; };
async function manKhoHN(body) {
  KH_S.ngay = KH_S.ngay || homNay(); const ngay = KH_S.ngay;
  body.innerHTML = '<h2 class="t">Nhập kho Hà Nội</h2><div class="panel"><div class="tai">Đang tải…</div></div>'; dsChon();
  await apiDem('kh_ds', { ngay }, (r, cu) => { if ($('#body') !== body || KH_S.ngay !== ngay) return;
    if (!r.ok) { body.innerHTML = `<h2 class="t">Nhập kho Hà Nội</h2><div class="panel bad">${esc(r.loi)}</div>`; return; }
    KH_S.r = r; veKhoHN(body, cu); if (!cu) napKhoNgay(body, ngay); });
}
function veKhoHN(body, cu) { // cu: đang hiện số lần trước, chờ số mới mới cho sửa
  const r = KH_S.r, ghi = r.ghi && !chiXem() && !cu;
  const o = (sp, n) => (n ? `${soVN(n)}${khGoi(sp, n) ? `<small>${khGoi(sp, n)}</small>` : ''}` : '');
  const the = (x) => { const g = x.kieu === 'giao', cot = g ? KH_O.filter(([k]) => k === 'di1' || x.so.some((s) => s[k])) : [['sl', 'Số lượng']];
    return `<div class="panel khthe" data-kh="${esc(x.ma)}|${x.kieu}"><div class="kldau"><b>${g ? '' : KH_KIEU[x.kieu] + ' · '}${esc(x.nguoi)}</b><span class="mut">${x.one ? esc(x.nhap) + ' nhập ' + esc(x.luc) + (x.sua ? ', ' + esc(x.sua) + ' sửa' : '') : 'App kho cũ'}</span></div>
      ${x.so.length ? `<table class="khb"><tr><th>Sản phẩm</th>${cot.map((c) => `<th>${c[1]}</th>`).join('')}</tr>${x.so.map((s) => `<tr><td>${esc(s.sp)}</td>${cot.map(([k]) => `<td>${o(s.sp, s[k])}</td>`).join('')}</tr>`).join('')}</table>` : ''}
      ${x.ghi ? `<div class="mut">${esc(x.ghi)}</div>` : ''}
      ${x.huy || x.loi || (ghi && x.duoc_sua) ? `<div class="dlcuoi">${x.huy ? `<span class="st s3">Đã hủy bởi ${esc(x.huy)}</span>` : x.loi ? '<span class="st s3">Chưa ghi xong vào sổ kho, mở ra bấm Lưu lại</span>' : ''}${ghi && x.duoc_sua ? `<button class="btn nho p" data-ks>${g ? 'Ghi tiếp / sửa' : 'Sửa'}</button><button class="btn nho" data-kx>Hủy phiếu</button>` : ''}</div>` : ''}</div>`; };
  const giao = r.ds.filter((x) => x.kieu === 'giao'), nx = r.ds.filter((x) => x.kieu !== 'giao');
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Nhập kho Hà Nội</h2></div>
    <div class="klloc"><input type="date" class="o" id="khng" value="${r.ngay}" max="${homNay()}" aria-label="Ngày">${ghi ? '<button class="btn p" id="khg">+ Hàng giao</button><button class="btn p" id="khn">+ Nhập, hủy, tặng</button>' : ''}${cu ? '' : '<button class="btn" id="khz">Chép Zalo</button>'}</div>
    <div id="knkhung"></div>
    <h3 class="slde">Phiếu hàng giao</h3>${giao.map(the).join('') || '<div class="panel mut">Chưa có phiếu.</div>'}
    <h3 class="slde">Phiếu nhập, hủy, tặng</h3>${nx.map(the).join('') || '<div class="panel mut">Chưa có phiếu.</div>'}
    <p class="mut">Gồm cả phiếu nhập ở app kho cũ (chỉ xem). Đơn lẻ nhập ở mục Đơn lẻ Hà Nội.</p>`;
  $('#khng').onchange = (e) => { if (!e.target.value) return; KH_S.ngay = e.target.value; manKhoHN(body); };
  if ($('#khz')) $('#khz').onclick = zlKho;
  if ($('#khg')) { $('#khg').onclick = () => moKhoHN(body, null, 'giao'); $('#khn').onclick = () => moKhoHN(body, null, 'nhap'); }
  const tim = (b) => { const k = b.closest('[data-kh]').dataset.kh; return r.ds.find((x) => x.ma + '|' + x.kieu === k); };
  body.querySelectorAll('[data-ks]').forEach((b) => (b.onclick = () => { const x = tim(b); moKhoHN(body, x, x.kieu); }));
  body.querySelectorAll('[data-kx]').forEach((b) => (b.onclick = () => { const x = tim(b);
    hop(`<h3>Hủy phiếu · ${KH_KIEU[x.kieu]} · ${esc(x.nguoi)}</h3><p class="mut">Mọi số trên phiếu này ở sổ kho về 0. Phiếu vẫn hiện ở đây kèm tên người hủy.</p><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Hủy phiếu này</button></div>`);
    $('#hok').onclick = async (e) => { const nut = e.target; nut.disabled = true; $('#hl').textContent = 'Đang ghi vào sổ kho…'; const k = await api('kh_huy', { ma: x.ma });
      if (!k.ok) { if (nut.isConnected) { nut.disabled = false; $('#hl').textContent = k.loi; } else bao(k.loi); return; }
      if (nut.isConnected) dongHop(); bao('Đã hủy phiếu'); if ($('#body') === body) manKhoHN(body); }; }));
}
async function moKhoHN(body, x, kieu0, san) { // san: số điền sẵn cho phiếu mới (nhận hàng Thanh Hóa gửi)
  await dsChon(); const ct = (DS_CHON && DS_CHON.nguoi_ct) || [], sps = (DS_CHON && DS_CHON.san_pham) || [], msk = taoMsk(), toi = S.toi.ten_goi, giao = kieu0 === 'giao';
  if (!sps.length || !ct.length) return bao('Chưa tải được danh mục. Thử lại sau vài giây.');
  const gv = ct.filter((n) => boDauJ(n.cv).includes('giao van')).map((n) => n.g), khac = ct.map((n) => n.g).filter((g) => !gv.includes(g));
  let kieu = kieu0, dangLuu = false, vanLuu = false, chuyen2 = !!(x && x.so.some((s) => s.di2));
  const oSo = (k, nhan, v) => `<label data-o="${k}" ${k === 'di2' && !chuyen2 ? 'hidden' : ''}><span>${nhan}</span><input class="o" data-c="${k}" inputmode="decimal" autocomplete="off" value="${v ? String(v).replace('.', ',') : ''}"><small class="mut" data-g></small></label>`;
  const dong = (s) => `<div class="hdr khsp"><div class="hdr1"><select class="o" data-c="sp" aria-label="Sản phẩm">${dlOpt(s.sp && !sps.includes(s.sp) ? [s.sp].concat(sps) : sps, s.sp, '— Chọn sản phẩm —')}</select><button class="btn nho" type="button" data-xoa aria-label="Bỏ sản phẩm">✕</button></div>
    <div class="${giao ? 'kh4' : 'dl2'}">${giao ? KH_O.map(([k, n]) => oSo(k, n, s[k])).join('') : oSo('sl', 'Số lượng', s.sl)}</div></div>`;
  const macDinh = sps.find((s) => boDauJ(s) === 'nem chua') || '';
  hop(`<h3><span id="khtd">${giao ? 'Phiếu hàng giao' : x ? KH_KIEU[kieu] : 'Nhập, hủy, tặng'}</span>${x ? ' · ' + esc(x.nguoi) : ''}</h3>
    ${x ? `<p class="mut">Ngày ${esc(ddmmJ(KH_S.r.ngay))} · ${esc(x.nhap)} nhập</p>` : `${giao ? '' : `<div class="seg khseg" id="khk">${['nhap', 'huy', 'tang'].map((k) => `<button type="button" data-k="${k}" class="${k === kieu ? 'on' : ''}" aria-pressed="${k === kieu}">${KH_KIEU[k]}</button>`).join('')}</div>`}
    <label for="khd">Ngày *</label><input type="date" class="o" id="khd" value="${KH_S.r.ngay}" min="${KH_S.r.tu}" max="${homNay()}">
    <label for="khai" id="khail">${giao ? 'Người giao *' : 'Người nhập hàng *'}</label><select class="o" id="khai">${giao ? `<option value="">Chọn người giao</option><optgroup label="Giao vận">${dlOpt(gv, '')}</optgroup><optgroup label="Người khác">${dlOpt(khac, '')}</optgroup>` : dlOpt(ct.map((n) => n.g), toi, 'Chọn người')}</select>`}
    <label>Sản phẩm * <span class="mut">(nem chua, nem vuông, nem nướng nhập theo cái)</span></label><div id="khds">${(x && x.so.length ? x.so : san || [{ sp: macDinh }]).map(dong).join('')}</div>
    <button class="btn nho" type="button" id="khthem">+ Thêm sản phẩm</button> ${giao ? `<button class="btn nho" type="button" id="khc2" ${chuyen2 ? 'hidden' : ''}>+ Lấy thêm chuyến 2</button>` : ''}
    <label for="khgc" id="khgcl">${kieu === 'tang' ? 'Tặng ai, lý do *' : 'Ghi chú'}</label><input class="o" id="khgc" maxlength="200" autocomplete="off" value="${x ? esc(x.ghi || '') : ''}">
    <div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" type="button" id="khdong">Đóng</button><button class="btn p" id="hok">Lưu phiếu</button></div>`);
  const h = $('#hop'), ds = $('#khds'), khung = h.querySelector('.k2'), L = (s) => { $('#hl').textContent = s; };
  h.onclick = null; // chạm nhầm ra ngoài không mất phiếu đang nhập
  const oMan = () => $('#body') === body && !!body.querySelector('#khng'); // mở từ nút nhập nhanh thì đứng nguyên màn đang xem
  const oThay = () => giao ? KH_O.map((o) => o[0]) : ['sl'];
  const doc = () => [...ds.querySelectorAll('.khsp')].map((r) => { const s = { sp: r.querySelector('[data-c=sp]').value }; oThay().forEach((k) => { const v = r.querySelector(`[data-c=${k}]`).value.trim(); s[k] = dlSoN(v); if (v && !/^[\d.\s]*(,\d+)?$/.test(v)) s.sai = 1; }); return s; });
  const tinh = () => [...ds.querySelectorAll('.khsp')].forEach((r) => { const sp = r.querySelector('[data-c=sp]').value; r.querySelectorAll('[data-o]').forEach((l) => { l.querySelector('[data-g]').textContent = khGoi(sp, dlSoN(l.querySelector('input').value)); }); });
  const doi = () => { if (vanLuu) { vanLuu = false; $('#hok').textContent = 'Lưu phiếu'; L(''); } tinh(); };
  ds.oninput = ds.onchange = doi; if (!x) $('#khd').onchange = $('#khai').onchange = doi;
  ds.onclick = (e) => { const b = e.target.closest('[data-xoa]'); if (!b) return; if (ds.children.length > 1) { b.closest('.khsp').remove(); doi(); } else bao('Cần ít nhất 1 sản phẩm'); };
  $('#khthem').onclick = () => { ds.insertAdjacentHTML('beforeend', dong({ sp: '' })); tinh(); };
  if ($('#khc2')) $('#khc2').onclick = (e) => { chuyen2 = true; e.target.hidden = true; ds.querySelectorAll('[data-o=di2]').forEach((l) => (l.hidden = false)); };
  const datKieu = (b) => { kieu = b.dataset.k; $('#khtd').textContent = { nhap: 'Nhập kho', huy: 'Hủy hàng', tang: 'Hàng tặng' }[kieu]; $('#khgcl').textContent = kieu === 'tang' ? 'Tặng ai, lý do *' : 'Ghi chú'; $('#khk').querySelectorAll('button').forEach((n) => { n.classList.toggle('on', n === b); n.setAttribute('aria-pressed', n === b); }); $('#khail').textContent = { nhap: 'Người nhập hàng *', huy: 'Hàng hủy của ai *', tang: 'Ai tặng *' }[kieu]; $('#khai').value = kieu === 'nhap' && ct.some((n) => n.g === toi) ? toi : ''; doi(); };
  if ($('#khk')) { $('#khk').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) datKieu(b); }; datKieu($(`#khk [data-k=${kieu}]`)); }
  if (giao && !x) $('#khai').onchange = () => { doi(); // người này đã có phiếu trong ngày: mở tiếp phiếu đó thay vì lập phiếu thứ hai
    const r = KH_S.r, ph = $('#khd').value === r.ngay && r.ds.find((y) => y.kieu === 'giao' && y.one && !y.huy && y.duoc_sua && y.nguoi === $('#khai').value); if (!ph) return;
    if (doc().some((s) => oThay().some((k) => s[k]))) return L(ph.nguoi + ' đã có phiếu hôm đó. Đóng phiếu này rồi mở phiếu cũ để ghi tiếp.'); moKhoHN(body, ph, 'giao'); bao('Mở phiếu đã có của ' + ph.nguoi); };
  $('#khdong').onclick = () => { if (dangLuu) return bao('Đang ghi vào sổ kho, đợi vài giây.'); dongHop(); if (oMan()) manKhoHN(body); };
  tinh();
  $('#hok').onclick = async () => {
    if (dangLuu) return; const so = doc();
    if (!x && !$('#khd').value) return L('Chọn ngày.'); if (!x && !$('#khai').value) return L(giao ? 'Chọn người giao.' : 'Chọn người.');
    if (so.some((s) => s.sai)) return L('Có ô số lượng gõ chưa đúng.');
    const co = so.filter((s) => oThay().some((k) => s[k])); if (co.some((s) => !s.sp)) return L('Có dòng chưa chọn sản phẩm.'); if (!co.length) return L('Nhập ít nhất 1 số lượng.');
    if (new Set(co.map((s) => s.sp)).size < co.length) return L('Một sản phẩm đang có 2 dòng, gộp lại 1 dòng.'); if (kieu === 'tang' && !$('#khgc').value.trim()) return L('Ghi tặng ai hoặc lý do tặng.');
    const d = { so: co, ghi_chu: $('#khgc').value }; if (!x) Object.assign(d, { ngay: $('#khd').value, kieu, nguoi: $('#khai').value });
    const o = [...khung.querySelectorAll('input,select,button')].filter((n) => !n.disabled && n.id !== 'khdong'); o.forEach((n) => (n.disabled = true)); dangLuu = true; L('Đang ghi vào sổ kho…');
    const k = await api('kh_ghi', Object.assign({ dong: d }, x ? { ma: x.ma, ky: x.ky } : { ma_su_kien: msk, van_luu: vanLuu })); dangLuu = false;
    if (!k.ok) {
      if (!khung.isConnected) return bao('Phiếu kho chưa lưu xong: ' + k.loi); $('#hok').disabled = false; const mang = /Không kết nối/.test(k.loi); // chưa rõ đã lưu chưa thì giữ khóa ô số, chỉ cho bấm lại
      if (!k.dang_do && !mang) o.forEach((n) => (n.disabled = false)); if (k.hoi) { vanLuu = true; $('#hok').textContent = 'Vẫn lưu thêm'; }
      return L(mang ? 'Mạng chậm, chưa rõ đã lưu chưa. Bấm Lưu phiếu lại, không bị ghi đôi.' : k.loi);
    }
    if (khung.isConnected) dongHop(); bao('Đã lưu phiếu vào sổ kho'); if (!oMan()) return; if (!x) KH_S.ngay = d.ngay; manKhoHN(body);
  };
}
/* ---------- CHÉP TIN ZALO như app kho cũ (V-261230-03): soạn sẵn tin từ phiếu đang xem, sửa được rồi chép ---------- */
const zlVach = '\n----------\n', zlSo = (sp, n) => { const g = khGoi(sp, n); return soVN(n) + (g ? ` cái (${g})` : ' gói'); };
function zlGiao(r) { const ds = r.ds.filter((x) => x.kieu === 'giao' && !x.huy), T = { di1: 'đi', di2: 'đi chuyến 2', ve_moi: 'về mới', ve_cu: 'về cũ', thu: 'thu hồi' };
  return ds.length ? `HÀNG GIAO NGÀY ${ddmmJ(r.ngay)}${zlVach}` + ds.map((x, i) => [`${i + 1}. ${x.nguoi}`].concat(x.so.map((c) => `  ${c.sp}: ${KH_O.filter(([k]) => c[k]).map(([k]) => `${T[k]} ${zlSo(c.sp, c[k])}`).join(', ')}`), x.ghi ? '  ' + x.ghi : []).join('\n')).join('\n') : ''; }
function zlNhap(r) { const ds = r.ds.filter((x) => x.kieu !== 'giao' && !x.huy);
  return ds.length ? `NHẬP, HỦY, TẶNG NGÀY ${ddmmJ(r.ngay)}${zlVach}` + ds.map((x, i) => [`${i + 1}. ${KH_KIEU[x.kieu]}, ${x.nguoi}`].concat(x.so.map((c) => `  ${c.sp}: ${zlSo(c.sp, c.sl)}`), x.ghi ? '  ' + x.ghi : []).join('\n')).join('\n') : ''; }
function zlTon(r, x) { const dem = x && x.ok ? x.ton.filter((t) => t.dem != null) : []; if (!dem.length) return '';
  const lech = dem.filter((t) => t.lech), con = x.ton.length - dem.length, moc = dem.some((t) => t.tinh != null);
  return `KIỂM TỒN KHO HÀ NỘI NGÀY ${ddmmJ(r.ngay)}\n${dem[0].nguoi} kiểm lúc ${dem[0].luc}, tính theo gói${zlVach}` + dem.map((t) => `  ${t.sp}${t.loai === 'cu' ? ' (cũ)' : ''}: ${knG(t.sp, t.dem)}${t.lech ? `, ${t.lech > 0 ? 'thừa' : 'thiếu'} ${knG(t.sp, Math.abs(t.lech))}` : ''}`).join('\n') + (moc ? `${zlVach}${lech.length ? `Lệch ${lech.length} dòng` : 'Không lệch'}` : '') + (con ? `\nChưa đếm: ${con} dòng` : ''); }
function zlLe(ds, ngay) { const l = ds.filter((x) => x.ngay === ngay && !x.huy); return l.length ? `ĐƠN LẺ NGÀY ${ddmmJ(ngay)}${zlVach}` + l.map((x, i) => [`${i + 1}. ${x.khach}${x.sdt ? ' - ' + x.sdt : ''}`, `  NV: ${x.nv || x.nhap} | ${x.thu ? `${x.thu} đã thu, ${x.tt.toLowerCase()}` : 'Công nợ của ' + x.no}`].concat(x.ct.map((c) => `  ${c.sp}: ${soVN(c.sl)} x ${soVN(c.gia)}`), x.giam ? `  Giảm: ${dlTien(x.giam)}` : [], x.ship ? `  Ship: ${dlTien(x.ship)}, ${x.ship_ai === 'minh' ? 'mình trả' : 'khách trả'}` : [], `  Tổng: ${dlTien(x.tong)}`, x.dc ? '  ĐC: ' + x.dc : []).join('\n')).join('\n') + `${zlVach}${l.length} đơn, tổng ${dlTien(l.reduce((a, x) => a + x.tong, 0))}` : ''; }
/** muc: [[tên nút, tin soạn sẵn]] */
function moZalo(muc) {
  const co = muc.filter((m) => m[1]); if (!co.length) return bao('Ngày này chưa có phiếu để chép.');
  hop(`<h3>Chép tin gửi Zalo</h3>${co.length > 1 ? `<div class="seg khseg" id="zlk">${co.map((m, i) => `<button type="button" data-z="${i}" class="${i ? '' : 'on'}" aria-pressed="${!i}">${esc(m[0])}</button>`).join('')}</div>` : ''}<label for="zlt">Nội dung tin (sửa được)</label><textarea class="o" id="zlt" rows="14"></textarea><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="zlc">Chép tin</button></div>`);
  const o = $('#zlt'); o.value = co[0][1];
  if ($('#zlk')) $('#zlk').onclick = (e) => { const b = e.target.closest('[data-z]'); if (!b) return; $('#zlk').querySelectorAll('button').forEach((n) => { n.classList.toggle('on', n === b); n.setAttribute('aria-pressed', n === b); }); o.value = co[b.dataset.z][1]; o.scrollTop = 0; };
  $('#zlc').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(o.value); ok = true; } catch (e) { o.focus(); o.select(); try { ok = document.execCommand('copy'); } catch (x) {} }
    if (ok) { dongHop(); bao('Đã chép, mở Zalo rồi dán'); } else bao('Máy không cho chép. Giữ tay vào ô rồi chọn Sao chép.'); };
}
function zlKho() { if (!KN_S.x) return bao('Đang tải số kiểm tồn, đợi vài giây rồi bấm lại.'); const r = KH_S.r, g = zlGiao(r), n = zlNhap(r), t = zlTon(r, KN_S.x); moZalo([['Cả ngày', [g, n, t].filter(Boolean).length > 1 ? [g, n, t].filter(Boolean).join('\n\n') : ''], ['Hàng giao', g], ['Nhập, hủy, tặng', n], ['Kiểm tồn', t]]); }
/* ---------- KHO THEO NGÀY (V-261226-20): nhận hàng · kiểm tồn · lệch, nằm trên màn Nhập kho Hà Nội. Máy chủ tính theo cái, màn hình hiện theo gói. ---------- */
const KN_S = { x: null, l: null, mo: {} };
const knCpt = (sp) => ((KN_S.x && KN_S.x.cpt) || {})[boDauJ(sp)] || 1, knSo = (n) => soVN(Math.round(n * 100) / 100), knG = (sp, n) => knSo(n / knCpt(sp));
const knLechO = (n) => (n ? `<b class="knx">${n > 0 ? '+' : '−'}${knSo(Math.abs(n))}</b>` : '<span class="knk">Đủ</span>');
function knKhoi(id, ten, tt, xau, trong) { return `<details class="panel khthe knk0" data-kn="${id}" ${KN_S.mo[id] ? 'open' : ''}><summary><b>${ten}</b><span class="st ${xau === 2 ? 's3' : xau ? 's2' : 's1'}">${tt}</span></summary>${trong}</details>`; }
async function napKhoNgay(body, ngay) {
  const con = () => $('#body') === body && KH_S.ngay === ngay; KN_S.x = KN_S.l = null;
  api('kng_xem', { ngay }).then((r) => { if (con()) { KN_S.x = r; veKhoNgay(body); } }); knSoLech(body, ngay);
}
async function knSoLech(body, ngay) { KN_S.l = null; veKhoNgay(body); const r = await api('kng_lech', { ngay }); if ($('#body') === body && KH_S.ngay === ngay) { KN_S.l = r; veKhoNgay(body); } }
function veKhoNgay(body) {
  const o = $('#knkhung'); if (!o || $('#body') !== body) return; const x = KN_S.x, l = KN_S.l, ghi = KH_S.r && KH_S.r.ghi && !chiXem(), cho = '<div class="tai">Đang tải…</div>', loi = (r) => `<div class="mut">${esc(r.loi)}</div>`;
  const TEN = { moi: 'mới', cu: 'cũ' }; let a, b, c;
  if (!x || !x.ok) { const t = x ? loi(x) : cho, s = x ? 'Chưa đọc được' : 'Đang tải'; a = knKhoi('nhan', '1. Nhận hàng', s, 1, t); b = knKhoi('ton', '2. Kiểm tồn', s, 1, t); }
  else {
    const lech = x.nhan.filter((r) => r.gui !== r.nhan), thieu = x.nhan.filter((r) => r.gui > r.nhan), chua = x.nhan.length && x.nhan.every((r) => !r.nhan), coGui = x.nhan.some((r) => r.gui);
    a = knKhoi('nhan', '1. Nhận hàng', x.loi_gui ? 'Chưa đọc được sổ Thanh Hóa' : !coGui ? (x.nhan.length ? 'Thanh Hóa chưa ghi gửi' : 'Chưa có hàng gửi') : chua ? 'Chưa nhận' : lech.length ? `Lệch ${lech.length} sản phẩm` : 'Đủ', x.loi_gui || !coGui || chua ? 1 : lech.length ? 2 : 0,
      `${x.loi_gui ? `<div class="mut">${esc(x.loi_gui)}</div>` : ''}${x.nhan.length ? `<table class="khb"><tr><th>Sản phẩm</th><th>TH gửi</th><th>Đã nhận</th><th>Lệch</th></tr>${x.nhan.map((r) => `<tr><td>${esc(r.sp)}${r.la ? '<small>Tên Thanh Hóa ghi khác danh mục</small>' : ''}</td><td>${knG(r.sp, r.gui)}${knCpt(r.sp) > 1 ? `<small>${soVN(r.gui)} cái</small>` : ''}</td><td>${knG(r.sp, r.nhan)}</td><td>${knLechO((r.nhan - r.gui) / knCpt(r.sp))}</td></tr>`).join('')}</table>` : ''}
      ${ghi && thieu.length ? `<div class="dlcuoi"><button class="btn p" id="knnhan">${chua ? 'Nhận hàng' : 'Nhận phần còn thiếu'}</button><span class="mut">Điền sẵn số Thanh Hóa gửi, đếm lại rồi lưu.</span></div>` : ''}`);
    const dem = x.ton.filter((r) => r.dem != null), sai = dem.filter((r) => r.lech), moc = x.ton.some((r) => r.moc);
    b = knKhoi('ton', '2. Kiểm tồn', !dem.length ? (moc ? 'Chưa kiểm' : 'Chưa có mốc đầu') : sai.length ? `Lệch ${sai.length} dòng` : moc ? 'Đủ' : 'Đã đếm mốc đầu', !dem.length ? 1 : sai.length ? 2 : 0,
      `${moc || dem.length ? '' : '<p class="mut">Đếm toàn bộ kho một lần để làm mốc. Từ ngày sau app tự tính số phải còn.</p>'}<table class="khb"><tr><th>Sản phẩm</th><th>Sổ tính</th><th>Đếm được</th><th>Lệch</th></tr>${x.ton.map((r) => `<tr><td>${esc(r.sp)} <span class="mut">${TEN[r.loai]}</span></td><td>${r.tinh == null ? '<span class="mut">chưa có mốc</span>' : knG(r.sp, r.tinh)}</td><td>${r.dem == null ? '' : knG(r.sp, r.dem)}</td><td>${r.lech == null ? '' : knLechO(r.lech / knCpt(r.sp))}</td></tr>`).join('')}</table>
      ${dem.length ? `<div class="mut">${esc(dem[0].nguoi)} kiểm lúc ${esc(dem[0].luc)}. Số tính theo gói.</div>` : ''}${x.kiem && !chiXem() ? `<div class="dlcuoi"><button class="btn p" id="knkiem">${dem.length ? 'Sửa số đếm' : 'Kiểm tồn'}</button></div>` : ''}`);
  }
  const NH = { khop: ['Khớp', 'knk'], lech: ['Lệch', 'knx'], chua_ve: ['Chưa ghi hàng về', 'mut'], chua_kho: ['Kho chưa ghi phiếu', 'knx'], chua_vd: ['Chưa có vận đơn', 'mut'] };
  if (!l || !l.ok) c = knKhoi('lech', '3. Lệch với vận đơn', l ? 'Chưa so được' : 'Đang so', 1, (l ? loi(l) : cho) + (l ? '<div class="dlcuoi"><button class="btn nho" id="knlai">So lại</button></div>' : ''));
  else { const sai = l.ds.filter((r) => r.tt === 'lech' || r.tt === 'chua_kho'), treo = l.ds.filter((r) => /^chua_(ve|vd)$/.test(r.tt));
    c = knKhoi('lech', '3. Lệch với vận đơn', !l.ds.length ? 'Chưa có hàng giao' : sai.length ? `Lệch ${sai.length} người` : treo.length ? `Chờ ${treo.length} người` : 'Khớp', !l.ds.length || (!sai.length && treo.length) ? 1 : sai.length ? 2 : 0,
      `${l.ds.length ? `<table class="khb"><tr><th>Người giao</th><th>Kho xuất</th><th>Vận đơn</th><th>Kết quả</th></tr>${l.ds.map((r, i) => `<tr><td>${esc(r.nv)}</td><td>${knSo(r.kho)}</td><td>${knSo(r.vd)}</td><td>${r.ds.length ? `<button class="btn nho" data-knl="${i}">${NH[r.tt][0]}${r.tt === 'lech' && r.kho !== r.vd ? ' ' + (r.kho > r.vd ? '+' : '−') + knSo(Math.abs(r.kho - r.vd)) : ''}</button>` : `<span class="${NH[r.tt][1]}">${NH[r.tt][0]}</span>`}</td></tr>`).join('')}</table>` : ''}
      <div class="dlcuoi"><span class="mut">So lúc ${esc(l.luc)}, tính theo gói.</span><button class="btn nho" id="knlai">So lại</button></div>`); }
  o.innerHTML = a + b + c;
  o.querySelectorAll('details').forEach((d) => (d.ontoggle = () => { if (d.isConnected) KN_S.mo[d.dataset.kn] = d.open; }));
  if ($('#knlai')) $('#knlai').onclick = () => knSoLech(body, KH_S.ngay);
  if ($('#knnhan')) $('#knnhan').onclick = () => moKhoHN(body, null, 'nhap', x.nhan.filter((r) => r.gui > r.nhan).map((r) => ({ sp: r.la ? '' : r.sp, sl: r.gui - r.nhan })));
  if ($('#knkiem')) $('#knkiem').onclick = () => moKiemKho(body);
  o.querySelectorAll('[data-knl]').forEach((n) => (n.onclick = () => { const r = l.ds[n.dataset.knl], ph = KH_S.r && KH_S.r.ds.find((y) => y.kieu === 'giao' && y.one && !y.huy && y.duoc_sua && boDauJ(y.nguoi) === boDauJ(r.nv));
    hop(`<h3>${esc(r.nv)} · ngày ${esc(ddmmJ(l.ngay))}</h3><table class="khb"><tr><th>Sản phẩm</th><th>Kho</th><th>Vận đơn</th><th>Lệch</th></tr>${r.ds.map((d) => `<tr><td>${esc(d.sp)}<small>${esc({ 'Kho lệch': 'Hàng giao', 'Đổi khác kho': 'Hàng đổi', 'Thu hồi khác kho': 'Thu hồi' }[d.loai] || d.loai)}</small></td><td>${knSo(d.kho)}</td><td>${knSo(d.vd)}</td><td>${knLechO(d.chenh)}</td></tr>`).join('')}</table>
      ${r.tt === 'chua_ve' ? '<p class="mut">Người này chưa ghi hàng về, ghi xong rồi so lại.</p>' : ''}<p class="mut">Đếm lại phiếu kho trước. Kho đúng mà vẫn lệch thì nhờ người giao xem lại vận đơn.</p><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button>${ph && ghi ? '<button class="btn p" id="knmo">Mở phiếu kho</button>' : ''}</div>`);
    if ($('#knmo')) $('#knmo').onclick = () => { dongHop(); moKhoHN(body, ph, 'giao'); }; }));
}
async function moKiemKho(body) {
  await dsChon(); const x = KN_S.x, sps = (DS_CHON && DS_CHON.san_pham) || []; if (!x || !x.ok) return;
  const dong = (r) => { const c = knCpt(r.sp); return `<div class="knd" data-sp="${esc(r.sp)}" data-l="${r.loai}"><div><b>${esc(r.sp)}</b> ${r.loai === 'cu' ? 'cũ' : 'mới'}<small class="mut">${r.tinh == null ? 'Chưa có mốc' : 'Sổ tính ' + knSo(r.tinh / c) + (c > 1 ? ' gói' : '')}</small></div><input class="o" inputmode="decimal" autocomplete="off" aria-label="Số đếm ${esc(r.sp)}" placeholder="${c > 1 ? 'gói' : 'SL'}" value="${r.dem == null ? '' : String(Math.round(r.dem / c * 100) / 100).replace('.', ',')}"><span class="knl" data-k></span></div>`; };
  hop(`<h3>Kiểm tồn · cuối ngày ${esc(ddmmJ(x.ngay))}</h3><p class="mut">Đếm khi hàng đã về hết và trước khi xuất hàng ngày sau. Đếm theo gói, còn lẻ thì gõ số lẻ, ví dụ 41,5. Hết hàng gõ 0.</p>
    ${x.chua_ve.length ? `<div class="dlkq no">${esc(x.chua_ve.join(', '))} chưa ghi hàng về. Đếm lúc này số sẽ lệch.</div>` : ''}
    <div id="knds">${x.ton.map(dong).join('')}</div>
    <div class="knt"><select class="o" id="knsp" aria-label="Thêm sản phẩm">${dlOpt(sps, '', '+ Thêm sản phẩm')}</select><select class="o" id="knlo" aria-label="Mới hay cũ"><option value="moi">mới</option><option value="cu">cũ</option></select><button class="btn nho" type="button" id="knthem">Thêm</button></div>
    <div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" type="button" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Lưu kiểm tồn</button></div>`);
  $('#hop').onclick = null; const ds = $('#knds'), L = (s) => { $('#hl').textContent = s; };
  const doc = () => [...ds.querySelectorAll('.knd')].map((r) => { const v = r.querySelector('input').value.trim(), sp = r.dataset.sp, t = x.ton.find((y) => y.sp === sp && y.loai === r.dataset.l); return { r, sp, loai: r.dataset.l, v, sai: v && !/^\d[\d.\s]*(,\d+)?$/.test(v), dem: Math.round(dlSoN(v) * knCpt(sp) * 100) / 100, tinh: t && t.tinh }; });
  const tinh = () => doc().forEach((d) => { d.r.querySelector('[data-k]').innerHTML = d.v && !d.sai && d.tinh != null ? knLechO((d.dem - d.tinh) / knCpt(d.sp)) : ''; });
  ds.oninput = tinh; tinh();
  $('#knthem').onclick = () => { const sp = $('#knsp').value, loai = $('#knlo').value; if (!sp) return bao('Chọn sản phẩm'); if (doc().some((d) => d.sp === sp && d.loai === loai)) return bao('Sản phẩm này đã có trong danh sách'); ds.insertAdjacentHTML('beforeend', dong({ sp, loai })); $('#knsp').value = ''; ds.lastElementChild.querySelector('input').focus(); };
  $('#hok').onclick = async (e) => {
    const nut = e.target, d = doc(), co = d.filter((y) => y.v); if (d.some((y) => y.sai)) return L('Có ô gõ chưa đúng số.'); if (!co.length) return L('Gõ số đếm được của ít nhất 1 sản phẩm.');
    const thieu = d.length - co.length; if (thieu && !nut.dataset.ok) { nut.dataset.ok = 1; nut.textContent = 'Vẫn lưu'; return L(`Còn ${thieu} dòng chưa đếm. Hết hàng thì gõ 0. Bấm Vẫn lưu nếu chưa đếm các dòng đó.`); }
    nut.disabled = true; L('Đang lưu…'); const k = await api('kng_kiem', { ngay: x.ngay, dong: co.map((y) => ({ sp: y.sp, loai: y.loai, dem: y.dem })) });
    if (!k.ok) { if (nut.isConnected) { nut.disabled = false; L(k.loi); } else bao('Chưa lưu kiểm tồn: ' + k.loi); return; }
    if (nut.isConnected) dongHop(); bao('Đã lưu kiểm tồn'); x.ton = k.ton; KN_S.mo.ton = true; if (KN_S.x === x) veKhoNgay(body);
  };
}
async function manBanDo(body) {
  body.innerHTML = '<h2 class="t">Bản đồ cửa hàng</h2><div class="panel"><div class="tai">Đang tải bản đồ…</div></div>';
  const [r] = await Promise.all([api('ban_do_ch'), napLeaflet().catch(() => null)]);
  if ($('#body') !== body) return;
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  if (!window.L) { body.innerHTML = '<div class="panel bad">Không tải được thư viện bản đồ (kiểm tra mạng).</div>'; return; }
  const toi = S.toi || {}, laToi = (x) => [x.ql, x.sale, x.giao].some((t) => t && (boDauJ(t) === boDauJ(toi.ten_goi) || boDauJ(t) === boDauJ(toi.ten)));
  const soNgay = (d) => (d ? Math.round((Date.parse(r.hom_nay) - Date.parse(d)) / 864e5) : 999);
  const mau = (x) => (/dung|ngung|dong/.test(boDauJ(x.tt)) ? '#9aa5a0' : soNgay(x.giao_cuoi) <= 7 ? '#1e9e5a' : soNgay(x.giao_cuoi) <= 14 ? '#f0a020' : '#d64545');
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Bản đồ cửa hàng</h2><span class="sp"></span>
      <button class="btn nho ${BD_S.cuaToi ? 'p' : ''}" id="bdtoi">Cửa hàng của tôi</button><button class="btn nho ${BD_S.cuaToi ? '' : 'p'}" id="bdhet">Tất cả</button><button class="btn nho" id="bdvt">📍 Tôi đang ở đâu</button></div>
    <p class="mut"><span style="color:#1e9e5a">●</span> giao ≤ 7 ngày · <span style="color:#f0a020">●</span> 8–14 ngày · <span style="color:#d64545">●</span> > 14 ngày / chưa giao · <span style="color:#9aa5a0">●</span> dừng bán. <span id="bddem"></span></p>
    <div id="bdsai"></div><div id="bdthieu"></div><div id="bdmap" style="height:62vh;border-radius:10px;overflow:hidden;position:relative;z-index:0"></div>`;
  veGhimSai(body);
  const map = L.map('bdmap').setView([21.028, 105.834], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  const lop = L.layerGroup().addTo(map);
  const ve = () => {
    lop.clearLayers();
    const ds = r.ds.filter((x) => !BD_S.cuaToi || laToi(x)), co = ds.filter((x) => x.lat), diem = [];
    co.forEach((x) => {
      const m = L.circleMarker([x.lat, x.lng], { radius: 7, color: '#fff', weight: 1.5, fillColor: mau(x), fillOpacity: 0.95 }).addTo(lop); diem.push([x.lat, x.lng]);
      m.bindPopup(`<b>${esc(x.ten)}</b><br>${esc([x.quan, x.dia_chi].filter(Boolean).join(' · '))}<br>${esc(x.tt || '')}<br>Giao cuối: ${x.giao_cuoi ? esc(ddmmJ(x.giao_cuoi)) + ` (${soNgay(x.giao_cuoi)} ngày)` : 'chưa có (62 ngày)'} · Ghé cuối: ${x.ghe_cuoi ? esc(ddmmJ(x.ghe_cuoi)) : '—'}<br>Sale: ${esc(x.ql || '—')} · Giao: ${esc(x.giao || '—')}<br>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lng}" target="_blank" rel="noopener">Chỉ đường</a> · <a href="#" data-lendon="${esc(x.ten)}">Lên đơn</a> · <a href="#" data-gsai="${esc(x.id)}">Báo ghim sai</a>`);
    });
    if (diem.length) map.fitBounds(diem, { padding: [20, 20], maxZoom: 15 });
    const thieu = ds.filter((x) => !x.lat && !/dung|ngung|dong/.test(boDauJ(x.tt)));
    $('#bddem').textContent = `${co.length} cửa hàng trên bản đồ · ${thieu.length} cửa hàng đang bán chưa có tọa độ.`;
    $('#bdthieu').innerHTML = thieu.length ? `<div class="panel"><h3>Chưa có tọa độ (${thieu.length}) — đứng tại cửa hàng bấm "Ghim tại đây"</h3><input class="o" id="bdtim" placeholder="Tìm tên cửa hàng, quận…" value="${esc(BD_S.tim)}"><div class="cuon" style="max-height:30vh"><table><tbody>${thieu.map((x) => `<tr data-tk="${esc(boDauJ(x.ten + ' ' + (x.quan || '') + ' ' + (x.dia_chi || '')))}"><td><b>${esc(x.ten)}</b><br><span class="mut">${esc([x.quan, x.dia_chi].filter(Boolean).join(' · '))}</span></td><td class="mut">${esc(x.ql || '')}</td><td><button class="btn nho" data-ghim="${esc(x.id)}">Ghim tại đây</button> <button class="btn nho" data-link="${esc(x.id)}">Dán link</button></td></tr>`).join('')}</tbody></table></div></div>` : '';
    const oT = $('#bdtim'), locT = () => $('#bdthieu').querySelectorAll('[data-tk]').forEach((d) => (d.hidden = !d.dataset.tk.includes(boDauJ(BD_S.tim.trim()))));
    if (oT) { oT.oninput = () => { BD_S.tim = oT.value; locT(); }; locT(); }
    $('#bdthieu').querySelectorAll('[data-ghim]').forEach((b) => (b.onclick = async () => {
      const x = r.ds.find((y) => y.id === b.dataset.ghim); if (!confirm(`Ghim vị trí hiện tại của anh/chị làm tọa độ "${x.ten}"?\nChỉ bấm khi đang đứng tại cửa hàng.`)) return;
      b.disabled = true; b.textContent = 'Đang lấy GPS…'; const g = await layGPS((ss) => (b.textContent = `GPS ±${soVN(ss)} m…`));
      if (g.loi) { bao(g.loi); b.disabled = false; b.textContent = 'Ghim tại đây'; return; }
      const k = await api('ghim_toa_do', { cua_hang_id: x.id, lat: g.lat, lng: g.lng, sai_so: g.sai_so });
      if (!k.ok) { bao(k.loi); b.disabled = false; b.textContent = 'Ghim tại đây'; return; }
      x.lat = g.lat; x.lng = g.lng; bao('Đã ghim ' + x.ten + (k.loi_cu ? ' — app cũ: ' + k.loi_cu : '')); ve();
    }));
    $('#bdthieu').querySelectorAll('[data-link]').forEach((b) => (b.onclick = async () => {
      const x = r.ds.find((y) => y.id === b.dataset.link), s = (prompt(`Dán link Google Maps hoặc toạ độ của "${x.ten}":`) || '').trim(); if (!s) return;
      b.disabled = true; b.textContent = 'Đang đọc…';
      const k = await api('ghim_toa_do', { cua_hang_id: x.id, link: s });
      if (!k.ok) { bao(k.loi); b.disabled = false; b.textContent = 'Dán link'; return; }
      [x.lat, x.lng] = k.toa_do.split(',').map(Number); bao('Đã ghim ' + x.ten + (k.loi_cu ? ' — app cũ: ' + k.loi_cu : '')); ve();
    }));
  };
  map.on('popupopen', (e) => { const g = e.popup.getElement().querySelector('[data-gsai]'); if (g) g.onclick = (ev) => { ev.preventDefault(); const x = r.ds.find((y) => y.id === g.dataset.gsai); formGhim({ id: x.id, ten: x.ten, td: x.lat + ',' + x.lng }, true, (k) => { if (k.toa_do && $('#body') === body) { [x.lat, x.lng] = k.toa_do.split(',').map(Number); ve(); } }); }; });
  map.on('popupopen', (e) => { const a = e.popup.getElement().querySelector('[data-lendon]'); if (a) a.onclick = (ev) => { ev.preventDefault(); manLenDon(body, a.dataset.lendon); }; });
  $('#bdtoi').onclick = () => { BD_S.cuaToi = true; manBanDo(body); }; $('#bdhet').onclick = () => { BD_S.cuaToi = false; manBanDo(body); };
  $('#bdvt').onclick = async () => { const g = await layGPS(); if (g.loi) return bao(g.loi); L.circleMarker([g.lat, g.lng], { radius: 9, color: '#1f6feb', fillColor: '#1f6feb', fillOpacity: 0.6 }).addTo(map).bindPopup('Anh/chị đang ở đây').openPopup(); map.setView([g.lat, g.lng], 15); };
  ve();
}

/* ---------- BÁO CÁO từng người: việc + trả lời + file + báo cáo cuối ngày; quản lý xem bảng theo người ---------- */
const BC_S = { nv: '', ngay: '', xem: 'mot', thang: '', loai: 'ngay', kyT: '', kyM: '' };
const bcSeg = () => `<div class="seg">${[['ngay', 'Ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng']].map(([k, t]) => `<button data-bcl="${k}" class="${BC_S.loai === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
function docTep(f, canh = 1600) {
  return new Promise((ok, loi) => {
    if (/^image\//.test(f.type) && f.size > 1.2e6) { // ảnh lớn: thu nhỏ còn cạnh dài 1600 px (sổ viết tay: 2400)
      const img = new Image(), u = URL.createObjectURL(f);
      img.onload = () => { const k = Math.min(1, canh / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok({ ten: f.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', b64: c.toDataURL('image/jpeg', 0.82).split(',')[1] }); };
      img.onerror = loi; img.src = u; return;
    }
    if (f.size > 8e6) return loi(new Error('File quá 8 MB'));
    const r = new FileReader(); r.onload = () => ok({ ten: f.name, mime: f.type || 'application/octet-stream', b64: String(r.result).split(',')[1] }); r.onerror = loi; r.readAsDataURL(f);
  });
}
async function moTep(id, loai) {
  bao('Đang mở file…'); const r = await api(loai || 'bc_tep', { id }); if (!r.ok) return bao(r.loi);
  const b = Uint8Array.from(atob(r.b64), (c) => c.charCodeAt(0)), u = URL.createObjectURL(new Blob([b], { type: r.mime }));
  const a = document.createElement('a'); a.href = u; a.target = '_blank'; if (!/^image\/|pdf/.test(r.mime)) a.download = r.ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
function bcTL(x) {
  return `<div class="bctl ${x.vai === 'chu' || x.vai === 'ql' ? 'ql' : ''}"><b>${esc(x.nguoi)}</b> <span class="mut">${esc(x.luc.slice(11))} ${esc(ddmmJ(x.luc.slice(0, 10)))}</span><br>${x.da_lam ? `<b>Đã làm:</b> ${esc(x.da_lam)}<br>` : ''}${x.vuong ? `<b>Vướng:</b> ${esc(x.vuong)}<br>` : ''}${x.mai ? `<b>Mai làm:</b> ${esc(x.mai)}<br>` : ''}${x.nd ? esc(x.nd) : ''}${x.tep ? `<br><a href="#" data-tep="${esc(x.tep.id)}">📎 ${esc(x.tep.ten)}</a>` : ''}</div>`;
}
function bcO(k) { return `<div class="bco" data-o="${esc(k)}"><input class="o" placeholder="Nhắn trả lời…" maxlength="3000"><label class="btn nho" title="Đính kèm file">📎<input type="file" hidden></label><button class="btn nho p">Gửi</button><span class="mut bcf"></span></div>`; }
async function manBC(body) {
  BC_S.ngay = BC_S.ngay || homNay();
  if (BC_S.xem === 'tong') return manBCTong(body);
  body.onclick = (e) => { const b = e.target.closest('[data-bcl]'); if (b && $('#body') === body) { BC_S.loai = b.dataset.bcl; manBC(body); } };
  if (BC_S.loai !== 'ngay') return manBCKy(body);
  body.innerHTML = '<div class="tai">Đang tải báo cáo…</div>';
  await apiDem('bc_xem', { nv_id: BC_S.nv, ngay: BC_S.ngay }, (r, cu) => { if ($('#body') === body) veBC(body, r, cu); });
}
function veBC(body, r, cu) {
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const nay = homNay(), d = r.dem;
  const the = (v) => {
    let nut = '';
    if (r.la_toi && v.k[0] === 'V') nut = (v.nguon === 'One' && /Chờ nhận/.test(v.tt) ? `<button class="btn nho p" data-tt="Đang làm" data-v="${esc(v.ma)}">Nhận việc</button>` : '')
      + `<button class="btn nho" data-phk="${esc(v.k)}">Phản hồi</button>`
      + (v.nguon === 'One' && !v.xong && !/Chờ nhận|Chờ duyệt/.test(v.tt) ? `<button class="btn nho p" data-tt="Chờ duyệt" data-v="${esc(v.ma)}">Báo xong</button>` : '');
    if (r.la_toi && v.k[0] === 'S') nut = `<label class="mut"><input type="checkbox" data-sn="${esc(v.ma)}" ${v.xong ? 'checked' : ''}> Xong</label>`;
    return `<div class="panel bcv ${v.xong ? 'xong' : v.tre ? 'tre' : ''}"><div class="loc" style="margin:0 0 4px"><span class="st s4">${esc(v.loai)}</span><span class="sp"></span><span class="st ${v.xong ? 's1' : v.tre ? 's3' : 's2'}">${esc(v.tt || '')}${v.tre ? ' · trễ hạn' : ''}</span></div>
      <b>${v.xong ? '✓ ' : ''}${v.k[0] === 'V' ? `<a href="#" data-mv="${esc(v.ma)}">${esc(v.ten)} →</a>` : esc(v.ten)}</b>${v.gap ? ' <b style="color:#d64545">GẤP</b>' : ''}<p class="mut">${v.giao_boi ? 'Giao bởi ' + esc(v.giao_boi) : ''}${v.han ? ' · hạn ' + esc(ddmmJ(v.han)) : ''}${v.nguon === 'hệ cũ' ? ' · việc hệ cũ (đổi trạng thái ở app cũ)' : ''}</p>${v.ghi_chu ? `<p>${esc(v.ghi_chu)}</p>` : ''}
      ${nut ? `<div class="hang" style="justify-content:flex-start">${nut}</div>` : ''}${v.tl.map(bcTL).join('')}${bcO(v.k + '|' + v.ten)}</div>`;
  };
  const daNop = r.bc_ngay.length > 0;
  body.innerHTML = `${bcSeg()}<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Báo cáo ngày${r.la_toi ? '' : ' — ' + esc(r.nguoi.ten)}</h2><span class="sp"></span>
      ${r.ql ? `<button class="btn nho" id="bctong">Bảng theo người</button>${r.la_toi ? '' : '<button class="btn nho" id="bctoi">Của tôi</button>'}` : ''}
      <input type="date" class="o" id="bcngay" value="${esc(r.ngay)}" max="${nay}" style="width:auto"></div>
    <p class="mut">${esc(r.nguoi.ten)} · ${esc(r.nguoi.chuc_vu || '')}${cu ? ' · <span class="st s4">đang cập nhật…</span>' : ''}</p>
    <div class="chips" style="margin:6px 0 12px"><span class="st s2">${d.tong} việc</span> <span class="st s1">xong ${d.xong}</span> ${d.tre ? `<span class="st s3">trễ ${d.tre}</span>` : ''} <span class="st ${daNop ? 's1' : 's3'}">${daNop ? 'đã nộp báo cáo ngày' : 'chưa nộp báo cáo ngày'}</span></div>
    ${r.la_toi ? '<button class="btn gap" id="bcgap">🆘 Hỗ trợ / phản hồi gấp</button>' : ''}
    ${(r.gap_cho_toi || []).length ? `<div class="panel" style="border-color:#d64545"><h3>🆘 Hỗ trợ gấp gửi tôi (7 ngày)</h3>${r.gap_cho_toi.map((g) => `<div class="bctl"><a href="#" data-gnv="${esc(g.nv_id)}"><b>${esc(g.nguoi)}</b></a> <span class="mut">${esc(g.luc)}</span><br>${esc(g.nd)}</div>`).join('')}<p class="mut">Bấm tên để mở báo cáo của người đó và trả lời.</p></div>` : ''}
    ${(r.gap || []).length ? `<h3 class="t">🆘 Hỗ trợ gấp</h3>${r.gap.map((g) => `<div class="panel bcv tre"><span class="st s3">Gửi ${esc(g.nhan)}</span>${bcTL(g)}${g.tl.map(bcTL).join('')}${bcO(g.k + '|Hỗ trợ gấp')}</div>`).join('')}` : ''}
    <h3 class="t">Việc</h3>${r.viec.length ? r.viec.map(the).join('') : '<div class="panel trong">Chưa có việc nào: không có việc được giao, kế hoạch tuần/tháng hay việc ở Sổ ngày.</div>'}
    <h3 class="t">Báo cáo cuối ngày ${esc(ddmmJ(r.ngay))}</h3><div class="panel">${r.bc_ngay.map(bcTL).join('')}${r.tl_ngay.map(bcTL).join('')}
      ${r.la_toi ? `<div id="bcform"><label>Đã làm hôm nay *</label><textarea class="o" id="bcda" rows="3"></textarea><label>Vướng / cần hỗ trợ</label><textarea class="o" id="bcvu" rows="2"></textarea><label>Mai làm</label><textarea class="o" id="bcmai" rows="2"></textarea>
        <div class="hang" style="justify-content:flex-start"><label class="btn nho">📎 Đính kèm<input type="file" id="bctep" hidden></label><span class="mut" id="bctepn"></span><span class="sp"></span><button class="btn p" id="bcnop">${daNop ? 'Nộp bổ sung' : 'Nộp báo cáo'}</button></div></div>` : (r.bc_ngay.length ? '' : '<p class="mut">Chưa nộp.</p>')}
      ${!r.la_toi && r.ql ? bcO('N:' + r.ngay + '|Báo cáo ngày ' + ddmmJ(r.ngay)) : ''}</div>`;
  const veLai = () => { donDemBC(); manBC(body); };
  body.querySelectorAll('[data-mv]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); moViec(a.dataset.mv); }));
  $('#bcngay').onchange = (e) => { BC_S.ngay = e.target.value; manBC(body); };
  if ($('#bctong')) $('#bctong').onclick = () => { BC_S.xem = 'tong'; manBC(body); };
  if ($('#bctoi')) $('#bctoi').onclick = () => { BC_S.nv = ''; manBC(body); };
  body.querySelectorAll('[data-gnv]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); BC_S.nv = a.dataset.gnv; manBC(body); }));
  if ($('#bcgap')) $('#bcgap').onclick = () => moGap(veLai);
  body.querySelectorAll('[data-tep]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); moTep(a.dataset.tep); }));
  body.querySelectorAll('[data-phk]').forEach((b) => (b.onclick = () => { const o = [...body.querySelectorAll('.bco')].find((x) => x.dataset.o.startsWith(b.dataset.phk + '|')); if (o) { o.scrollIntoView({ block: 'center' }); o.querySelector('input.o').focus(); } }));
  body.querySelectorAll('[data-v]').forEach((b) => (b.onclick = async () => {
    const doi = async () => { b.disabled = true; const k = await api('sua', { bang: 'viec_one', ma: b.dataset.v, moi: { trang_thai: b.dataset.tt } }); if (!k.ok) { b.disabled = false; return bao(k.loi); } bao('Đã cập nhật'); veLai(); };
    const v = r.viec.find((x) => x.ma === b.dataset.v);
    // Báo xong phải kèm kết quả — trừ việc tự giao cho mình
    if (b.dataset.tt === 'Chờ duyệt' && !(v && v.giao_boi === S.toi.ten_goi) && S.toi.vai !== 'chu') return formKetQua(b.dataset.v, v ? v.ten : '', doi);
    return doi();
  }));
  body.querySelectorAll('[data-sn]').forEach((x) => (x.onchange = async () => { const k = await api('sua', { bang: 'so_ngay_one', ma: x.dataset.sn, moi: { xong: x.checked ? '1' : '', xong_luc: x.checked ? new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 19) : '' } }); if (!k.ok) { x.checked = !x.checked; return bao(k.loi); } veLai(); }));
  ganBCO(body, veLai);
  if ($('#bcnop')) {
    $('#bctep').onchange = () => ($('#bctepn').textContent = $('#bctep').files[0] ? $('#bctep').files[0].name : '');
    $('#bcnop').onclick = async (e) => {
      const da = $('#bcda').value.trim(); if (!da) return bao('Ghi "Đã làm hôm nay" trước khi nộp.');
      e.target.disabled = true; bao('Đang nộp…');
      let tep = null; const f = $('#bctep').files[0]; if (f) { try { tep = await docTep(f); } catch (x) { e.target.disabled = false; return bao(x.message || 'Không đọc được file'); } }
      const k = await api('bc_gui', { kieu: 'ngay', ngay: r.ngay, da_lam: da, vuong: $('#bcvu').value.trim(), mai: $('#bcmai').value.trim(), tep });
      if (!k.ok) { e.target.disabled = false; return bao(k.loi); }
      bao('Đã nộp báo cáo'); veLai();
    };
  }
}
function ganBCO(body, veLai) {
  body.querySelectorAll('.bco').forEach((o) => {
    const f = o.querySelector('input[type=file]'), n = o.querySelector('.bcf'), [ma, ...ten] = o.dataset.o.split('|');
    f.onchange = () => (n.textContent = f.files[0] ? f.files[0].name : '');
    o.querySelector('button').onclick = async (e) => {
      const nd = o.querySelector('input.o').value.trim(); if (!nd && !f.files[0]) return bao('Nhập nội dung hoặc chọn file.');
      e.target.disabled = true; bao('Đang gửi…');
      let tep = null; if (f.files[0]) { try { tep = await docTep(f.files[0]); } catch (x) { e.target.disabled = false; return bao(x.message || 'Không đọc được file'); } }
      const k = await api('bc_gui', { nv_id: BC_S.nv, kieu: 'tl', ma_viec: ma, ten_viec: ten.join('|'), noi_dung: nd, tep });
      if (!k.ok) { e.target.disabled = false; return bao(k.loi); }
      bao('Đã gửi'); veLai();
    };
  });
}
function donDemBC() { Object.keys(localStorage).filter((x) => /\|bc_(xem|tong|ky)\|/.test(x)).forEach((x) => localStorage.removeItem(x)); }
async function manBCTong(body) {
  BC_S.thang = BC_S.thang || homNay().slice(0, 7);
  body.innerHTML = '<div class="tai">Đang tải…</div>';
  await apiDem('bc_tong', { thang: BC_S.thang }, (r, cu) => {
    if ($('#body') !== body) return;
    if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    const pt = (x) => (x == null ? '—' : `<span class="st ${x >= 90 ? 's1' : x >= 70 ? 's2' : 's3'}">${x}%</span>`);
    body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Báo cáo — bảng theo người</h2><span class="sp"></span><button class="btn nho" id="bcve">Báo cáo của tôi</button><input type="month" class="o" id="bcth" value="${esc(r.thang)}" style="width:auto"></div>
      <p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${r.ngay_lam} ngày làm đã qua trong tháng. Bấm vào tên để xem báo cáo từng ngày của người đó.</p>
      <div class="panel"><div class="cuon"><table><thead><tr><th>Người</th><th>Việc giao</th><th>Xong</th><th>Đúng hạn</th><th>% đúng hạn</th><th>Đang trễ</th><th>Kế hoạch đạt</th><th>Nộp BC ngày</th><th>% nộp</th><th>BC tuần (đúng hạn / nộp / đến hạn)</th><th>BC tháng</th><th>Lượt trả lời</th></tr></thead><tbody>
      ${r.dong.map((x) => `<tr><td><a href="#" data-nv="${esc(x.id)}"><b>${esc(x.ten)}</b></a><br><span class="mut">${esc(x.chuc_vu || '')}</span></td><td>${x.viec}</td><td>${x.xong}</td><td>${x.dung_han}</td><td>${pt(x.pt_dung_han)}</td><td>${x.tre ? `<b style="color:#d64545">${x.tre}</b>` : 0}</td><td>${x.kh_dat}/${x.kh}</td><td>${x.nop}/${x.ngay_lam}</td><td>${pt(x.pt_nop)}</td><td>${x.tuan ? `${x.tuan_dung} / ${x.tuan_nop} / ${x.tuan}` : '—'}</td><td>${x.thang_nop ? esc(x.thang_nop) : '—'}</td><td>${x.tl}</td></tr>`).join('')}</tbody></table></div><p class="mut">${esc(r.gc)}</p></div>`;
    $('#bcth').onchange = (e) => { BC_S.thang = e.target.value; manBCTong(body); };
    $('#bcve').onclick = () => { BC_S.xem = 'mot'; BC_S.nv = ''; manBC(body); };
    body.querySelectorAll('[data-nv]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); BC_S.xem = 'mot'; BC_S.nv = a.dataset.nv; manBC(body); }));
  });
}

/* ---------- CHUÔNG THÔNG BÁO: ai cũng xem; chỉ quản lý (chu / ql) gửi — cả công ty / phòng ban / vài người ---------- */
let TB_S = { ds: [], chua: 0, gui: false, luc: 0 };
const kTB = () => 'one_dem|' + ((S.toi && S.toi.id) || '') + '|tb_ds'; // chuông nhớ trên máy: mở app là có số + mở chuông hiện ngay (V-261221-08)
try { const c = JSON.parse(localStorage.getItem(kTB()) || 'null'); if (c) TB_S = Object.assign(TB_S, c, { luc: 1 }); } catch (e) {}
function chuong(cls) { setTimeout(taiTB, 0); setTimeout(chuongKhoiDong, 1500); return `<button class="${cls} chuong ${TB_S.chua ? 'co' : ''}" onclick="moTB()" title="Thông báo">🔔 <span class="tbchu">Thông báo</span><b class="tbn" ${TB_S.chua ? '' : 'hidden'}>${TB_S.chua || ''}</b></button>`; }
function veSoTB() { document.querySelectorAll('.tbn').forEach((b) => { b.textContent = TB_S.chua || ''; b.hidden = !TB_S.chua; }); document.querySelectorAll('.chuong').forEach((b) => b.classList.toggle('co', !!TB_S.chua)); veGTNhac(); }
/* Dòng chờ giải trình của bộ phận mình: dải trên đầu mọi màn + số ở menu, còn tới khi trả lời hết (V-261225-24) */
function veGTNhac() {
  const ds = (TB_S.cn || []).filter((x) => x.loai === 'gt'), so = (k) => ds.filter((x) => k === 'giai_trinh' || x.lien === k).reduce((a, x) => a + x.so, 0), m = S.dang && S.menuDang ? S.menuDang.menu[S.man] : null;
  document.querySelectorAll('[data-gts]').forEach((b) => { const n = so(b.dataset.gts); b.textContent = n || ''; b.hidden = !n; });
  document.querySelectorAll('.gtnhac').forEach((d) => { const an = !ds.length || (d.dataset.pb && m && /^(giai_trinh|kho_lech)$/.test(m[1])); d.hidden = an;
    d.innerHTML = an ? '' : ds.map((x) => `<button type="button" class="${x.tre ? 'tre' : ''}" data-l="${esc(x.lien)}"><span><b>${esc(x.td)}</b>${x.nd ? `<small>${esc(x.nd)}</small>` : ''}</span><em>${esc(x.nut || 'Trả lời')} →</em></button>`).join('');
    d.querySelectorAll('button').forEach((b) => (b.onclick = () => moLien(b.dataset.l))); });
}
async function taiTB(ep) {
  if (!S.tok || (!ep && Date.now() - TB_S.luc < 60000)) return veSoTB(); TB_S.luc = Date.now();
  const r = await api('tb_ds'); if (r.ok) { TB_S = Object.assign(TB_S, { ds: r.ds, cn: r.ca_nhan || [], chua: r.chua_doc, gui: r.gui_duoc }); veSoTB(); try { localStorage.setItem(kTB(), JSON.stringify({ ds: r.ds, cn: r.ca_nhan || [], chua: r.chua_doc, gui: r.gui_duoc })); } catch (e) {} }
}
setInterval(() => { if (S.tok && document.visibilityState === 'visible') taiTB(true); }, 180000);
let TB_MUC = 'cn';
// Mở chuông: vẽ NGAY từ số đã có trên máy, hỏi máy chủ ở nền rồi vẽ lại nếu hộp còn mở (trước đây chờ tb_ds 3–5 giây mới hiện)
function moTB(muc) {
  if (muc) TB_MUC = muc;
  if (!TB_S.luc) hop('<div class="tai">Đang tải thông báo…</div>'); else veTB();
  if (Date.now() - TB_S.luc > 15000) taiTB(true).then(() => { const h = $('#hop'); if (!h.hidden && (h.querySelector('.tbtab') || h.querySelector('.tai'))) veTB(); });
}
function veTB() {
  const cn = TB_S.cn || [], tinCN = TB_S.ds.filter((x) => x.muc === 'cn'), cty = TB_S.ds.filter((x) => x.muc === 'cty');
  const soCN = cn.filter((x) => x.can && !x.da_doc).length + tinCN.filter((x) => !x.da_doc).length, soCT = cty.filter((x) => !x.da_xn).length;
  const lien = (x) => (x.lien ? ` data-lien="${esc(x.lien)}"` : ''), nutL = (x) => (x.lien ? `<span class="tbmo">${/^viec:/.test(x.lien) ? 'Mở việc' : 'Mở xem'} →</span>` : '');
  const tin = (x) => `<div${lien(x)} class="tbi ${(x.muc === 'cty' ? x.da_xn : x.da_doc) ? '' : 'moi'}"><b>${esc(x.td)}</b><p>${esc(x.nd).replace(/\n/g, '<br>')}</p><span class="mut">${esc(x.gui)} → ${esc(x.nhan)} · ${esc(x.luc.slice(11))} ${esc(ddmmJ(x.luc.slice(0, 10)))}</span>${nutL(x)}
    ${x.muc === 'cty' ? (x.cua_toi ? '' : x.da_xn ? '<div class="tbxn ok">✓ Đã xác nhận</div>' : `<div><button class="btn nho p" data-xn="${esc(x.ma)}">✓ Xác nhận đã nhận</button></div>`) : ''}
    ${x.xn ? `<div class="mut">Đã xác nhận ${x.xn.length}: ${esc(x.xn.join(', ') || '—')}</div>` : ''}</div>`;
  // ✓ Đã đọc từng mục nhắc (V-261218-07): đã tích thì xám đi, không đếm vào số đỏ; đổi trạng thái (hoặc việc quá hạn sang ngày mới) thì hiện lại
  const canhBao = (x) => `<div${lien(x)} class="tbi ${x.can && !x.da_doc ? 'moi' : ''}" ${x.da_doc ? 'style="opacity:.55"' : ''}><b>${esc(x.td)}</b>${x.nd ? `<p>${esc(x.nd)}</p>` : ''}${nutL(x)}${x.k ? (x.da_doc ? '<div class="mut">✓ Đã đọc</div>' : `<div><button class="btn nho" data-dd="${esc(x.k)}">✓ Đã đọc</button></div>`) : ''}</div>`;
  const conCN = cn.filter((x) => x.k && !x.da_doc);
  const than = TB_MUC === 'cn'
    ? (cn.length || tinCN.length ? (conCN.length > 1 ? '<p style="margin:0 0 6px"><button class="btn nho p" id="tbdochet">✓ Đánh dấu đã đọc hết</button></p>' : '') + cn.slice().sort((a, b) => (a.da_doc ? 1 : 0) - (b.da_doc ? 1 : 0)).map(canhBao).join('') + tinCN.map(tin).join('') : '<p class="mut">Không có gì cần làm. 👍</p>')
    : (cty.length ? cty.map(tin).join('') : '<p class="mut">Chưa có thông báo công ty.</p>');
  hop(`<div class="loc" style="margin:0"><h3 style="margin:0">Thông báo</h3><span class="sp"></span>${TB_S.gui ? '<button class="btn nho p" id="tbmoi">+ Gửi thông báo</button>' : ''}<button class="btn nho" onclick="dongHop()">Đóng</button></div>
    <div class="tbtab"><button class="${TB_MUC === 'cn' ? 'on' : ''}" data-muc="cn">👤 Cá nhân${soCN ? ` <b>${soCN}</b>` : ''}</button><button class="${TB_MUC === 'cty' ? 'on' : ''}" data-muc="cty">🏢 Công ty${soCT ? ` <b>${soCT}</b>` : ''}</button></div>
    <p style="margin:8px 0 0"><button class="btn nho" id="tbchuong">📲 Bật thông báo trên máy này / kêu thử</button></p>
    <div style="max-height:62vh;overflow:auto;margin-top:6px">${than}</div>`);
  $('#tbchuong').onclick = chuongBat;
  document.querySelectorAll('#hop [data-lien]').forEach((o) => (o.onclick = (e) => { if (!e.target.closest('button')) moLien(o.dataset.lien); }));
  document.querySelectorAll('.tbtab [data-muc]').forEach((b) => (b.onclick = () => { TB_MUC = b.dataset.muc; veTB(); }));
  document.querySelectorAll('[data-xn]').forEach((b) => (b.onclick = async () => {
    b.disabled = true; const r = await api('tb_xn', { ma: b.dataset.xn });
    if (!r.ok) { b.disabled = false; return bao(r.loi); }
    const x = TB_S.ds.find((y) => y.ma === b.dataset.xn); if (x) x.da_xn = true; TB_S.chua = Math.max(0, TB_S.chua - 1); veSoTB(); veTB();
  }));
  if ($('#tbmoi')) $('#tbmoi').onclick = moFormTB;
  const docCN = (ks) => { const xs = cn.filter((x) => ks.includes(x.k) && !x.da_doc); if (!xs.length) return; xs.forEach((x) => (x.da_doc = true)); TB_S.chua = Math.max(0, TB_S.chua - xs.filter((x) => x.can).length); veSoTB(); veTB(); api('tb_doc', { ma: xs.map((x) => x.k) }); };
  document.querySelectorAll('[data-dd]').forEach((b) => (b.onclick = () => docCN([b.dataset.dd])));
  if ($('#tbdochet')) $('#tbdochet').onclick = () => docCN(conCN.map((x) => x.k));
  if (TB_MUC === 'cn') { const chua = tinCN.filter((x) => !x.da_doc).map((x) => x.ma); if (chua.length) { tinCN.forEach((x) => (x.da_doc = true)); TB_S.chua = Math.max(0, TB_S.chua - chua.length); veSoTB(); api('tb_doc', { ma: chua }); } }
}
async function moFormTB() {
  const dn = await api('ds_dang_nhap'); const nvs = (dn.ds || []).filter((x) => x.id !== S.toi.id);
  const pbs = S.pb || [];
  hop(`<h3>Gửi thông báo</h3><label>Gửi cho</label><select class="o" id="tbpv"><option value="all">Cả công ty</option><option value="pb">Phòng ban</option><option value="nv">Chọn nhân viên</option></select>
    <div id="tbpb" hidden>${pbs.map((p) => `<label class="tbc"><input type="checkbox" value="${esc(p.id)}"> ${esc(p.ten)}</label>`).join('')}</div>
    <div id="tbnv" hidden style="max-height:30vh;overflow:auto">${nvs.map((x) => `<label class="tbc"><input type="checkbox" value="${esc(x.id)}"> ${esc(x.ten_day || x.ten)} <span class="mut">${esc(x.chuc_vu || '')}</span></label>`).join('')}</div>
    <label>Tiêu đề *</label><input class="o" id="tbtd" maxlength="150"><label>Nội dung</label><textarea class="o" id="tbnd" rows="4" maxlength="3000"></textarea>
    <div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="moTB()">Quay lại</button><button class="btn p" id="tbgui">Gửi</button></div>`);
  $('#tbpv').onchange = () => { $('#tbpb').hidden = $('#tbpv').value !== 'pb'; $('#tbnv').hidden = $('#tbpv').value !== 'nv'; };
  $('#tbgui').onclick = async (e) => {
    const pv = $('#tbpv').value, gt = pv === 'all' ? [] : [...document.querySelectorAll(`#tb${pv} input:checked`)].map((x) => x.value);
    e.target.disabled = true;
    const r = await api('tb_gui', { pham_vi: pv, gia_tri: gt, tieu_de: $('#tbtd').value.trim(), noi_dung: $('#tbnd').value.trim() });
    if (!r.ok) { e.target.disabled = false; $('#hl').textContent = r.loi; return; }
    dongHop(); bao('Đã gửi thông báo tới ' + r.ten_nhan); taiTB(true);
  };
}

/* ---------- XEM NHƯ NHÂN VIÊN (chỉ Chủ): chuyển nhanh sang giao diện từng người, không đăng nhập lại; phiên này CHỈ XEM, trừ khi bấm "Cho thao tác" (V-261226-21, máy chủ giữ hạn 60 phút) ---------- */
const layGoc = () => { try { return JSON.parse(localStorage.getItem('one_goc') || 'null'); } catch (e) { return null; } };
function nutXemThay(cls) {
  const goc = layGoc();
  if (goc) return `<span class="pill xt">Đang xem: ${esc(S.toi.ten || S.toi.ten_goi)}${chiXem() ? ' · chỉ xem' : ''}</span>${chiXem() ? `<button class="${cls}" onclick="moThaoTac()">Cho thao tác</button>` : ''}<button class="${cls}" onclick="xemVuaThu()">Vừa thử</button><button class="${cls}" onclick="moXemThay()">👥 Đổi người</button><button class="${cls}" onclick="quayVeGoc()">↩ Về tài khoản tôi</button>`;
  return S.toi && S.toi.vai === 'chu' ? `<button class="${cls}" onclick="moXemThay()">👥 Xem như NV</button>` : '';
}
async function moXemThay() {
  hop('<h3>Xem như nhân viên</h3><div class="tai">Đang tải…</div>');
  const r = await api('ds_dang_nhap'); const goc = layGoc(), toiId = goc ? goc.toi.id : S.toi.id;
  const ds = (r.ds || []).filter((x) => x.id !== toiId);
  hop(`<h3>Xem như nhân viên</h3><p class="mut">Mở đúng giao diện của người đó để xem (chỉ xem). Muốn thử nhập liệu thì bấm "Cho thao tác". Bấm "Về tài khoản tôi" để quay lại.</p>
    <input class="o" id="xttim" placeholder="Gõ tên…"><div id="xtds" style="max-height:55vh;overflow:auto">${ds.map((x) => `<button class="xti" data-id="${esc(x.id)}"><b>${esc(x.ten_day || x.ten)}</b> <span class="mut">${esc(x.chuc_vu || '')}</span></button>`).join('')}</div>
    <div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
  $('#xttim').oninput = (e) => { const q = boDauJ(e.target.value); document.querySelectorAll('.xti').forEach((b) => (b.hidden = q && !boDauJ(b.textContent).includes(q))); };
  document.querySelectorAll('.xti').forEach((b) => (b.onclick = () => xemThay(b.dataset.id)));
}
async function xemThay(id, ghi) {
  let goc = layGoc();
  if (!goc) { goc = { tok: S.tok, toi: S.toi, pb: JSON.parse(localStorage.getItem('one_pb') || 'null') }; }
  bao('Đang chuyển…');
  const r = await fetch(API_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ loai: 'xem_thay', token: goc.tok, nv_id: id, ghi: ghi === true }) }).then((x) => x.json()).catch(() => ({ ok: false, loi: 'Không kết nối được.' }));
  if (!r.ok) { bao(r.loi); return false; }
  if (ghi != null) { nhoMan(); S.daMo = false; } // mở / khóa thao tác: đứng nguyên màn đang xem
  localStorage.setItem('one_goc', JSON.stringify(goc)); datPhien(r.token, r.toi, r.phong_ban); dongHop(); batDau(); return true;
}
const chiXem = () => !!(S.toi && S.toi.xem_thay && !(S.toi.ghi_den > Date.now()));
let thayHen = 0;
/* Dải đỏ khi đang ghi thật dưới tên nhân viên; hết giờ thì tự về chỉ xem */
function veDaiThay() {
  clearTimeout(thayHen); const cu = $('#daithay'); if (cu) cu.remove(); if (!S.toi || !S.toi.xem_thay || chiXem()) return;
  const den = new Date(S.toi.ghi_den), d = document.createElement('div'); d.id = 'daithay'; d.setAttribute('role', 'status');
  d.innerHTML = `<span><b>Đang thao tác thật dưới tên ${esc(S.toi.ten_goi || S.toi.ten)}</b> <span>tới ${String(den.getHours()).padStart(2, '0')}:${String(den.getMinutes()).padStart(2, '0')}</span></span><button class="btn nho" type="button">Khóa lại</button>`;
  d.querySelector('button').onclick = (e) => { e.target.disabled = true; xemThay(S.toi.id, false).then((ok) => { if (!ok) e.target.disabled = false; }); }; document.body.prepend(d);
  thayHen = setTimeout(() => { veDaiThay(); bao('Hết 60 phút, đã về chỉ xem'); if ($('#hop').hidden) { nhoMan(); S.daMo = false; batDau(); } }, Math.max(0, S.toi.ghi_den - Date.now()) + 300);
}
function moThaoTac() {
  const t = esc(S.toi.ten_goi || S.toi.ten);
  hop(`<h3>Cho thao tác dưới tên ${t}?</h3><p><b>Số anh nhập sẽ vào sổ thật.</b> Đơn thử có thể vào phiếu giao sáng hôm sau.</p><p class="mut">Phiếu mang tên ${t}, nhật ký ghi là anh thao tác. Vẫn khóa: PIN, chấm công, tiền, thưởng trừ, thông báo, duyệt. Tự khóa lại sau 60 phút. Xem lại ở nút "Vừa thử".</p>
    <div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="hok">Cho thao tác</button></div>`);
  $('#hok').onclick = (e) => { e.target.disabled = true; xemThay(S.toi.id, true).then((ok) => { if (!ok) e.target.disabled = false; }); };
}
const THAY_TEN = { don_dat_one: 'Đơn đặt', ghe_tham_one: 'Ghé thăm', hoa_don_one: 'Hóa đơn giao', kiem_ton_one: 'Kiểm tồn cửa hàng', phieu_kho_one: 'Phiếu kho', so_ngay_one: 'Sổ ngày', cuoi_ngay_one: 'Cuối ngày', ke_hoach_one: 'Kế hoạch', viec_one: 'Giao việc', phan_hoi_one: 'Phản hồi khách', khach_one: 'Khách mới', don_le_one: 'Đơn khách lẻ', cham_soc_one: 'Chăm sóc khách', de_xuat_one: 'Đề xuất', nhan_xet_one: 'Nhận xét',
  don_gui: 'Gửi đơn đặt', don_len: 'Lên đơn', gt_gui: 'Ghé thăm', ch_moi_gui: 'Cửa hàng mới', ch_note_ghi: 'Ghi chú cửa hàng', chdm_gui: 'Phiếu cửa hàng', ghim_toa_do: 'Ghim vị trí', ghim_sai: 'Báo ghim sai', vd_trang_thai: 'Trạng thái giao', vd_hoan: 'Hoãn giao', vd_hoan_xong: 'Xong hoãn giao', nv_cu_bam: 'Nhiệm vụ', bc_gui: 'Báo cáo ngày', bc_ky_gui: 'Báo cáo tuần, tháng', viec_cu_sua: 'Sửa việc', viec_sua_nhieu: 'Sửa nhiều việc', td_gui: 'Tiến độ việc', gtr_ghi: 'Giải trình', gtr_lai: 'So lại lệch kho', dl_ghi: 'Đơn lẻ Hà Nội', dl_sua: 'Sửa đơn lẻ Hà Nội', kh_ghi: 'Phiếu kho Hà Nội', kh_huy: 'Hủy phiếu kho Hà Nội', kng_kiem: 'Kiểm tồn kho Hà Nội', hd_anh: 'Ảnh hóa đơn', hd_gui: 'Gửi lại hóa đơn' };
async function xemVuaThu() {
  hop('<h3>Vừa thử</h3><div class="tai">Đang tải…</div>'); const r = await api('xt_ds'), o = $('#hop .tai'); if (!o) return;
  const ds = r.ds || [];
  hop(`<h3>Vừa thử</h3>${!r.ok ? `<div class="mut">${esc(r.loi)}</div>` : !ds.length ? '<div class="mut">Chưa có thao tác nào.</div>' : `<p class="mut">Các thao tác anh làm dưới tên nhân viên, mới nhất trước. Dòng có mã đã nằm trong sổ thật.</p><div id="vtds">${ds.map((x) => `<div class="vtd"><b>${esc(THAY_TEN[x.bang] || (/^sg_/.test(x.loai) ? 'Sài Gòn' : x.bang))}${x.loai === 'sua' ? ' (sửa)' : x.viec === 'huy' ? ' (hủy)' : ''}</b> <span class="st ${x.ok ? 's1' : 's3'}">${x.ok ? 'Đã ghi' : 'Không ghi được'}</span><small class="mut">${esc(x.luc.slice(11))} ngày ${esc(ddmmJ(x.luc.slice(0, 10)))} · ${esc(x.nv)}${x.ma ? ' · ' + esc(x.ma) : ''}</small>${x.loi ? `<small class="mut">${esc(x.loi)}</small>` : ''}</div>`).join('')}</div>`}
    <div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
}
function quayVeGoc() { const g = layGoc(); if (!g) return; localStorage.removeItem('one_goc'); datPhien(g.tok, g.toi, g.pb); batDau(); }
function datPhien(tok, toi, pb) {
  S.tok = tok; S.toi = toi; veDaiThay(); localStorage.setItem(K.tok, tok); localStorage.setItem(K.toi, JSON.stringify(toi)); if (pb) localStorage.setItem('one_pb', JSON.stringify(pb));
  DS_CHON = null; S.viecMoi = null; S.dang = null; BC_S.nv = ''; BC_S.xem = 'mot'; TB_S = { ds: [], chua: 0, gui: false, luc: 0 };
}

/* ---------- MẬT KHẨU (PIN) — chỉ Chủ: tạo PIN ngẫu nhiên; PIN chỉ hiện 1 lần ở màn này; mọi người tự đổi PIN không cần duyệt ---------- */
async function manMatKhau(body, moi) {
  body.innerHTML = '<div class="tai">Đang tải…</div>';
  const r = await api('mk_ds'); if ($('#body') !== body) return;
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const ds = r.ds;
  body.innerHTML = `<h2 class="t">Mật khẩu (PIN)</h2>
    ${moi ? `<div class="panel" style="border-color:#1e9e5a"><h3>PIN mới vừa tạo (${moi.length}) — chỉ hiện lần này</h3><p class="mut">Báo riêng cho từng người (gặp trực tiếp hoặc nhắn riêng), đừng gửi vào nhóm chung. Mỗi người vào app → Đổi PIN để đặt số dễ nhớ, không cần anh duyệt. Rời màn này là PIN không xem lại được nữa (chỉ tạo lại).</p>
      <table><tbody>${moi.map((x) => `<tr><td><b>${esc(x.ten)}</b><br><span class="mut">${esc(x.chuc_vu || '')}</span></td><td style="font-size:22px;letter-spacing:4px"><b>${esc(x.pin)}</b></td></tr>`).join('')}</tbody></table>
      <div class="hang" style="justify-content:flex-start"><button class="btn" id="mkcp">Sao chép danh sách</button></div></div>` : ''}
    <div class="panel"><div class="loc" style="margin:0 0 8px"><label class="mut"><input type="checkbox" id="mkhet"> Chọn tất cả (trừ anh)</label><span class="sp"></span><button class="btn p" id="mktao">Tạo PIN ngẫu nhiên cho người đã chọn</button></div>
    <div class="cuon"><table><thead><tr><th></th><th>Người</th><th>PIN</th><th>Đặt / đổi lúc</th><th>Đăng nhập cuối</th></tr></thead><tbody>
    ${ds.map((x) => `<tr><td><input type="checkbox" class="mkc" value="${esc(x.id)}" ${x.vai === 'chu' ? 'data-chu="1"' : ''}></td><td><b>${esc(x.ten)}</b><br><span class="mut">${esc(x.chuc_vu || '')}</span></td>
      <td>${!x.co_pin ? '<span class="st s3">chưa có</span>' : x.tu_doi ? '<span class="st s1">đã tự đổi</span>' : '<span class="st s2">anh đặt</span>'}${x.khoa ? ' <span class="st s3">đang khóa</span>' : ''}</td><td class="mut">${esc(x.doi_luc)}</td><td class="mut">${esc(x.dn_cuoi)}</td></tr>`).join('')}</tbody></table></div>
    <p class="mut">"Anh đặt" = vẫn là PIN anh / hệ thống tạo (gồm PIN 1111 hiện tại). "Đã tự đổi" = người đó đã tự đặt PIN riêng. Tạo PIN mới cho ai thì PIN cũ của người đó hết dùng ngay (kể cả 1111).</p></div>`;
  $('#mkhet').onchange = (e) => body.querySelectorAll('.mkc').forEach((c) => { if (!c.dataset.chu) c.checked = e.target.checked; });
  $('#mktao').onclick = async (e) => {
    const ids = [...body.querySelectorAll('.mkc:checked')].map((c) => c.value); if (!ids.length) return bao('Chưa chọn người.');
    if (!confirm(`Tạo PIN ngẫu nhiên mới cho ${ids.length} người?\nPIN cũ của họ hết dùng ngay; anh phải báo PIN mới cho từng người.`)) return;
    e.target.disabled = true; const k = await api('mk_tao', { ids }); if (!k.ok) { e.target.disabled = false; return bao(k.loi); }
    manMatKhau(body, k.ds);
  };
  if ($('#mkcp')) $('#mkcp').onclick = () => navigator.clipboard.writeText(moi.map((x) => `${x.ten}: ${x.pin}`).join('\n')).then(() => bao('Đã sao chép'), () => bao('Không sao chép được'));
}

async function moGap(xong) {
  hop('<h3>🆘 Hỗ trợ / phản hồi gấp</h3><div class="tai">Đang tải…</div>');
  const r = await api('bc_nhan_gap'); if (!r.ok) return hop(`<p class="loi">${esc(r.loi)}</p><button class="btn" onclick="dongHop()">Đóng</button>`);
  hop(`<h3>🆘 Hỗ trợ / phản hồi gấp</h3><p class="mut">Người nhận được báo chuông ngay, trả lời hiện trong mục Báo cáo của bạn.</p>
    <label>Gửi cho *</label>${r.ds.map((x) => `<label class="tbc"><input type="checkbox" value="${esc(x.id)}"> ${esc(x.ten)} <span class="mut">${esc(x.vai === 'chu' ? 'Giám đốc' : x.chuc_vu || 'Quản lý')}</span></label>`).join('')}
    <label>Cần hỗ trợ / phản hồi gì *</label><textarea class="o" id="gpnd" rows="4" maxlength="3000"></textarea>
    <label class="btn nho">📎 Đính kèm<input type="file" id="gptep" hidden></label> <span class="mut" id="gptn"></span>
    <div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="gpok">Gửi gấp</button></div>`);
  $('#gptep').onchange = () => ($('#gptn').textContent = $('#gptep').files[0] ? $('#gptep').files[0].name : '');
  $('#gpok').onclick = async (e) => {
    const nhan = [...document.querySelectorAll('.tbc input:checked')].map((x) => x.value); if (!nhan.length) return ($('#hl').textContent = 'Chọn người nhận.');
    const nd = $('#gpnd').value.trim(); const f = $('#gptep').files[0]; if (!nd && !f) return ($('#hl').textContent = 'Nhập nội dung cần hỗ trợ.');
    e.target.disabled = true; let tep = null; if (f) { try { tep = await docTep(f); } catch (x) { e.target.disabled = false; return ($('#hl').textContent = x.message || 'Không đọc được file'); } }
    const k = await api('bc_gap', { nhan, noi_dung: nd, tep }); if (!k.ok) { e.target.disabled = false; return ($('#hl').textContent = k.loi); }
    dongHop(); bao('Đã gửi gấp tới ' + k.ten_nhan); if (xong) xong();
  };
}

/* ---------- KPI CỦA TÔI: 1 chỉ tiêu trọng tâm + chỉ số phụ; quản lý chọn xem người khác ---------- */
const KPI_S = { thang: '', nv: '' };
function kpiSo(x) { return x == null ? '—' : x.k === 'tien' ? soVN(x.dat) + ' đ' : x.k === 'pt' ? x.dat + '%' : soVN(x.dat); }
function kpiMt(x) { return x.mt == null ? '<span class="mut">chưa đặt</span>' : x.k === 'tien' ? soVN(x.mt) + ' đ' : x.k === 'pt' ? '≤ ' + x.mt + '%' : (x.nguoc ? '≤ ' : '') + soVN(x.mt); }
function kpiThanh(pt) { if (pt == null) return ''; const p = Math.max(0, Math.min(100, pt)); return `<div class="kpib"><i style="width:${p}%;background:${pt >= 100 ? '#1e9e5a' : pt >= 70 ? '#f0a020' : '#d64545'}"></i></div>`; }
async function manKPI(body) {
  KPI_S.thang = KPI_S.thang || homNay().slice(0, 7);
  body.innerHTML = '<div class="tai">Đang tải KPI…</div>';
  await apiDem('kpi_toi', { thang: KPI_S.thang, nv_id: KPI_S.nv }, async (r, cu) => {
    if ($('#body') !== body) return;
    if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    const t = r.trong_tam, ql = S.toi.vai === 'chu' || S.toi.vai === 'ql';
    body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">KPI — ${esc(r.nguoi.ten)}</h2><span class="sp"></span>${ql ? '<select class="o" id="kpinv" style="width:auto"><option value="">Của tôi</option></select>' : ''}<input type="month" class="o" id="kpith" value="${esc(r.thang)}" style="width:auto"></div>
      <p class="mut">${esc(r.nguoi.chuc_vu || '')}${cu ? ' · <span class="st s4">đang cập nhật…</span>' : ''}</p>
      ${t ? `<div class="panel kpit"><span class="st s2">TRỌNG TÂM</span><h3 style="margin:6px 0">${esc(t.ten)}</h3><div class="kpiv"><b>${kpiSo(t)}</b> <span class="mut">/ mục tiêu ${kpiMt(t)}</span>${t.pt != null ? ` <span class="st ${t.pt >= 100 ? 's1' : t.pt >= 70 ? 's2' : 's3'}">${t.pt}%</span>` : ''}</div>${kpiThanh(t.pt)}${t.gc ? `<p class="mut">${esc(t.gc)}</p>` : ''}</div>` : ''}
      <div class="panel"><table><thead><tr><th>Chỉ số</th><th>Đạt</th><th>Mục tiêu</th><th>%</th></tr></thead><tbody>${r.chi_so.map((x) => `<tr><td>${esc(x.ten)}${kpiThanh(x.pt)}</td><td><b>${kpiSo(x)}</b></td><td>${kpiMt(x)}</td><td>${x.pt == null ? '—' : x.pt + '%'}</td></tr>`).join('')}</tbody></table><p class="mut">${esc(r.gc)}</p></div>`;
    $('#kpith').onchange = (e) => { KPI_S.thang = e.target.value; manKPI(body); };
    if (ql) { const dn = await api('ds_dang_nhap'); const sel = $('#kpinv'); if (!sel) return; (dn.ds || []).filter((x) => x.id !== S.toi.id).forEach((x) => sel.insertAdjacentHTML('beforeend', `<option value="${esc(x.id)}">${esc(x.ten_day || x.ten)} — ${esc(x.chuc_vu || '')}</option>`)); sel.value = KPI_S.nv; sel.onchange = () => { KPI_S.nv = sel.value; manKPI(body); }; }
  });
}

/* ---------- CỬA HÀNG THIẾU MÃ: sale biết cửa hàng nào chưa có nhóm mã nào để chào bổ sung ---------- */
const TM_S = { quan: '', nhom: '', sale: '', tim: '' };
async function manThieuMa(body) {
  body.innerHTML = '<div class="tai">Đang tải (lần đầu trong giờ có thể mất ~20 giây)…</div>';
  await apiDem('thieu_ma', {}, (r, cu) => { if ($('#body') === body) veThieuMa(body, r, cu); });
}
function veThieuMa(body, r, cu) {
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const uniq = (a) => [...new Set(a)].filter(Boolean).sort((x, y) => x.localeCompare(y, 'vi'));
  const quans = uniq(r.ds.map((x) => x.quan)), sales = uniq(r.ds.map((x) => x.ql));
  const loc = () => r.ds.filter((x) => (!TM_S.quan || x.quan === TM_S.quan) && (!TM_S.nhom || x.thieu.includes(TM_S.nhom)) && (!TM_S.sale || x.ql === TM_S.sale) && (!TM_S.tim || boDauJ(x.ten).includes(boDauJ(TM_S.tim))));
  const dem = {}; r.ds.forEach((x) => x.thieu.forEach((n) => (dem[n] = (dem[n] || 0) + 1)));
  body.innerHTML = `<h2 class="t">Cửa hàng thiếu mã</h2><p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${r.xem_het ? 'Tất cả cửa hàng' : 'Cửa hàng anh/chị quản lý'} · ${r.ds.length} cửa hàng còn thiếu ít nhất 1 nhóm mã.</p>
    <div class="chips" style="margin:6px 0">${r.nhom.map((n) => `<button class="btn nho ${TM_S.nhom === n ? 'p' : ''}" data-nhom="${esc(n)}">Thiếu ${esc(n)} · ${dem[n] || 0}</button>`).join(' ')}</div>
    <div class="loc"><input class="o" id="tmtim" placeholder="Tìm cửa hàng…" value="${esc(TM_S.tim)}" style="flex:1;min-width:140px"><select class="o" id="tmq" style="width:auto"><option value="">Mọi quận</option>${quans.map((q) => `<option ${q === TM_S.quan ? 'selected' : ''}>${esc(q)}</option>`).join('')}</select>${r.xem_het ? `<select class="o" id="tms" style="width:auto"><option value="">Mọi sale</option>${sales.map((q) => `<option ${q === TM_S.sale ? 'selected' : ''}>${esc(q)}</option>`).join('')}</select>` : ''}</div>
    <div id="tmds"></div><p class="mut">${esc(r.gc)}</p>`;
  const ve = () => { const ds = loc(); $('#tmds').innerHTML = (ds.length ? ds.slice(0, 300).map((x) => `<div class="panel" style="padding:12px"><div class="loc" style="margin:0"><b>${esc(x.ten)}</b><span class="sp"></span><span class="mut">${esc(x.quan)}${r.xem_het ? ' · ' + esc(x.ql || '—') : ''}</span></div>
      <div style="margin:6px 0">${x.thieu.map((n) => `<span class="st s3">thiếu ${esc(n)}</span>`).join(' ')} ${x.dang.map((n) => `<span class="st s1">${esc(n)}</span>`).join(' ')}${x.co_hd ? '' : ' <span class="mut">· chưa có hóa đơn nào</span>'}</div>
      <div class="hang" style="justify-content:flex-start"><button class="btn nho p" data-ld="${esc(x.ten)}">Lên đơn</button>${x.lat ? `<a class="btn nho" href="https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lng}" target="_blank" rel="noopener">Chỉ đường</a>` : ''}</div></div>`).join('') : '<div class="panel trong">Không có cửa hàng nào khớp bộ lọc.</div>') + (ds.length > 300 ? `<p class="mut">Hiện 300/${ds.length} — lọc thêm để thấy hết.</p>` : '');
    $('#tmds').querySelectorAll('[data-ld]').forEach((b) => (b.onclick = () => manLenDon(body, b.dataset.ld))); };
  body.querySelectorAll('[data-nhom]').forEach((b) => (b.onclick = () => { TM_S.nhom = TM_S.nhom === b.dataset.nhom ? '' : b.dataset.nhom; veThieuMa(body, r); }));
  $('#tmq').onchange = (e) => { TM_S.quan = e.target.value; ve(); }; if ($('#tms')) $('#tms').onchange = (e) => { TM_S.sale = e.target.value; ve(); };
  $('#tmtim').oninput = (e) => { TM_S.tim = e.target.value; ve(); };
  ve();
}

/* ---------- BÁO CÁO TUẦN / THÁNG (anh chốt 15/12): số máy tự điền + ô viết; tháng KD 10 mục ---------- */
function tuanNay() { const d = new Date(homNay() + 'T00:00:00Z'), w = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - w); const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return d.getUTCFullYear() + '-W' + String(Math.ceil(((d - y0) / 864e5 + 1) / 7)).padStart(2, '0'); }
function kyLui(kieu, ky, n) {
  if (kieu === 'thang') { const d = new Date(Date.UTC(+ky.slice(0, 4), +ky.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); }
  const [y, w] = ky.split('-W').map(Number), j4 = new Date(Date.UTC(y, 0, 4)), t2 = new Date(j4); t2.setUTCDate(j4.getUTCDate() - ((j4.getUTCDay() || 7) - 1) + (w - 1 + n) * 7 + 3);
  const y0 = new Date(Date.UTC(t2.getUTCFullYear(), 0, 1)); return t2.getUTCFullYear() + '-W' + String(Math.ceil(((t2 - y0) / 864e5 + 1) / 7)).padStart(2, '0');
}
async function manBCKy(body) {
  const kieu = BC_S.loai, ky = kieu === 'tuan' ? (BC_S.kyT = BC_S.kyT || tuanNay()) : (BC_S.kyM = BC_S.kyM || homNay().slice(0, 7));
  body.innerHTML = bcSeg() + '<div class="tai">Đang tải báo cáo' + (kieu === 'tuan' ? ' tuần' : ' tháng') + '…</div>';
  await apiDem('bc_ky', { kieu, ky, nv_id: BC_S.nv }, (r, cu) => { if ($('#body') === body && BC_S.loai === kieu) veBCKy(body, r, cu); });
}
function bckGT(x) { return x.v == null ? '—' : x.k === 'tien' ? soVN(x.v) + ' đ' : typeof x.v === 'number' ? soVN(x.v) : esc(x.v); }
function bckSoHTML(ds) { return `<div class="bks">${(ds || []).map((x) => `<div class="${x.canh ? 'canh' : ''}"><small>${esc(x.n)}</small><b>${bckGT(x)}</b>${x.mt != null ? `<span class="mut"> / ${x.k === 'tien' ? soVN(x.mt) + ' đ' : soVN(x.mt)}${x.pt != null ? ' · ' + x.pt + '%' : ''}</span>` : ''}</div>`).join('')}</div>`; }
function bckBang(b) {
  if (!b || !b.dong || !b.dong.length) return '';
  const o = (v, j) => (b.cot[j] === '±%' ? (v == null ? '<td class="so mut">—</td>' : `<td class="so" style="color:${v < 0 ? '#d64545' : '#1e9e5a'}">${v > 0 ? '+' : ''}${v}%</td>`) : typeof v === 'number' ? `<td class="so">${soVN(v)}</td>` : `<td>${esc(v)}</td>`);
  return `<details class="bkd"><summary>Xem danh sách (${b.dong.length})</summary><div class="cuon" style="max-height:360px"><table><thead><tr>${b.cot.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${b.dong.map((d) => `<tr>${d.map(o).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}
function veBCKy(body, r, cu) {
  if (!r.ok) { body.innerHTML = bcSeg() + `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const tuan = r.kieu === 'tuan', nay = homNay(), so = r.so || {}, n = r.nop, nhapK = 'bcnhap|' + r.ma + '|' + r.nguoi.id;
  let nhap = {}; try { nhap = JSON.parse(localStorage.getItem(nhapK) || '{}'); } catch (e) {}
  const gt = (k, sub) => { const v = nhap[k + '.' + sub]; if (v != null) return v; if (tuan) return (n && n[sub]) || ''; return (n && n.viet[k] && n.viet[k][sub]) || ''; };
  const t2 = tuan ? kyThuHai(r.ky) : '';
  const nhan = tuan ? `Tuần ${r.ky.slice(6)} (${ddmmJ(t2)} – ${ddmmJ(ngayCongJ(t2, 6))})` : `Tháng ${r.ky.slice(5)}/${r.ky.slice(0, 4)}`;
  const tt = n ? `<span class="st ${n.tre ? 's3' : 's1'}">Đã nộp ${esc(n.luc.slice(11))} ${esc(ddmmJ(n.luc.slice(0, 10)))}${n.tre ? ' · trễ hạn' : ''}</span>` : `<span class="st ${r.han < nay ? 's3' : 's2'}">Chưa nộp · hạn ${esc(ddmmJ(r.han))}</span>`;
  const o = (k, sub, nhanO, rows) => r.la_toi ? `<label>${nhanO}</label><textarea class="o bkn" data-k="${k}.${sub}" rows="${rows}">${esc(gt(k, sub))}</textarea>` : (gt(k, sub) ? `<div class="bkv"><b>${nhanO}:</b> ${esc(gt(k, sub)).replace(/\n/g, '<br>')}</div>` : '');
  let than = '';
  if (tuan) {
    than = `<div class="panel"><h3>Số tuần (máy tự điền)</h3>${bckSoHTML(so.so)}${so.thieu ? `<p class="mut">❓ ${esc(so.thieu)}</p>` : ''}${so.loi_so ? `<p class="bad">${esc(so.loi_so)}</p>` : ''}</div>
      <div class="panel">${o('', 'da_lam', 'Đã làm được *', 4)}${o('', 'vuong', 'Vướng mắc / cần hỗ trợ', 3)}${o('', 'mai', 'Kế hoạch tuần sau', 3)}${!r.la_toi && !n ? '<p class="mut">Chưa nộp.</p>' : ''}</div>`;
  } else {
    than = (r.mau || []).map((m, i) => { const d = (so.muc || {})[m.k] || {}; return `<div class="panel bkm"><h3>${i + 1}. ${esc(m.ten)}</h3>${bckSoHTML(d.so)}${bckBang(d.bang)}${d.gc ? `<p class="mut">${esc(d.gc)}</p>` : ''}
      ${o(m.k, 'kq', 'Kết quả – nguyên nhân', 2)}${o(m.k, 'kh', 'Kế hoạch tháng sau', 2)}</div>`; }).join('') + (so.thieu ? `<p class="mut">❓ ${esc(so.thieu)}</p>` : '') + (so.loi_so ? `<p class="bad">${esc(so.loi_so)}</p>` : '');
  }
  body.innerHTML = `${bcSeg()}<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">Báo cáo ${tuan ? 'tuần' : 'tháng'}${r.la_toi ? '' : ' — ' + esc(r.nguoi.ten)}</h2><span class="sp"></span>
      ${r.ql ? `<button class="btn nho" id="bctong">Bảng theo người</button>${r.la_toi ? '' : '<button class="btn nho" id="bctoi">Của tôi</button>'}` : ''}</div>
    <div class="loc"><button class="btn nho" id="kylui">‹</button><b>${esc(nhan)}</b><button class="btn nho" id="kytoi" ${r.ky >= kyLui(r.kieu, tuan ? tuanNay() : nay.slice(0, 7), 1) ? 'disabled' : ''}>›</button><span class="sp"></span>${tt}</div>
    <p class="mut">${esc(r.nguoi.ten)} · ${esc(r.nguoi.chuc_vu || '')}${cu ? ' · <span class="st s4">đang cập nhật…</span>' : ''} · số máy điền để tham khảo, anh/chị ghi nhận xét và kế hoạch của mình.</p>
    <div class="panel bkh"><div class="loc" style="margin:0"><h3 style="margin:0">🎯 Kế hoạch ${tuan ? 'tuần' : 'tháng'} ${tuan ? esc(r.ky.slice(6)) : esc(r.ky.slice(5)) + '/' + esc(r.ky.slice(0, 4))}</h3><span class="sp"></span>${r.la_toi ? '<button class="btn nho p" id="khmoi">+ Mục tiêu</button>' : ''}</div>
      ${(r.ke_hoach || []).length ? r.ke_hoach.map((k, i) => `<div class="bkhi"><b>${i + 1}. ${esc(k.muc_tieu)}</b>${k.chi_so_do ? `<span class="mut"> · đo: ${esc(k.chi_so_do)}</span>` : ''}${k.so_viec ? `<span class="mut"> · Sổ ngày ${k.so_xong}/${k.so_viec} việc xong</span>` : ''}
        ${r.la_toi ? `<select class="o" data-khtt="${esc(k.ma)}" style="width:auto;margin:4px 0 0;min-height:34px">${['Đang làm', 'Đạt', 'Không đạt', 'Bỏ'].map((t) => `<option ${t === k.tt ? 'selected' : ''}>${t}</option>`).join('')}</select>` : `<span class="st ${k.tt === 'Đạt' ? 's1' : k.tt === 'Không đạt' ? 's3' : 's2'}">${esc(k.tt)}</span>`}</div>`).join('') : `<p class="mut">${r.la_toi ? 'Chưa có mục tiêu. Bấm "+ Mục tiêu" để lập kế hoạch' + (r.tuong_lai ? ' cho kỳ tới.' : '.') : 'Chưa lập kế hoạch.'}</p>`}
      ${r.la_toi && !r.tuong_lai ? `<p class="mut">Lập trước kế hoạch kỳ sau: bấm › ở trên.</p>` : ''}</div>
    ${r.tuong_lai ? '<p class="mut">Kỳ chưa tới — chỉ lập kế hoạch, báo cáo nộp khi kỳ diễn ra.</p>' : than}
    ${r.la_toi && !r.tuong_lai ? `<div class="panel"><div class="hang" style="justify-content:flex-start"><label class="btn nho">📎 Đính kèm<input type="file" id="bktep" hidden></label><span class="mut" id="bktepn">${n && n.tep ? 'đã có: ' + esc(n.tep.ten) : ''}</span><span class="sp"></span><button class="btn p" id="bknop">${n ? 'Nộp lại (bản mới thay bản cũ)' : 'Nộp báo cáo ' + (tuan ? 'tuần' : 'tháng')}</button></div><p class="mut">Đang viết dở được lưu tạm trên máy này.</p></div>` : (n && n.tep ? `<div class="panel"><a href="#" data-tep="${esc(n.tep.id)}">📎 ${esc(n.tep.ten)}</a></div>` : '')}
    <div class="panel"><h3>Trao đổi</h3>${(r.tl || []).map(bcTL).join('') || '<p class="mut">Chưa có trao đổi.</p>'}${bcO(r.ma + '|Báo cáo ' + (tuan ? 'tuần ' : 'tháng ') + r.ky)}</div>`;
  const veLai = () => { donDemBC(); manBC(body); };
  $('#kylui').onclick = () => { if (tuan) BC_S.kyT = kyLui('tuan', r.ky, -1); else BC_S.kyM = kyLui('thang', r.ky, -1); manBC(body); };
  $('#kytoi').onclick = () => { if (tuan) BC_S.kyT = kyLui('tuan', r.ky, 1); else BC_S.kyM = kyLui('thang', r.ky, 1); manBC(body); };
  if ($('#bctong')) $('#bctong').onclick = () => { BC_S.xem = 'tong'; manBC(body); };
  if ($('#bctoi')) $('#bctoi').onclick = () => { BC_S.nv = ''; manBC(body); };
  body.querySelectorAll('[data-tep]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); moTep(a.dataset.tep); }));
  body.querySelectorAll('.bkn').forEach((t) => (t.oninput = () => { nhap[t.dataset.k] = t.value; localStorage.setItem(nhapK, JSON.stringify(nhap)); }));
  ganBCO(body, veLai);
  body.querySelectorAll('[data-khtt]').forEach((x) => (x.onchange = async () => { const k = await api('sua', { bang: 'ke_hoach_one', ma: x.dataset.khtt, moi: { trang_thai: x.value } }); bao(k.ok ? 'Đã lưu' : k.loi); if (k.ok) donDemBC(); }));
  if ($('#khmoi')) $('#khmoi').onclick = () => {
    hop(`<h3>Mục tiêu ${tuan ? 'tuần ' + esc(r.ky.slice(6)) : 'tháng ' + esc(r.ky.slice(5))}</h3><label>Mục tiêu *</label><input class="o" id="khmt" maxlength="300" placeholder="VD: Mở 5 điểm bán mới quận Cầu Giấy"><label>Đo bằng gì</label><input class="o" id="khdo" maxlength="200" placeholder="VD: 5 đợt mở, M0 ≥ 5 tr"><div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="hok">Lưu</button></div>`);
    $('#hok').onclick = async () => { const mt = $('#khmt').value.trim(); if (!mt) return ($('#hl').textContent = 'Ghi mục tiêu.'); $('#hok').disabled = true;
      const k = await api('ghi', { bang: 'ke_hoach_one', dong: { ky: tuan ? 'Tuần' : 'Tháng', ky_gia_tri: r.ky, muc_tieu: mt, chi_so_do: $('#khdo').value.trim() } });
      if (!k.ok) { $('#hok').disabled = false; return ($('#hl').textContent = k.loi); } dongHop(); bao('Đã thêm mục tiêu'); veLai(); };
  };
  if ($('#bknop')) {
    $('#bktep').onchange = () => ($('#bktepn').textContent = $('#bktep').files[0] ? $('#bktep').files[0].name : '');
    $('#bknop').onclick = async (e) => {
      const v = {}; body.querySelectorAll('.bkn').forEach((t) => { const [k, sub] = t.dataset.k.split('.'); (v[k] = v[k] || {})[sub] = t.value.trim(); });
      const d = tuan ? { da_lam: v[''].da_lam, vuong: v[''].vuong, mai: v[''].mai } : { viet: v };
      if (tuan && !d.da_lam) return bao('Ghi "Đã làm được" trước khi nộp.');
      e.target.disabled = true; bao('Đang nộp…');
      let tep = null; const f = $('#bktep').files[0]; if (f) { try { tep = await docTep(f); } catch (x) { e.target.disabled = false; return bao(x.message || 'Không đọc được file'); } }
      const k = await api('bc_ky_gui', Object.assign({ kieu: r.kieu, ky: r.ky, tep }, d));
      if (!k.ok) { e.target.disabled = false; return bao(k.loi); }
      localStorage.removeItem(nhapK); bao('Đã nộp báo cáo ' + (tuan ? 'tuần' : 'tháng')); veLai();
    };
  }
}
function kyThuHai(ky) { const [y, w] = ky.split('-W').map(Number), j4 = new Date(Date.UTC(y, 0, 4)), t2 = new Date(j4); t2.setUTCDate(j4.getUTCDate() - ((j4.getUTCDay() || 7) - 1) + (w - 1) * 7); return t2.toISOString().slice(0, 10); }
function ngayCongJ(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }

/* Khởi động app ĐẶT CUỐI FILE: mọi const/let (layGoc, TB_S…) đã khai báo xong rồi mới vẽ giao diện.
   Trước đây đặt giữa file → mở lại (vẽ ngay từ dữ liệu nhớ) bị lỗi 'Cannot access layGoc' → phải đăng nhập lại / treo "Đang mở" (V-261217). */
try { const m = new URLSearchParams(location.search).get('mo'); if (m) { S.mo = m; history.replaceState(null, '', location.pathname); } } catch (e) {}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.mo) moTuChuong(e.data.mo); });
S.tok ? batDau() : manDangNhap();
