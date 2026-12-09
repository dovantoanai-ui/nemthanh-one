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
  mac_dinh: 'M4 4h16v16H4z'
};
const svg = (k) => `<svg viewBox="0 0 24 24" class="sv"><path d="${ICO[k] || ICO.mac_dinh}"/></svg>`;

/* Menu mỗi phòng: [nhãn, loại màn, khóa bảng, chỉ Chủ?] */
const MENU = {
  'dieu-hanh': [['Hôm nay', 'hom_nay'], ['Việc', 'nhap', 'viec', 'viec_one'], ['Đề xuất', 'de_xuat'], ['Kế hoạch', 'bang', 'ke_hoach'],
    ['Cảnh báo', 'bang', 'canh_bao'], ['Nhận xét', 'bang', 'nhan_xet'], ['Chấm công', 'bang', 'cham_cong'], ['Đồng bộ dữ liệu', 'bang', 'log_dong_bo'], ['Danh mục', 'danh_muc', null, true]],
  'kinh-doanh': [['Tổng quan', 'tong_quan'], ['Đơn đặt (nhập mới)', 'nhap', 'don_dat_one', 'don_dat_one'], ['Ghé thăm (nhập mới)', 'nhap', 'ghe_tham_one', 'ghe_tham_one'], ['Thu tiền CH (nhập mới)', 'nhap', 'thu_tien_ch_one', 'thu_tien_ch_one'], ['Đơn đặt', 'bang', 'don_dat_hang'], ['Đơn phát sinh', 'bang', 'don_phat_sinh'], ['Ghé thăm', 'bang', 'ghe_tham'],
    ['Cửa hàng', 'bang', 'cua_hang'], ['Nhật ký cửa hàng', 'bang', 'ch_nhat_ky'], ['KPI tháng', 'bang', 'kpi_thang']],
  'giao-van': [['Tổng quan', 'tong_quan'], ['Hóa đơn giao (nhập mới)', 'nhap', 'hoa_don_one', 'hoa_don_one'], ['Thu tiền CH (nhập mới)', 'nhap', 'thu_tien_ch_one', 'thu_tien_ch_one'], ['Đơn đặt trên One', 'nhap', 'don_dat_one', 'don_dat_one'], ['Hóa đơn', 'bang', 'hoa_don'], ['Lỗi hóa đơn', 'bang', 'loi_hoa_don'], ['Trạng thái giao', 'bang', 'trang_thai_giao'],
    ['Đơn phát sinh', 'bang', 'don_phat_sinh'], ['Chấm công', 'bang', 'cham_cong']],
  'kho': [['Tổng quan', 'tong_quan'], ['Phiếu kho (nhập mới)', 'nhap', 'phieu_kho_one', 'phieu_kho_one'], ['Kho Hà Nội', 'bang', 'kho_ha_noi'], ['Kho Thanh Hóa', 'bang', 'kho_thanh_hoa'], ['Sản lượng', 'bang', 'san_luong'],
    ['Gửi Hà Nội', 'bang', 'gui_ha_noi'], ['Bán lẻ Thanh Hóa', 'bang', 'ban_le_th'], ['Chấm công', 'bang', 'cham_cong']],
  'ke-toan': [['Tổng quan', 'tong_quan'], ['Sổ quỹ (nhập mới)', 'nhap', 'so_quy_one', 'so_quy_one'], ['Thu tiền CH (xác nhận)', 'nhap', 'thu_tien_ch_one', 'thu_tien_ch_one'], ['Đề xuất chi (duyệt)', 'nhap', 'de_xuat_chi_one', 'de_xuat_chi_one'], ['Hóa đơn giao trên One', 'nhap', 'hoa_don_one', 'hoa_don_one'], ['Công nợ – giao dịch', 'bang', 'cong_no_giao_dich'], ['Sổ quỹ HN', 'bang', 'so_quy_hn'], ['Quỹ tiền mặt', 'bang', 'quy_tien_mat'],
    ['Đề xuất chi', 'bang', 'de_xuat_chi'], ['Hóa đơn', 'bang', 'hoa_don'], ['Chấm công', 'bang', 'cham_cong']],
  'cskh': [['Tổng quan', 'tong_quan'], ['Phản hồi khách (nhập mới)', 'nhap', 'phan_hoi_one', 'phan_hoi_one'], ['Nhật ký cửa hàng', 'bang', 'ch_nhat_ky'], ['Cửa hàng', 'bang', 'cua_hang'], ['Chấm công', 'bang', 'cham_cong']]
};
Object.keys(MENU).forEach((k) => { if (k !== 'ke-toan') MENU[k].push(['Đề xuất chi', 'nhap', 'de_xuat_chi_one', 'de_xuat_chi_one']); });
MENU['kinh-doanh'].push(['Phản hồi khách', 'nhap', 'phan_hoi_one', 'phan_hoi_one']);
const NHAN_COT = { ngay: 'Ngày', cua_hang: 'Cửa hàng', nguoi_giao: 'Người giao', san_pham: 'Sản phẩm', so_luong: 'SL', thanh_tien: 'Thành tiền',
  tinh_trang: 'Tình trạng', trang_thai: 'Trạng thái', ghi_chu: 'Ghi chú', nhan_vien: 'Nhân viên', nv: 'NV', sale: 'Sale', noi_dung: 'Nội dung' };

const S = { tok: localStorage.getItem(K.tok) || '', toi: JSON.parse(localStorage.getItem(K.toi) || 'null'), pb: [], dang: null, man: 0 };

/* Apps Script MỚI "NemThanh-One-API" (URL công khai; quyền kiểm bằng phiên PIN). text/plain để trình duyệt không chặn CORS. */
const API_URL = 'https://script.google.com/macros/s/AKfycbzFxzRhl-Iw9CXEjLWrj80L5tDj1VVOfVZjJb11BA-E39fwcrph4JVk_SWYmuJuAhBabQ/exec';
const DOC_LAI_DUOC = new Set(['ping', 'ds_dang_nhap', 'toi', 'bang', 'hom_nay', 'dm_doc']);
async function api(loai, d = {}) {
  let r = null;
  const lanToiDa = DOC_LAI_DUOC.has(loai) ? 3 : 1;
  for (let lan = 1; lan <= lanToiDa && !r; lan++) {
    try {
      const res = await fetch(API_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ loai, token: S.tok, ...d }) });
      r = await res.json();
    } catch (e) { if (lan < lanToiDa) await new Promise((ok) => setTimeout(ok, 500 * lan)); }
  }
  if (!r) r = { ok: false, loi: 'Không kết nối được máy chủ dữ liệu. Kiểm tra mạng rồi thử lại.' };
  if (r.can_dang_nhap) { thoat(true); }
  return r;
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
function hop(html) { const h = $('#hop'); h.innerHTML = `<div class="k2">${html}</div>`; h.hidden = false; h.onclick = (e) => { if (e.target === h) dongHop(); }; }
function dongHop() { $('#hop').hidden = true; $('#hop').innerHTML = ''; }
function thoat(hetHan) { donDem(); localStorage.removeItem(K.tok); localStorage.removeItem(K.toi); S.tok = ''; S.toi = null; if (hetHan) bao('Phiên đã hết, mời đăng nhập lại.'); manDangNhap(); }

/* ---------- ĐĂNG NHẬP ---------- */
async function manDangNhap(khoiTao) {
  localStorage.removeItem('one_pb');
  $('#app').innerHTML = `<div class="lg"><div class="l"><div class="logo"><i>NT</i>NemThanh One</div>
    <div><h1>Một app cho cả công ty.</h1><p>Điều hành · Kinh doanh · Giao vận · Kho &amp; Sản xuất · Kế toán · CSKH — chung một chỗ đăng nhập, chung một bộ dữ liệu.</p></div>
    <p class="mut" style="color:#7fa892">Hệ cũ vẫn chạy song song.</p></div>
    <div class="r"><div class="form" id="f"><div class="tai">Đang tải danh sách…</div></div></div></div>`;
  const r = await api('ds_dang_nhap');
  const f = $('#f');
  if (!r.ok) { f.innerHTML = `<h2>Chưa kết nối được</h2><p class="loi">${esc(r.loi)}</p><button class="cta" onclick="manDangNhap()">Thử lại</button>`; return; }
  const ds = r.ds || [];
  const kt = khoiTao || !r.co_chu;
  const opts = ds.map((x) => `<option value="${esc(x.id)}">${esc(x.ten)}</option>`).join('');
  f.innerHTML = `<h2>${kt ? 'Khởi tạo tài khoản Chủ' : 'Đăng nhập'}</h2>
    <p class="mut">${kt ? 'Chọn tên anh, nhập mã khởi tạo (chạy hàm caiDat / taoMaKhoiTao trong Apps Script để lấy) rồi đặt PIN mới.' : 'Chọn tên và nhập PIN cá nhân.'}</p>
    <label for="nv">Tên</label><select id="nv" class="o"><option value="">— chọn —</option>${opts}</select>
    ${kt ? '<label for="ma">Mã khởi tạo</label><input id="ma" class="o" autocomplete="off">' : ''}
    <label>${kt ? 'PIN mới (4–6 số)' : 'PIN'}</label>
    <div class="dots" id="dots"></div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="x" aria-label="Xóa">⌫</button><button data-k="0">0</button><button data-k="ok" aria-label="Xong">✓</button></div>
    <button class="cta" id="vao">${kt ? 'Khởi tạo và vào' : 'Vào hệ thống'}</button><div class="loi" id="loi"></div>
    ${!kt && r.co_chu ? '' : ''}`;
  const nhoNV = localStorage.getItem('one_nv'); if (nhoNV) $('#nv').value = nhoNV;
  let pin = '';
  const ve = () => { $('#dots').innerHTML = Array.from({ length: Math.max(4, pin.length) }, (_, i) => `<b class="${i < pin.length ? 'f' : ''}"></b>`).join(''); };
  ve();
  const vao = async () => {
    const nv = $('#nv').value; if (!nv) return ($('#loi').textContent = 'Chọn tên trước.');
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
    const r = await api('doi_pin', { pin_cu: $('#p0').value, pin_moi: $('#p1').value });
    if (!r.ok) return ($('#pl').textContent = r.loi);
    dongHop(); bao('Đã đổi PIN.'); if (batBuoc) batDau();
  };
}

/* ---------- CỔNG PHÒNG BAN ---------- */
async function batDau() {
  document.onkeydown = null;
  if (!S.tok) return manDangNhap();
  const pbLuu = JSON.parse(localStorage.getItem('one_pb') || 'null');
  if (S.toi && pbLuu) { S.pb = pbLuu; veCong(); api('toi').then((r) => { if (r.ok) { S.toi = r.toi; S.pb = r.phong_ban || []; localStorage.setItem(K.toi, JSON.stringify(S.toi)); localStorage.setItem('one_pb', JSON.stringify(S.pb)); } }); return; }
  const r = await api('toi');
  if (!r.ok) return;
  S.toi = r.toi; S.pb = r.phong_ban || []; localStorage.setItem(K.toi, JSON.stringify(S.toi)); localStorage.setItem('one_pb', JSON.stringify(S.pb));
  veCong();
}
function veCong() {
  const cua = S.pb.filter((p) => p.trang_thai !== 'dong' && S.toi.phong_ban.includes(p.id));
  taiNgam(cua);
  if (cua.length === 1 && S.toi.vai !== 'chu') return moPB(cua[0].id);
  manCong(cua);
}
function manCong(cua) {
  const gio = new Date().getHours();
  const chao = gio < 11 ? 'Chào buổi sáng' : gio < 14 ? 'Chào buổi trưa' : gio < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  $('#app').innerHTML = `<div class="pt"><div class="hd"><div class="row"><div class="logo"><i>NT</i>NemThanh One</div><span class="sp"></span>
      <button class="hbtn" onclick="doiPin()">Đổi PIN</button><button class="hbtn" onclick="thoat()">Thoát</button></div>
      <h1>${chao}, ${esc(S.toi.ten_goi)}</h1><p class="sub">${esc(vaiTen(S.toi.vai))} · chọn phòng ban để làm việc</p></div>
    <div class="grid">${cua.map((p) => `<button class="card" onclick="moPB('${esc(p.id)}')"><div class="ic">${svg(p.id)}</div><b>${esc(p.ten)}</b><span>${esc(p.mo_ta || '')}</span></button>`).join('') || '<div class="panel">Tài khoản chưa được gán phòng ban. Nhờ anh Toàn gán ở Danh mục.</div>'}</div>
    <div class="chan">Dữ liệu đọc từ 8 sổ NemThanh One, đồng bộ từ hệ cũ mỗi 10–30 phút. · <a href="${BAN_CU}" target="_blank" rel="noopener">Mở hệ cũ</a></div></div>`;
}
/* Tải ngầm số tổng quan các phòng có quyền (lần bấm vào phòng hiện ngay). Mỗi phiên chỉ 1 lần / 5 phút. */
let _taiNgamLuc = 0;
function taiNgam(cua) {
  if (Date.now() - _taiNgamLuc < 300000) return; _taiNgamLuc = Date.now();
  cua.forEach((p) => { if (p.id === 'dieu-hanh') apiDem('hom_nay', {}, () => {}); else if ((MENU[p.id] || []).some((m) => m[1] === 'tong_quan')) apiDem('tong_quan', { pb: p.id }, () => {}); });
}
const vaiTen = (v) => ({ chu: 'Chủ', ql: 'Quản lý', nv: 'Nhân viên' }[v] || 'Nhân viên');

/* ---------- KHUNG PHÒNG BAN ---------- */
function moPB(id) {
  S.dang = id; S.man = 0;
  const p = S.pb.find((x) => x.id === id) || { ten: id };
  const menu = (MENU[id] || []).filter((m) => !m[3] || S.toi.vai === 'chu');
  const nhieu = S.toi.vai === 'chu' || S.toi.phong_ban.length > 1;
  $('#app').innerHTML = `<div class="sh"><nav class="side"><div class="logo"><i>NT</i>NemThanh One</div><h4>${esc(p.ten)}</h4>
      ${menu.map((m, i) => `<button data-i="${i}">${esc(m[0])}</button>`).join('')}
      <h4>Tài khoản</h4><button onclick="doiPin()">Đổi PIN</button><button onclick="thoat()">Thoát</button></nav>
    <div class="main"><div class="top">${nhieu ? '<button class="btn" onclick="batDau()">← Phòng ban</button>' : ''}<span class="pill">${esc(p.ten)}</span><span class="sp"></span>
      <span class="mut">${esc(S.toi.ten_goi)} · ${esc(vaiTen(S.toi.vai))}</span><a class="btn" href="${BAN_CU}" target="_blank" rel="noopener">Mở bản cũ</a></div>
      <div class="tabs">${menu.map((m, i) => `<button data-i="${i}">${esc(m[0])}</button>`).join('')}</div>
      <div class="body" id="body"></div></div></div>`;
  document.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => chonMan(menu, Number(b.dataset.i))));
  chonMan(menu, 0);
}
function chonMan(menu, i) {
  S.man = i;
  document.querySelectorAll('[data-i]').forEach((b) => b.classList.toggle('on', Number(b.dataset.i) === i));
  const m = menu[i]; const body = $('#body');
  body.innerHTML = '<div class="tai">Đang tải…</div>';
  if (m[1] === 'hom_nay') return manHomNay(body);
  if (m[1] === 'danh_muc') return manDanhMuc(body);
  if (m[1] === 'tong_quan') return manTongQuan(body, S.dang);
  if (m[1] === 'nhap') return manNhap(body, m[0], m[2], m[3]);
  if (m[1] === 'de_xuat') return manDeXuat(body);
  return manBang(body, m[0], m[2]);
}

/* ---------- MÀN BẢNG CHUNG ---------- */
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
  $('#loc').onclick = chay; $('#tim').onkeydown = (e) => e.key === 'Enter' && chay();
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
async function manHomNay(body) { await apiDem('hom_nay', {}, (r, cu) => { if ($('#body') === body && S.dang === 'dieu-hanh') veHomNay(body, r, cu); }); }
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
async function manTongQuan(body, pb) {
  const ten = (S.pb.find((p) => p.id === pb) || {}).ten || pb;
  await apiDem('tong_quan', { pb }, (r, cu) => { if ($('#body') === body && S.dang === pb) veTongQuan(body, ten, r, cu); });
}
const gtri = (v, k) => (k === 'tien' ? soVN(v) + ' đ' : typeof v === 'number' ? soVN(v) : esc(v));
function veTongQuan(body, ten, r, cu) {
  if (!r.ok) { body.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
  const b = r.bieu, max = b ? Math.max(1, ...b.cot) : 1;
  body.innerHTML = `<h2 class="t">Tổng quan · ${esc(ten)}</h2>
   <p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}Tính lúc ${esc(String(r.tinh_luc || '').replace('T', ' ').slice(0, 16))} từ sổ NemThanh One${r.chi_cua_toi ? ' · chỉ số của anh/chị' : ''}</p>
   <div class="kpis">${(r.the || []).map((t) => `<div class="k"><small>${esc(t.n)}</small><b class="${t.k === 'warn' ? 'warn' : t.k === 'ok' ? 'ok' : ''}" style="${t.k === 'tien' ? 'font-size:21px' : ''}">${gtri(t.v, t.k)}</b></div>`).join('')}</div>
   ${b && b.cot.length ? `<div class="panel"><h3>${esc(b.t)}</h3><div class="bars">${b.cot.map((v, i) => `<div style="height:${Math.round((v / max) * 100)}%"><em>${v ? soVN(v) : ''}</em><span>${esc(b.nhan[i])}</span></div>`).join('')}</div></div>` : ''}
   ${(r.bang || []).map((t) => `<div class="panel"><h3>${esc(t.t)}</h3>${t.dong.length ? `<div class="cuon"><table><thead><tr>${t.cot.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.dong.map((d) => `<tr>${d.map((v) => (typeof v === 'number' ? `<td class="so">${soVN(v)}</td>` : `<td title="${esc(v)}">${esc(v)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="trong">Chưa có số.</div>'}${t.gc ? `<p class="mut">${esc(t.gc)}</p>` : ''}</div>`).join('')}
   ${r.gc ? `<p class="mut">${esc(r.gc)}</p>` : ''}`;
}

/* ---------- NHẬP LIỆU (ghi vào bảng riêng của One) ---------- */
const FORM = {
  viec_one: { nut: '+ Giao việc', ai: ['chu', 'ql'],
    them: [['viec', 'Việc cần làm', 'vb'], ['nguoi_nhan', 'Người nhận', 'nguoi'], ['han', 'Hạn', 'ngay'], ['uu_tien', 'Ưu tiên', ['Thường', 'Gấp']], ['ghi_chu', 'Ghi chú', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Chờ nhận', 'Đang làm', 'Hoàn thành', 'Đã hủy']], ['han', 'Hạn', 'ngay'], ['nguoi_nhan', 'Người nhận', 'nguoi'], ['ghi_chu', 'Ghi chú', 'chu?']] },
  phieu_kho_one: { nut: '+ Phiếu kho', ai: ['chu', 'ql', 'nv'],
    them: [['kho', 'Kho', ['Hà Nội', 'Thanh Hóa']], ['ngay', 'Ngày', 'ngay'], ['loai', 'Loại', ['Nhập kho', 'Xuất giao', 'Nhận về', 'Gửi Hà Nội', 'Bán lẻ', 'Tặng', 'Hủy']],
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
    them: [['ngay_giao', 'Ngày giao', 'ngay'], ['cua_hang', 'Cửa hàng', 'ch'], ['ghi_chu', 'Ghi chú', 'chu?']], dongSP: [['so_luong', 'SL', 'so']],
    sua: [['trang_thai', 'Trạng thái', ['Mới', 'Đã giao', 'Hủy']], ['ghi_chu', 'Ghi chú', 'chu?']], suaPb: ['kinh-doanh', 'giao-van'] },
  ghe_tham_one: { nut: '+ Ghé thăm', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['cua_hang', 'Cửa hàng', 'ch'], ['ket_qua', 'Kết quả', ['Có đơn', 'Không đơn', 'Đóng cửa', 'Khác']], ['ton_ke', 'Tồn trên kệ', 'chu?'], ['ghi_chu', 'Ghi chú', 'chu?']] },
  hoa_don_one: { nut: '+ Hóa đơn giao', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['cua_hang', 'Cửa hàng', 'ch'], ['thanh_toan', 'Thanh toán', ['Chưa thanh toán', 'Đã thanh toán']], ['ghi_chu', 'Ghi chú', 'chu?']],
    dongSP: [['tinh_trang', 'Loại', ['Giao', 'Đổi', 'Tặng', 'Thu hồi']], ['so_luong', 'SL', 'so']],
    sua: [['trang_thai', 'Trạng thái', ['Hiệu lực', 'Đã hủy']], ['thanh_toan', 'Thanh toán', ['Chưa thanh toán', 'Đã thanh toán']], ['ghi_chu', 'Ghi chú', 'chu?']] },
  phan_hoi_one: { nut: '+ Phản hồi khách', ai: ['chu', 'ql', 'nv'],
    them: [['ngay', 'Ngày', 'ngay'], ['khach', 'Khách (tên / SĐT)', 'chu'], ['kenh', 'Kênh', ['Điện thoại', 'Zalo', 'Messenger', 'Tại cửa hàng', 'Khác']], ['noi_dung', 'Nội dung', 'vb'], ['muc_do', 'Mức độ', ['Thường', 'Gấp']], ['xu_ly', 'Đã xử lý thế nào', 'chu?']],
    sua: [['trang_thai', 'Trạng thái', ['Mới', 'Đang xử lý', 'Đã xong']], ['xu_ly', 'Đã xử lý thế nào', 'chu?']] }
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
  else if (kieu === 'ch') o = `<input class="o" list="dl_ch" data-k="${k}" value="${esc(v)}" placeholder="Gõ vài chữ tên cửa hàng…" autocomplete="off">`;
  else if (kieu === 'tien') o = `<input class="o" inputmode="numeric" data-k="${k}" value="${esc(v)}" placeholder="vd 1500000" oninput="this.nextElementSibling&&(this.nextElementSibling.textContent=(Number(this.value.replace(/\\D/g,''))||0).toLocaleString('vi-VN')+' đ')"><small class="mut"></small>`;
  else if (kieu === 'ngay') o = `<input type="date" class="o" data-k="${k}" value="${esc(String(v).slice(0, 10) || homNay())}">`;
  else if (kieu === 'so') o = `<input type="number" inputmode="decimal" min="0" step="any" class="o" data-k="${k}" value="${esc(v)}">`;
  else if (kieu === 'vb') o = `<textarea class="o" rows="3" data-k="${k}">${esc(v)}</textarea>`;
  else o = `<input class="o" data-k="${k}" value="${esc(v)}">`;
  return `<label>${esc(nhan)}${String(kieu).endsWith('?') ? '' : ' *'}</label>${o}`;
}
const layForm = () => {
  const o = Object.fromEntries([...document.querySelectorAll('#hop [data-k]')].map((x) => [x.dataset.k, x.value]));
  const dsp = [...document.querySelectorAll('#hop .dsp')];
  if (dsp.length) o.chi_tiet = dsp.map((d) => Object.fromEntries([...d.querySelectorAll('[data-c]')].map((x) => [x.dataset.c, x.value]))).filter((x) => x.san_pham);
  return o;
};
const dlCH = () => `<datalist id="dl_ch">${DS_CHON.cua_hang.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
async function manNhap(body, ten, bangDoc, bangGhi) {
  const f = FORM[bangGhi];
  const duocGhi = f && f.ai.includes(S.toi.vai);
  body.innerHTML = `<div class="loc" style="margin-top:0"><h2 class="t" style="margin:0">${esc(ten)}</h2><span class="sp"></span>${duocGhi ? `<button class="btn o" id="them">${esc(f.nut)}</button>` : ''}</div><div id="ds"><div class="tai">Đang tải…</div></div>`;
  const moForm = async (gt, loi) => {
    await dsChon();
    const ct = (gt && gt.chi_tiet && gt.chi_tiet.length) ? gt.chi_tiet : [null, null, null];
    hop(`<h3>${esc(f.nut.replace('+ ', ''))}</h3>${f.them.map((x) => oNhap(x, gt && gt[x[0]])).join('')}${f.them.some((x) => x[2] === 'ch') ? dlCH() : ''}
      ${f.dongSP ? `<label>Sản phẩm *</label><div id="dsps">${ct.map((x) => dongSPHtml(f, x)).join('')}</div><button class="btn nho" type="button" id="themsp">+ Thêm dòng</button>` : ''}
      <div class="loi" id="hl">${esc(loi || '')}</div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="hok">Lưu</button></div>`);
    if (f.dongSP) $('#themsp').onclick = () => $('#dsps').insertAdjacentHTML('beforeend', dongSPHtml(f));
    $('#hok').onclick = async () => {
      const dong = layForm();
      dongHop(); bao('Đang lưu…'); // đóng ngay, lưu ngầm; lỗi thì mở lại form kèm dữ liệu
      const r = await api('ghi', { bang: bangGhi, dong });
      if (!r.ok) return moForm(dong, r.loi);
      bao('Đã lưu ' + r.ma + (r.so_dong > 1 ? ` (${r.so_dong} dòng)` : '') + (r.tong_tien ? ` · ${soVN(r.tong_tien)} đ` : '') + (r.thieu_gia && r.thieu_gia.length ? ` · CHƯA có giá: ${r.thieu_gia.join(', ')}` : '')); if ($('#ds')) veDsNhap(bangDoc, bangGhi);
    };
  };
  if (duocGhi) $('#them').onclick = () => moForm();
  veDsNhap(bangDoc, bangGhi);
}
async function veDsNhap(bangDoc, bangGhi) {
  const f = FORM[bangGhi];
  await apiDem('bang', { bang: bangDoc, gioi_han: 200 }, (r, cu) => {
    const ds = $('#ds'); if (!ds) return;
    if (!r.ok) { ds.innerHTML = `<div class="panel bad">${esc(r.loi)}</div>`; return; }
    if (!r.dong.length) { ds.innerHTML = '<div class="panel trong">Chưa có dòng nào.</div>'; return; }
    const an = new Set(['tao_luc', 'sua_luc', 'sua_boi', 'giaoviec_ma', 'tep', 'nguon', 'khoi', 'bat_dau']);
    const cot = Object.keys(r.dong[0]).filter((c) => !c.startsWith('_') && !an.has(c));
    const coNguon = '_nguon' in r.dong[0];
    const suaDuoc = (d) => f && f.sua && (bangDoc === bangGhi || d._nguon === 'One') && (S.toi.vai === 'chu' || (f.suaPb ? (S.toi.phong_ban || []).some((x) => f.suaPb.includes(x)) : f.ai.includes(S.toi.vai) && (S.toi.vai !== 'nv' || d.nguoi_tao === S.toi.ten_goi)));
    ds.innerHTML = `<div class="panel"><p class="mut">${cu ? '<span class="st s4">đang cập nhật…</span> ' : ''}${soVN(r.tong)} dòng${coNguon ? ' · gộp việc hệ cũ và việc giao trên One' : ''}</p><div class="cuon"><table><thead><tr>${coNguon ? '<th>Nguồn</th>' : ''}${cot.map((c) => `<th>${esc(c.replace(/_/g, ' '))}</th>`).join('')}<th></th></tr></thead><tbody>
      ${r.dong.map((d, i) => `<tr>${coNguon ? `<td><span class="st ${d._nguon === 'One' ? 's1' : 's4'}">${esc(d._nguon)}</span></td>` : ''}${cot.map((c) => `<td title="${esc(d[c])}">${esc(String(d[c]).replace('T', ' ').replace(/:00$/, ''))}</td>`).join('')}<td>${suaDuoc(d) && (i === 0 || r.dong[i - 1].ma !== d.ma) ? `<button class="btn nho" data-s="${i}">Sửa</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
    ds.querySelectorAll('[data-s]').forEach((b) => (b.onclick = async () => {
      const d = r.dong[Number(b.dataset.s)]; await dsChon();
      hop(`<h3>Sửa ${esc(d.ma)}</h3>${f.sua.map((x) => oNhap(x, d[x[0]])).join('')}<div class="loi" id="hl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="hok">Lưu</button></div>`);
      $('#hok').onclick = async () => {
        const moi = layForm(); Object.keys(moi).forEach((k) => { if (moi[k] === String(d[k] == null ? '' : d[k])) delete moi[k]; });
        if (!Object.keys(moi).length) return dongHop();
        dongHop(); bao('Đang lưu…');
        const k = await api('sua', { bang: bangGhi, ma: d.ma, moi });
        if (!k.ok) return bao('Chưa sửa được: ' + k.loi);
        bao('Đã sửa.'); if ($('#ds')) veDsNhap(bangDoc, bangGhi);
      };
    }));
  });
}

/* ---------- ĐỀ XUẤT: Chủ quyết ngay trên app ---------- */
async function manDeXuat(body) {
  body.innerHTML = '<h2 class="t">Đề xuất</h2><p class="mut">Đề xuất lấy từ hệ cũ; quyết của anh lưu trên One.</p><div id="ds"><div class="tai">Đang tải…</div></div>';
  const [dx, qd] = await Promise.all([api('bang', { bang: 'de_xuat', gioi_han: 200 }), api('bang', { bang: 'quyet_de_xuat', gioi_han: 1000 })]);
  const ds = $('#ds'); if (!ds) return;
  if (!dx.ok) { ds.innerHTML = `<div class="panel bad">${esc(dx.loi)}</div>`; return; }
  const daQuyet = {}; (qd.dong || []).forEach((q) => { if (!daQuyet[q.de_xuat_ma]) daQuyet[q.de_xuat_ma] = q; });
  const chu = S.toi.vai === 'chu';
  const st = (x) => (/^Duyệt/.test(x) ? 's1' : /Không/.test(x) ? 's3' : 's2');
  ds.innerHTML = dx.dong.length ? dx.dong.map((d) => { const q = daQuyet[d.ma]; const quyet = (q && q.quyet) || d.quyet;
    return `<div class="panel"><div class="loc" style="margin:0 0 6px"><b>${esc(d.nguoi)}</b><span class="mut">${esc(String(d.luc).replace('T', ' ').slice(0, 16))} · ${esc(d.khoi)}</span><span class="sp"></span>${quyet ? `<span class="st ${st(quyet)}">${esc(quyet)}${q ? ' (One)' : ''}</span>` : '<span class="st s2">Chờ quyết</span>'}</div>
      <div>${esc(d.noi_dung)}</div>${d.ly_do ? `<p class="mut">Lý do: ${esc(d.ly_do)}</p>` : ''}${d.can_gi ? `<p class="mut">Cần: ${esc(d.can_gi)}</p>` : ''}
      ${chu && !quyet ? `<div class="hang" style="justify-content:flex-start">${['Duyệt', 'Không duyệt', 'Hoãn'].map((x) => `<button class="btn nho ${x === 'Duyệt' ? 'p' : ''}" data-q="${esc(d.ma)}" data-v="${x}">${x}</button>`).join('')}</div>` : ''}</div>`; }).join('') : '<div class="panel trong">Chưa có đề xuất.</div>';
  ds.querySelectorAll('[data-q]').forEach((b) => (b.onclick = async () => {
    const ghiChu = b.dataset.v === 'Duyệt' ? '' : (prompt('Ghi chú cho người đề xuất (có thể bỏ trống):') || '');
    b.disabled = true;
    const r = await api('ghi', { bang: 'quyet_de_xuat', dong: { de_xuat_ma: b.dataset.q, quyet: b.dataset.v, ghi_chu: ghiChu } });
    if (!r.ok) { b.disabled = false; return bao(r.loi); }
    bao('Đã ghi quyết: ' + b.dataset.v); manDeXuat(body);
  }));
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

Object.assign(window, { manDangNhap, doiPin, thoat, batDau, moPB, dongHop });
S.tok ? batDau() : manDangNhap();
