/* PHÒNG KẾ TOÁN (V-261226-24). Nạp TRƯỚC app.js, chỉ khai báo hàm. Máy chủ: gas/48_ke_toan.js.
   4 màn: Tổng quan (việc hôm nay) · Xuất hóa đơn + Danh bạ thuế · Bán hàng → MISA · Công nợ. */
'use strict';
const KT_S = { hd: null, xem: 'ds', tim: '', loc: '', misa: null, ngay: '', bo: new Set(), cn: null, cnTim: '', cnSale: '', cnTuoi: '' };
const ktK = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const ktVN = (iso) => String(iso).split('-').reverse().join('/');
const ktTong = (ds, f) => ds.reduce((a, x) => a + f(x), 0);
const ktSo = (s) => { const t = String(s).trim().replace(/\s/g, ''); return Number(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.')) || 0; }; // "52.000" = 52000, "2,5" = 2.5
const ktSoO = (n) => { if (!n) return ''; const [a, b] = String(n).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };
const ktKhop = (tim, ...cot) => !tim || ktK(cot.join(' ')).includes(ktK(tim));

/* ---------- khung chung: tải, báo lỗi, nhập mã kết nối ---------- */
function ktHong(body, ten, r, lai) {
  if (!r.can_ma) body.innerHTML = `<h2 class="t ktm">${ten}</h2><div class="panel"><p class="bad">${esc(r.loi)}</p><button class="btn" id="ktlai">Thử lại</button></div>`;
  else if (r.can_ma === 'cho') body.innerHTML = `<h2 class="t ktm">${ten}</h2><div class="panel"><b>Chưa nối với app kế toán cũ</b><p class="mut">Nhờ Giám đốc mở màn này và nhập mã kết nối một lần. Sau đó mọi người trong phòng dùng được ngay.</p><button class="btn" id="ktlai">Tải lại</button></div>`;
  else body.innerHTML = `<h2 class="t ktm">${ten}</h2><div class="panel"><b>Nối với app kế toán cũ</b><p class="mut">Nhập một lần token anh đã cấp cho kế toán dùng app cũ. One lưu ở máy chủ, không hiện lại trên máy nào.</p><label for="ktma">Token</label><input class="o" type="password" id="ktma" autocomplete="off"><div class="loi" id="ktml"></div><button class="btn p" id="ktmo">Kiểm tra và lưu</button></div>`;
  if ($('#ktlai')) $('#ktlai').onclick = lai;
  if ($('#ktmo')) $('#ktmo').onclick = async () => { const n = $('#ktmo'); n.disabled = true; n.textContent = 'Đang kiểm tra…'; const k = await api('kt_ma', { ma: $('#ktma').value.trim() }); if (!n.isConnected) return; if (!k.ok) { n.disabled = false; n.textContent = 'Kiểm tra và lưu'; return ($('#ktml').textContent = k.loi); } bao('Đã nối app kế toán'); lai(); };
}
const ktCho = (ten, chu) => `<h2 class="t ktm">${ten}</h2><div class="panel"><div class="tai">${chu}</div></div>`;
/** Bấm nút ghi: khóa nút, hiện chữ chờ, lỗi hiện tại chỗ. Trả kết quả khi xong và hộp vẫn mở. */
async function ktGui(nut, cho, loi, loai, d) {
  const cu = nut.textContent; nut.disabled = true; nut.textContent = cho; if (loi) loi.textContent = '';
  const r = await api(loai, d); if (!nut.isConnected) { if (!r.ok) bao(r.loi); return r.ok ? r : null; }
  if (!r.ok) { nut.disabled = false; nut.textContent = cu; if (loi) loi.textContent = r.loi; else bao(r.loi); return r.cu_hon ? r : null; }
  nut.disabled = false; nut.textContent = cu; return r;
}
let _ktXlsx = null;
function ktXlsx() {
  if (window.XLSX) return Promise.resolve(true);
  return (_ktXlsx = _ktXlsx || new Promise((ok) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.integrity = 'sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw'; s.crossOrigin = 'anonymous'; s.onload = () => ok(true); s.onerror = () => { _ktXlsx = null; s.remove(); ok(false); }; document.head.appendChild(s); }));
}
function ktTai(aoa, tab, ten) { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), tab); XLSX.writeFile(wb, ten); }
const KT_MANG = 'Chưa tải được bộ tạo Excel. Kiểm tra mạng rồi bấm lại.';

/* ---------- TỔNG QUAN: việc hôm nay ---------- */
async function manKtNay(body) {
  await apiDem('kt_nay', {}, (r, cu) => {
    if ($('#body') !== body) return; if (!r.ok) return ktHong(body, 'Việc kế toán', r, () => manKtNay(body));
    const co = [], xong = [], dong = (dk, ten, phu, so, di, mau) => (dk ? co : xong).push(`<button class="ntn" data-di="${di}"><span><b>${ten}</b><span class="mut">${phu}</span></span><span class="ntp">${so === '' ? '›' : `<span class="st ${mau || 's2'}">${so}</span>`}</span></button>`);
    dong(1, 'Xuất hóa đơn hôm nay', 'Kéo danh sách, điền chỗ thiếu, tải file cho meInvoice', '', 'kt_hd');
    if (r.misa.length) r.misa.forEach((x) => dong(1, `Bán hàng ngày ${ddmmJ(x.ngay)} chưa vào MISA`, `${x.con} trên ${x.tong} phiếu chưa có trong file`, x.con, 'kt_misa|' + x.ngay));
    else dong(!r.misa_dung, 'Bán hàng sang MISA', r.misa_dung ? 'Các phiếu đều đã có trong file' : 'Soát giá, mã khách rồi tải file nhập MISA', r.misa_dung ? 'Xong' : '', 'kt_misa', 's1');
    dong(r.thu.n, 'Thu tiền cửa hàng chờ xác nhận', r.thu.n ? soVN(r.thu.tien) + ' đ' : 'Không có khoản nào chờ', r.thu.n || 'Xong', 'b|thu_tien_ch_one', r.thu.n ? 's2' : 's1');
    dong(r.chi.n, 'Đề xuất chi chờ duyệt', r.chi.n ? soVN(r.chi.tien) + ' đ' : 'Không có đề xuất nào chờ', r.chi.n || 'Xong', 'b|de_xuat_chi_one', r.chi.n ? 's2' : 's1');
    if (r.tra.n) dong(1, 'Đã duyệt, chưa chi tiền', soVN(r.tra.tien) + ' đ', r.tra.n, 'b|de_xuat_chi_one');
    if (r.anh !== null) dong(r.anh, 'Hóa đơn cần bổ sung ảnh', r.anh ? 'Bấm để xem từng phiếu' : 'Đủ ảnh', r.anh || 'Xong', 'giai_trinh', r.anh ? 's2' : 's1');
    const tre = r.cn ? Math.round((new Date(r.nay) - new Date(r.cn.den)) / 864e5) : 0;
    dong(!r.cn || tre > 7, 'Công nợ cửa hàng', !r.cn ? 'Chưa có số. Nạp file công nợ xuất từ MISA' : `${soVN(r.cn.du)} đ, chốt đến ${ddmmJ(r.cn.den)}`, !r.cn ? '' : tre > 7 ? `cũ ${tre} ngày` : '', 'kt_cn');
    body.innerHTML = `<h2 class="t ktm">Việc kế toán · ${ddmmJ(r.nay)}</h2>${cu ? '<p class="mut">Đang cập nhật…</p>' : ''}
      <div class="panel">${co.join('')}</div>${xong.length ? `<h3 class="t">Không còn việc</h3><div class="panel ktx">${xong.join('')}</div>` : ''}`;
    body.querySelectorAll('[data-di]').forEach((b) => (b.onclick = () => { const [m, x] = b.dataset.di.split('|'); if (m === 'kt_misa') { KT_S.ngay = x || ''; KT_S.misa = null; } if (m !== 'b') return diMan(m); const i = S.menuDang.menu.findIndex((q) => q[1] === 'nhap' && q[2] === x); if (i >= 0) chonMan(S.menuDang.menu, i); }));
  });
}

/* ---------- XUẤT HÓA ĐƠN ---------- */
function ktHdNhom(r) { // gom dòng theo hóa đơn
  const o = {}, ds = []; r.dong.forEach((d) => { const k = d.stt + '|' + d.ch; let g = o[k]; if (!g) { g = o[k] = { k, stt: d.stt, ch: d.ch, donVi: d.donVi, mst: d.mst, diaChi: d.diaChi, email: d.email, nguoiMua: d.nguoiMua, dong: [] }; ds.push(g); } ['donVi', 'mst', 'diaChi', 'email', 'nguoiMua'].forEach((c) => { if (!g[c]) g[c] = d[c]; }); g.dong.push(d); });
  ds.forEach((g) => { g.tien = ktTong(g.dong, (d) => Math.round(d.sl * d.dg)); g.thieu = [['donVi', 'tên đơn vị'], ['mst', 'mã số thuế'], ['diaChi', 'địa chỉ']].filter((c) => !g[c[0]]).map((c) => c[1]); g.giay = r.giay.includes(g.ch); });
  return ds;
}
async function manKtHd(body, ep) {
  if (!KT_S.hd || ep) { body.innerHTML = ktCho('Xuất hóa đơn', 'Đang đọc danh sách…'); const r = await api('kt_hd_xem'); if ($('#body') !== body) return; if (!r.ok) return ktHong(body, 'Xuất hóa đơn', r, () => manKtHd(body, 1)); KT_S.hd = r; }
  veKtHd(body);
}
function veKtHd(body) {
  const r = KT_S.hd, tab = `<h2 class="t ktm">Xuất hóa đơn</h2><div class="qttab"><button class="btn nho" data-x="ds" aria-pressed="${KT_S.xem === 'ds'}">Danh sách</button><button class="btn nho" data-x="db" aria-pressed="${KT_S.xem === 'db'}">Danh bạ thuế</button></div>`;
  if (KT_S.xem === 'db') veKtDb(body, r, tab); else veKtDs(body, r, tab);
  body.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => { KT_S.xem = b.dataset.x; KT_S.tim = KT_S.loc = ''; veKtHd(body); }));
}
function ktOTim(body, chu, ve) { const o = $('#kttim'); o.placeholder = chu; o.oninput = () => { KT_S.tim = o.value; ve(); }; }
function veKtDs(body, r, tab) {
  const ds = ktHdNhom(r), thieu = ds.filter((g) => g.thieu.length), cu = r.ngay !== r.nay, tien = ktTong(ds, (g) => g.tien);
  body.innerHTML = `${tab}<div class="panel">${ds.length ? `<div class="mut">Danh sách ngày ${ddmmJ(r.ngay)}</div><div class="sllto">${ds.length} hóa đơn</div><div class="mut">${soVN(tien)} đ chưa thuế${thieu.length ? ` · <span class="bad">${thieu.length} thiếu thông tin</span>` : ' · đủ thông tin'}</div>` : '<b>Chưa có danh sách</b><p class="mut">Bấm Kéo danh sách để lấy các cửa hàng đã giao cần xuất hóa đơn.</p>'}
      <div class="ntnut">${cu || !ds.length ? `<button class="btn p" id="ktkeo">Kéo danh sách hôm nay</button>` : '<button class="btn p" id="ktfile">Tải file meInvoice</button>'}${ds.length ? `${cu ? `<button class="btn" id="ktfile">Tải file ngày ${ddmmJ(r.ngay)}</button>` : ''}<button class="btn" id="ktkhac">Thêm ▾</button>` : ''}</div>
      <div class="ktkhac" id="ktk" ${ds.length ? 'hidden' : ''}>${ds.length ? '<button class="btn nho" id="ktlaids">Tải lại</button><button class="btn nho" id="ktxls">Tải bảng để xem</button>' : ''}<label>Kéo ngày khác <input class="o" type="date" id="ktngay" max="${r.nay}" value="${r.nay}"></label><button class="btn nho" id="ktkeo2">${ds.length ? 'Kéo lại' : 'Kéo'}</button></div></div>
    ${ds.length > 8 ? `<input class="o" type="search" id="kttim" value="${esc(KT_S.tim)}" aria-label="Tìm">` : ''}<div id="ktds"></div>`;
  const ve = () => {
    const loc = ds.filter((g) => ktKhop(KT_S.tim, g.ch, g.donVi, g.mst)), o = (g) => `<button class="ntn" data-g="${ds.indexOf(g)}"><span><b>${esc(g.ch)}</b>${g.thieu.length ? `<span class="bad ktn">Thiếu ${g.thieu.join(', ')}</span>` : `<span class="mut">${esc(g.donVi)}${g.email ? '' : ' · chưa có email'}</span>`}</span><span class="ntp"><b>${soVN(g.tien)}</b><span class="mut">${g.dong.length} mặt hàng${g.giay ? ' · phiếu giấy' : ''}</span></span></button>`;
    const a = loc.filter((g) => g.thieu.length), b = loc.filter((g) => !g.thieu.length);
    $('#ktds').innerHTML = `${a.length ? `<h3 class="t">Cần điền (${a.length})</h3><div class="panel">${a.map(o).join('')}</div>` : ''}${b.length ? `<h3 class="t">Sẵn sàng (${b.length})</h3><div class="panel">${b.map(o).join('')}</div>` : ''}${ds.length && !loc.length ? '<div class="trong">Không thấy hóa đơn nào.</div>' : ''}`;
    $('#ktds').querySelectorAll('[data-g]').forEach((x) => (x.onclick = () => ktHopHd(body, ds[x.dataset.g])));
  };
  if ($('#kttim')) ktOTim(body, 'Tìm cửa hàng, đơn vị, mã số thuế', ve); ve();
  const keo = async (nut, ngay) => {
    if (ds.length && r.ngay === ngay && !confirm('Kéo lại sẽ thay toàn bộ danh sách ngày này. Các chỗ đã sửa hoặc bỏ sẽ mất, chỉ giữ thông tin đã lưu vào danh bạ. Kéo lại?')) return;
    body.querySelectorAll('button').forEach((x) => (x.disabled = true)); const k = await ktGui(nut, 'Đang kéo, khoảng 30 giây…', null, 'kt_hd_keo', { ngay }); if ($('#body') !== body) return;
    if (!k) return veKtHd(body); KT_S.hd = k; KT_S.tim = ''; veKtHd(body); bao(k.vua_keo.hd ? `Đã kéo ${k.vua_keo.hd} hóa đơn${k.vua_keo.thang ? `, bỏ qua ${k.vua_keo.thang} cửa hàng xuất theo tháng` : ''}` : 'Ngày này chưa có cửa hàng nào cần xuất.');
  };
  if ($('#ktkeo')) $('#ktkeo').onclick = (e) => keo(e.target, r.nay);
  $('#ktkeo2').onclick = (e) => { const n = $('#ktngay').value; if (n) keo(e.target, n); };
  if ($('#ktkhac')) $('#ktkhac').onclick = () => { const k = $('#ktk'); k.hidden = !k.hidden; };
  if ($('#ktlaids')) $('#ktlaids').onclick = () => manKtHd(body, 1);
  if ($('#ktfile')) $('#ktfile').onclick = () => (thieu.length ? ktHopThieu(body, r, ds, thieu) : ktFileMe(r, ds));
  if ($('#ktxls')) $('#ktxls').onclick = async () => { if (!(await ktXlsx())) return bao(KT_MANG); ktTai([['STT', 'Cửa hàng', 'Sản phẩm', 'ĐVT', 'SL', 'Đơn giá', 'Thành tiền', 'Tên đơn vị', 'MST', 'Địa chỉ', 'Email', 'Người mua']].concat(ds.flatMap((g) => g.dong.map((d) => [Number(g.stt) || g.stt, g.ch, d.sp, d.dvt, d.sl, d.dg, Math.round(d.sl * d.dg), g.donVi, g.mst, g.diaChi, g.email, g.nguoiMua]))), 'Danh sach', `Danh_sach_hoa_don_${ktVN(r.ngay).replace(/\//g, '')}.xlsx`); };
}
function ktHopThieu(body, r, ds, thieu) {
  const du = ds.filter((g) => !g.thieu.length);
  hop(`<h3>${thieu.length} hóa đơn còn thiếu thông tin</h3><div class="sgdan">${thieu.map((g) => `<div class="nti"><span><b>${esc(g.ch)}</b><span class="mut">Thiếu ${g.thieu.join(', ')}</span></span></div>`).join('')}</div>
    <div class="ntnut"><button class="btn p" id="kt1">Điền tiếp</button>${du.length ? `<button class="btn" id="kt2">Tải ${du.length} hóa đơn đủ</button>` : ''}<button class="btn" id="kt3">Tải cả ${ds.length}</button></div>`);
  $('#kt1').onclick = () => ktHopHd(body, thieu[0]); if ($('#kt2')) $('#kt2').onclick = () => { dongHop(); ktFileMe(r, du); }; $('#kt3').onclick = () => { dongHop(); ktFileMe(r, ds); };
}
/* Mẫu 18 cột meInvoice đang nhận từ app cũ (watch-chieu.js): thuế 8%, tiền thuế ghi ở dòng đầu mỗi hóa đơn */
function ktMauMe(ngay, ds) {
  const ra = [['Số thứ tự hóa đơn (*)', 'Ngày hóa đơn', 'Tên khách hàng', 'Địa chỉ', 'Mã số thuế', 'Người mua hàng', 'Email', 'Hình thức thanh toán', 'Thuế suất GTGT (%)', 'Tiền thuế GTGT', 'Tên hàng hóa/dịch vụ (*)', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Tỷ lệ chiết khấu (%)', 'Tiền chiết khấu', 'Email người nhận hóa đơn']];
  ds.forEach((g) => { const mail = g.email.split(/[;,\s]+/).filter(Boolean); g.dong.forEach((d, i) => ra.push([Number(g.stt) || g.stt, ktVN(ngay), g.donVi, g.diaChi, g.mst, g.nguoiMua, mail[0] || '', 'TM/CK', 8, i ? '' : Math.round(g.tien * 0.08), d.sp, d.dvt, d.sl, d.dg, Math.round(d.sl * d.dg), '', '', mail.length > 1 ? mail.join(';') : ''])); });
  return ra;
}
async function ktFileMe(r, ds) {
  if (!(await ktXlsx())) return bao(KT_MANG);
  ktTai(ktMauMe(r.ngay, ds), 'Hoa don', `meInvoice_${ktVN(r.ngay).replace(/\//g, '')}.xlsx`);
  hop(`<h3>Đã tải file ${ds.length} hóa đơn</h3><p>${soVN(ktTong(ds, (g) => g.tien))} đ chưa thuế.</p><p class="mut">Vào meInvoice, chọn nhập hóa đơn từ Excel, chọn file vừa tải. Kiểm tra số hóa đơn và tổng tiền trước khi phát hành.</p><div class="hang"><button class="btn p" onclick="dongHop()">Đã hiểu</button></div>`);
}
function ktHopHd(body, g) {
  const r = KT_S.hd, gop = g.ch.startsWith('(GỘP)'), dv = {}; r.danh_ba.concat(r.dong.map((d) => ({ donVi: d.donVi, mst: d.mst, diaChiPhapNhan: d.diaChi, email: d.email }))).forEach((m) => { if (m.donVi && m.mst && !dv[m.donVi]) dv[m.donVi] = m; });
  const o = (id, nhan, v, them) => `<label for="${id}">${nhan}</label><input class="o" id="${id}" value="${esc(v)}" ${them || ''}>`;
  hop(`<div class="ktdau"><h3>${esc(g.ch)}</h3><button class="btn" id="ktx" aria-label="Đóng">✕</button></div>${g.thieu.length ? `<p class="bad">Thiếu ${g.thieu.join(', ')}</p>` : ''}
    ${o('kdv', 'Tên đơn vị trên hóa đơn', g.donVi, 'list="ktdv" autocomplete="off"')}<datalist id="ktdv">${Object.keys(dv).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    ${o('kms', 'Mã số thuế', g.mst, 'inputmode="numeric" autocomplete="off"')}${o('kdc', 'Địa chỉ', g.diaChi)}${o('kem', 'Email nhận hóa đơn', g.email, 'inputmode="email" autocapitalize="off"')}${o('knm', 'Người mua hàng', g.nguoiMua)}
    <div class="ktl"><div class="ktd ktdh"><span>Hàng hóa</span><span>Số lượng</span><span>Đơn giá</span><span>Thành tiền</span></div>${g.dong.map((d, i) => `<div class="ktd"><input class="o" data-l="${i}" data-c="sp" value="${esc(d.sp)}" aria-label="Tên hàng"><input class="o" data-l="${i}" data-c="sl" inputmode="decimal" value="${ktSoO(d.sl)}" aria-label="Số lượng ${esc(d.dvt)}"><input class="o" data-l="${i}" data-c="dg" inputmode="decimal" value="${ktSoO(d.dg)}" placeholder="0" aria-label="Đơn giá"><b data-t="${i}"></b></div>`).join('')}</div><div class="nti"><span>Cộng chưa thuế</span><b id="kttg"></b></div>
    <label class="ktck"><input type="checkbox" id="kgi" ${g.giay ? 'checked' : ''}> Có phiếu giấy</label>${gop ? '' : '<label class="ktck"><input type="checkbox" id="kdb" checked> Nhớ thông tin thuế vào danh bạ cho lần sau</label>'}
    <div class="loi" id="ktl"></div><div class="hang"><button class="btn ktbo" id="ktbo">Bỏ hóa đơn này</button><span class="sp"></span><button class="btn p" id="ktok">Lưu</button></div>`);
  const L = g.dong.map((d) => ({ h: d.h, stt: d.stt, ch: d.ch, sp0: d.sp, sp: d.sp, dvt: d.dvt, sl: d.sl, dg: d.dg })), tinh = () => { L.forEach((d, i) => ($('#hop').querySelector(`[data-t="${i}"]`).textContent = soVN(Math.round(d.sl * d.dg)))); $('#kttg').textContent = soVN(ktTong(L, (d) => Math.round(d.sl * d.dg))) + ' đ'; }; tinh();
  $('#hop').querySelectorAll('[data-l]').forEach((x) => (x.oninput = () => { L[x.dataset.l][x.dataset.c] = x.dataset.c === 'sp' ? x.value : ktSo(x.value); tinh(); }));
  $('#kdv').onchange = () => { const m = dv[$('#kdv').value]; if (!m) return; $('#kms').value = m.mst; if (m.diaChiPhapNhan) $('#kdc').value = m.diaChiPhapNhan; if (!$('#kem').value) $('#kem').value = m.email || ''; };
  $('#ktx').onclick = dongHop;
  $('#kgi').onchange = async (e) => { const co = e.target.checked, k = await api('kt_hd_giay', { ngay: r.ngay, ch: g.ch, co }); if (!k.ok) return bao(k.loi); r.giay = r.giay.filter((c) => c !== g.ch).concat(co ? [g.ch] : []); if ($('#body') === body && $('#ktds')) veKtHd(body); };
  $('#ktbo').onclick = async (e) => { if (!confirm(`Bỏ hóa đơn ${g.ch} khỏi danh sách ngày ${ddmmJ(r.ngay)}?`)) return; if (!(await ktGui(e.target, 'Đang bỏ…', $('#ktl'), 'kt_hd_bo', { ngay: r.ngay, dong: L.map((d) => ({ h: d.h, stt: d.stt, ch: d.ch, sp: d.sp0 })) }))) return; const h = new Set(L.map((d) => d.h)); r.dong = r.dong.filter((d) => !h.has(d.h)); dongHop(); bao('Đã bỏ hóa đơn'); if ($('#body') === body) veKtHd(body); };
  $('#ktok').onclick = async (e) => {
    const c = { donVi: $('#kdv').value.trim(), mst: $('#kms').value.replace(/\s/g, ''), diaChi: $('#kdc').value.trim(), email: $('#kem').value.trim(), nguoiMua: $('#knm').value.trim() }, nho = !!($('#kdb') && $('#kdb').checked && c.mst);
    if (c.mst && !/^\d{10}(-?\d{3})?$|^\d{12}$/.test(c.mst)) return ($('#ktl').textContent = 'Mã số thuế phải có 10, 12 hoặc 13 số.');
    if (L.some((d) => !d.sp.trim() || !(d.sl > 0))) return ($('#ktl').textContent = 'Có dòng thiếu tên hàng hoặc số lượng.');
    const k = await ktGui(e.target, 'Đang lưu…', $('#ktl'), 'kt_hd_luu', { ngay: r.ngay, dong: L, chung: c, danh_ba: nho }); if (!k) return;
    L.forEach((d) => { const x = r.dong.find((y) => y.h === d.h); if (x) Object.assign(x, c, { sp: d.sp.replace(/\s+/g, ' ').trim(), sl: d.sl, dg: d.dg }); });
    if (k.danh_ba === true) { const m = r.danh_ba.find((x) => ktK(x.sieuThi) === ktK(g.ch)), v = { donVi: c.donVi, mst: c.mst, diaChiPhapNhan: c.diaChi, email: c.email, nguoiMua: c.nguoiMua }; if (m) Object.assign(m, v); else r.danh_ba.push(Object.assign({ sieuThi: g.ch }, v)); }
    bao(typeof k.danh_ba === 'string' ? 'Hóa đơn đã lưu. ' + k.danh_ba : 'Đã lưu'); if ($('#body') === body) veKtHd(body);
    const tiep = ktHdNhom(r).find((x) => x.thieu.length && x.k !== g.k); if (g.thieu.length && tiep) ktHopHd(body, tiep); else dongHop(); // đang điền thì mở luôn cửa hàng thiếu kế tiếp
  };
}

/* Danh bạ thuế: MasterCuaHang, dùng chung với app cũ */
function veKtDb(body, r, tab) {
  const ds = r.danh_ba, thieu = ds.filter((m) => !m.mst).length;
  body.innerHTML = `${tab}<div class="ktloc"><input class="o" type="search" id="kttim" value="${esc(KT_S.tim)}" aria-label="Tìm"><button class="btn p" id="ktthem">+ Thêm</button></div><div class="qttab"><button class="btn nho" data-l="" aria-pressed="${!KT_S.loc}">Tất cả ${ds.length}</button><button class="btn nho" data-l="t" aria-pressed="${KT_S.loc === 't'}">Thiếu mã số thuế ${thieu}</button></div><div id="ktds"></div>`;
  const ve = () => { const l = ds.map((m, i) => [m, i]).filter(([m]) => (!KT_S.loc || !m.mst) && ktKhop(KT_S.tim, m.sieuThi, m.donVi, m.mst, m.tenKH)), cat = l.slice(0, 60);
    $('#ktds').innerHTML = l.length ? `<div class="panel">${cat.map(([m, i]) => `<button class="ntn" data-m="${i}"><span><b>${esc(m.sieuThi)}</b><span class="mut">${esc(m.donVi || 'Chưa có tên đơn vị')}</span></span><span class="ntp">${m.mst ? `<span class="mut">${esc(m.mst)}</span>` : '<span class="st s2">thiếu</span>'}</span></button>`).join('')}</div>${l.length > 60 ? `<p class="mut">Đang hiện 60 trên ${l.length}. Gõ tên để tìm.</p>` : ''}` : '<div class="trong">Không thấy cửa hàng nào.</div>';
    $('#ktds').querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => ktHopDb(body, ds[b.dataset.m]))); };
  ktOTim(body, 'Tìm cửa hàng, đơn vị, mã số thuế', ve); ve();
  body.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { KT_S.loc = b.dataset.l; veKtHd(body); })); $('#ktthem').onclick = () => ktHopDb(body, null);
}
function ktHopDb(body, m) {
  const v = m || {}, o = (c, nhan, them) => `<label for="kb${c}">${nhan}</label><input class="o" id="kb${c}" data-b="${c}" value="${esc(v[c] || '')}" ${them || ''}>`, ck = (c, nhan) => `<label class="ktck"><input type="checkbox" data-b="${c}" ${v[c] ? 'checked' : ''}> ${nhan}</label>`;
  hop(`<div class="ktdau"><h3>${m ? esc(m.sieuThi) : 'Thêm vào danh bạ'}</h3><button class="btn" id="ktx" aria-label="Đóng">✕</button></div>
    ${o('sieuThi', 'Tên cửa hàng (giống tên trên hóa đơn giao) *', m ? '' : 'list="ktch"')}${o('donVi', 'Tên đơn vị trên hóa đơn')}${o('mst', 'Mã số thuế', 'inputmode="numeric"')}${o('diaChiPhapNhan', 'Địa chỉ')}${o('email', 'Email nhận hóa đơn', 'inputmode="email" autocapitalize="off"')}${o('nguoiMua', 'Người mua hàng')}
    <details><summary>Cách xuất và chiết khấu</summary>${o('ck', 'Chiết khấu (%)', 'inputmode="decimal"')}${o('grossUp', 'Giá đã trừ chiết khấu, quy ngược về giá gốc (%)', 'inputmode="decimal"')}
      <label for="kbcachXuat">Xuất hóa đơn</label><select class="o" id="kbcachXuat" data-b="cachXuat"><option value="tach_tung_diem">Mỗi cửa hàng một hóa đơn</option><option value="gop_1_phieu" ${v.cachXuat === 'gop_1_phieu' ? 'selected' : ''}>Gộp các cửa hàng cùng công ty</option></select>${ck('khongXuatNgay', 'Không xuất trong ngày')}${ck('khongGopMa', 'Giữ riêng từng mã hàng')}</details>
    ${v.sua ? `<p class="mut">Sửa gần nhất: ${esc(v.sua)}</p>` : ''}<div class="loi" id="ktl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button><button class="btn p" id="ktok">Lưu</button></div>`);
  $('#ktx').onclick = dongHop;
  $('#ktok').onclick = async (e) => {
    const rec = {}; $('#hop').querySelectorAll('[data-b]').forEach((x) => { const n = x.type === 'checkbox' ? x.checked : x.value.trim(), c = x.dataset.b; if (!m ? n !== '' && n !== false : n !== (v[c] || (typeof n === 'boolean' ? false : c === 'cachXuat' ? 'tach_tung_diem' : ''))) rec[c] = n; });
    if (!Object.keys(rec).length) return dongHop(); rec.sieuThi = rec.sieuThi === undefined && m ? m.sieuThi : rec.sieuThi;
    if (!(await ktGui(e.target, 'Đang lưu…', $('#ktl'), 'kt_db_luu', { cu: m ? m.sieuThi : '', rec }))) return;
    if (m) Object.assign(m, rec); else KT_S.hd.danh_ba.push(rec); dongHop(); bao('Đã lưu danh bạ'); if ($('#body') === body) veKtHd(body);
  };
}

/* ---------- BÁN HÀNG → MISA ---------- */
const ktDaTT = (x) => ktK(x.tt).includes('da thanh toan');
/** Phiếu còn vướng gì: loi = chưa vào file được, nhac = vẫn vào được nhưng nên xem. */
function ktXet(x) {
  x.loi = x.kh ? [] : ['chưa có mã khách hàng']; x.nhac = x.ma_nv ? [] : [`chưa có mã nhân viên ${x.nv || '(trống)'}`]; if (x.thu) x.nhac.push('phiếu có hàng thu hồi, file chỉ tính hàng giao');
  x.dong.forEach((d) => { if (d.thieu.length) x.loi.push(`${d.sp}: thiếu ${d.thieu.join(', ')}`); if (!(d.sl > 0)) x.loi.push(`${d.sp}: chưa có số lượng`); if (!(d.tien > 0)) x.loi.push(`${d.sp}: chưa có tiền`); else if (d.sl > 0 && d.gb > 0 && Math.abs(d.tien / d.sl - d.gb) > Math.max(1, d.gb * 0.01)) x.nhac.push(`${d.sp}: giá ${soVN(Math.round(d.tien / d.sl))}, bảng giá ${soVN(d.gb)}`); });
  x.tien = ktTong(x.dong, (d) => d.tien); ['loi', 'nhac'].forEach((k) => (x[k] = x[k].map((t) => t[0].toUpperCase() + t.slice(1)))); return x;
}
async function manKtMisa(body, ep) {
  const ngay = KT_S.ngay || homNay();
  if (!KT_S.misa || KT_S.misa.ngay !== ngay || ep) { body.innerHTML = ktCho('Bán hàng sang MISA', `Đang đọc hóa đơn ngày ${ddmmJ(ngay)}…`); const r = await api('kt_soat', { ngay }); if ($('#body') !== body || (KT_S.ngay || homNay()) !== ngay) return; if (!r.ok) return ktHong(body, 'Bán hàng sang MISA', r, () => manKtMisa(body, 1)); if (ep !== 'giu') KT_S.bo.clear(); KT_S.misa = r; }
  veKtMisa(body);
}
function veKtMisa(body) {
  const r = KT_S.misa, ds = r.ds.map(ktXet), da = ds.filter((x) => x.da), vuong = ds.filter((x) => !x.da && x.loi.length), sach = ds.filter((x) => !x.da && !x.loi.length), nhac = sach.filter((x) => x.nhac.length), on = sach.filter((x) => !x.nhac.length), lan = {}; da.forEach((x) => (lan[x.da.lan] = lan[x.da.lan] || { ...x.da, ds: [] }).ds.push(x));
  const chon = () => sach.filter((x) => !KT_S.bo.has(x.inv));
  const o = (x) => `<div class="ktp">${x.da || x.loi.length ? '' : `<input type="checkbox" data-c="${esc(x.inv)}" ${KT_S.bo.has(x.inv) ? '' : 'checked'} aria-label="Đưa ${esc(x.ch)} vào file">`}<button class="ntn" data-p="${esc(x.inv)}"><span><b>${esc(x.ch)}</b>${x.da ? `<span class="mut">${esc(x.da.ct)}</span>` : x.loi.length ? `<span class="bad ktn">${esc(x.loi.join(' · '))}</span>` : ''}${!x.da && x.nhac.length ? `<span class="warn ktn">${esc(x.nhac.join(' · '))}</span>` : ''}<span class="mut">${esc(x.nv)} · ${ktDaTT(x) ? 'đã trả tiền' : 'công nợ'}</span></span><span class="ntp"><b>${soVN(x.tien)}</b></span></button></div>`;
  const nhom = (ten, l, mo) => (l.length ? `<details class="panel" ${mo ? 'open' : ''}><summary><b>${ten} (${l.length})</b></summary>${l.map(o).join('')}</details>` : '');
  body.innerHTML = `<h2 class="t ktm">Bán hàng sang MISA</h2><div class="ktloc"><input class="o" type="date" id="ktd" aria-label="Ngày giao" value="${r.ngay}" max="${r.nay}"><button class="btn" id="ktre">Tải lại</button></div>
    <div class="panel">${ds.length ? `<div class="mut">Ngày giao ${ddmmJ(r.ngay)}</div><div class="sllto">${ds.length} phiếu · ${soVN(ktTong(ds, (x) => x.tien))} đ</div><div class="mut">${[da.length ? `${da.length} đã vào file` : '', vuong.length ? `<span class="bad">${vuong.length} cần sửa</span>` : '', sach.length ? `${sach.length} sẵn sàng` : ''].filter(Boolean).join(' · ')}</div>
      ${sach.length ? `<div class="ktso"><label for="ktso">Số chứng từ bắt đầu</label><span>BH${r.ngay.slice(8)}${r.ngay.slice(5, 7)}${r.ngay.slice(2, 4)}-</span><input class="o" id="ktso" inputmode="numeric" value="${r.so_tiep}"></div><p class="mut">Nếu MISA đã có chứng từ của ngày này, nhập số tiếp theo.</p><button class="btn p" id="ktt"></button>` : ''}` : '<div class="trong">Ngày này chưa có hóa đơn giao.</div>'}</div>
    ${nhom('Cần sửa trước', vuong, 1)}${nhom('Nên xem lại', nhac, 1)}${nhom('Sẵn sàng', on, !vuong.length && !nhac.length)}
    ${Object.values(lan).map((l) => `<details class="panel"><summary><b>File ${esc(l.luc.slice(11))} ngày ${ddmmJ(l.luc.slice(0, 10))} (${l.ds.length} phiếu)</b></summary><p class="mut">${esc(l.ai)} tải</p><div class="ntnut"><button class="btn nho" data-tl="${esc(l.lan)}">Tải lại file</button><button class="btn nho" data-hb="${esc(l.lan)}">Chưa nhập MISA, bỏ file này</button></div>${l.ds.map(o).join('')}</details>`).join('')}
    <p class="mut">One chỉ tạo file. Tự đẩy vào MISA đang tắt, kế toán nhập file ở MISA mục Bán hàng, Thêm, Nhập từ excel.</p>`;
  const nut = () => { const c = chon(), n = $('#ktt'); if (!n) return; n.disabled = !c.length; n.textContent = c.length ? `Tải file MISA ${c.length} phiếu · ${soVN(ktTong(c, (x) => x.tien))} đ` : 'Chưa chọn phiếu nào'; }; nut();
  $('#ktd').onchange = (e) => { if (!e.target.value) return; KT_S.ngay = e.target.value; manKtMisa(body); }; $('#ktre').onclick = () => manKtMisa(body, 1);
  body.querySelectorAll('[data-c]').forEach((c) => (c.onchange = () => { KT_S.bo[c.checked ? 'delete' : 'add'](c.dataset.c); nut(); }));
  body.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => ktHopPhieu(body, ds.find((x) => x.inv === b.dataset.p))));
  body.querySelectorAll('[data-tl]').forEach((b) => (b.onclick = async () => { if (!(await ktXlsx())) return bao(KT_MANG); const l = lan[b.dataset.tl].ds; if (l.some((x) => x.loi.length)) return bao('Có phiếu trong file vừa bị sửa thiếu mã hoặc tiền. Sửa xong rồi tải lại.'); ktTai(ktMauMisa(r.ngay, l, Object.fromEntries(l.map((x) => [x.inv, x.da.ct]))), 'Ban hang', ktTenMisa(r.ngay)); }));
  body.querySelectorAll('[data-hb]').forEach((b) => (b.onclick = async () => { if (!confirm('Chỉ bỏ khi file này CHƯA nhập vào MISA, nếu không sẽ ghi trùng doanh thu. File chưa nhập, bỏ?')) return; if (await ktGui(b, 'Đang bỏ…', null, 'kt_misa_bo', { ngay: r.ngay, lan: b.dataset.hb })) manKtMisa(body, 1); }));
  if ($('#ktt')) $('#ktt').onclick = async (e) => {
    const c = chon(), so = Number($('#ktso').value); if (!(so >= 1)) return bao('Nhập số chứng từ bắt đầu.'); if (vuong.length && !confirm(`Còn ${vuong.length} phiếu cần sửa, chưa vào file này. Vẫn tải ${c.length} phiếu?`)) return;
    e.target.disabled = true; if (!(await ktXlsx())) { nut(); return bao(KT_MANG); } // nạp bộ Excel xong mới giữ số chứng từ
    const k = await ktGui(e.target, 'Đang tạo file…', null, 'kt_misa_ghi', { ngay: r.ngay, so, ds: c.map((x) => ({ inv: x.inv, ch: x.ch, tien: x.tien })) }); if (!k) return nut();
    ktTai(ktMauMisa(r.ngay, c, k.so), 'Ban hang', ktTenMisa(r.ngay)); c.forEach((x) => (x.da = { ct: k.so[x.inv], luc: k.luc.slice(0, 16), ai: S.toi.ten_goi, lan: k.lan })); r.so_tiep = so + c.length;
    hop(`<h3>Đã tải file ${c.length} phiếu</h3><p>${soVN(ktTong(c, (x) => x.tien))} đ · chứng từ ${esc(k.so[c[0].inv])} đến ${esc(k.so[c[c.length - 1].inv])}</p><p class="mut">Vào MISA, mục Bán hàng, Thêm, Nhập từ excel, chọn file vừa tải. Các phiếu này đã được đánh dấu để không nhập hai lần.</p><div class="hang"><button class="btn p" onclick="dongHop()">Đã hiểu</button></div>`); if ($('#body') === body) veKtMisa(body);
  };
}
const ktTenMisa = (ngay) => `MISA_banhang_GiaoHang_${ktVN(ngay).replace(/\//g, '')}.xlsx`;
function ktHopPhieu(body, x) {
  const r = KT_S.misa, khoa = !!x.da || chiXem();
  hop(`<div class="ktdau"><h3>${esc(x.ch)}</h3><button class="btn" id="ktx" aria-label="Đóng">✕</button></div><p class="mut">${esc(x.nv)} giao ${ddmmJ(r.ngay)} · ${ktDaTT(x) ? 'đã trả tiền' : 'công nợ'}${x.da ? ` · đã vào file, số ${esc(x.da.ct)}` : ''}</p>${x.loi.map((l) => `<p class="bad">${esc(l)}</p>`).join('')}${x.nhac.map((l) => `<p class="warn">${esc(l)}</p>`).join('')}
    <label for="ktkh">Mã khách hàng trên MISA</label><input class="o" id="ktkh" value="${esc(x.kh)}" placeholder="KH00001" autocapitalize="characters" ${khoa ? 'disabled' : ''}>
    <div class="ktl"><div class="ktd ktdh"><span>Hàng giao</span><span>Số lượng</span><span>Đơn giá</span><span>Thành tiền</span></div>${x.dong.map((d, i) => { const dg = d.sl > 0 && d.tien > 0 ? d.tien / d.sl : d.dg || d.gb; return `<div class="ktd"><span>${esc(d.sp)}${d.gb ? `<span class="mut">bảng giá ${soVN(d.gb)}</span>` : ''}</span><input class="o" data-l="${i}" data-c="sl" inputmode="decimal" value="${ktSoO(d.sl)}" aria-label="Số lượng" ${khoa ? 'disabled' : ''}><input class="o" data-l="${i}" data-c="dg" inputmode="decimal" value="${ktSoO(Math.round(dg * 100) / 100)}" aria-label="Đơn giá" ${khoa ? 'disabled' : ''}><b data-t="${i}"></b></div>`; }).join('')}</div><div class="nti"><span>Cộng</span><b id="kttg"></b></div>
    ${x.dong.some((d) => d.thieu.length) ? '<p class="mut">Mã hàng MISA thêm ở app kế toán cũ, mục Mã sản phẩm.</p>' : ''}${khoa ? '' : '<p class="mut">Số lượng, giá sửa thẳng vào hóa đơn giao và có nhật ký. Mã khách sửa vào danh mục cửa hàng.</p>'}<div class="loi" id="ktl"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button>${khoa ? '' : '<button class="btn p" id="ktok">Lưu</button>'}</div>`);
  $('#ktx').onclick = dongHop; const L = x.dong.map((d) => { const dg = d.sl > 0 && d.tien > 0 ? Math.round((d.tien / d.sl) * 100) / 100 : d.dg || d.gb; return { id: d.id, sl: d.sl, dg, sl0: d.sl, dg0: dg, moi: !(d.tien > 0) }; });
  const tinh = () => { L.forEach((d, i) => ($('#hop').querySelector(`[data-t="${i}"]`).textContent = soVN(Math.round(d.sl * d.dg)))); $('#kttg').textContent = soVN(ktTong(L, (d) => Math.round(d.sl * d.dg))) + ' đ'; }; tinh();
  $('#hop').querySelectorAll('[data-l]').forEach((o) => (o.oninput = () => { L[o.dataset.l][o.dataset.c] = ktSo(o.value); tinh(); })); if (khoa) return;
  $('#ktok').onclick = async (e) => {
    const dong = L.filter((d) => d.sl !== d.sl0 || d.dg !== d.dg0 || (d.moi && d.sl > 0 && d.dg > 0)).map((d) => ({ id: d.id, sl: d.sl, dg: d.dg })), ma = $('#ktkh').value.trim().toUpperCase(), kh = ma && ma !== x.kh ? [{ ch: x.ch, ma }] : [];
    if (!dong.length && !kh.length) return dongHop(); if (!(await ktGui(e.target, 'Đang lưu…', $('#ktl'), 'kt_soat_luu', { dong, kh }))) return;
    dongHop(); bao('Đã lưu, đang đọc lại…'); if ($('#body') === body) manKtMisa(body, 'giu');
  };
}
const KT_COT = ['Hình thức bán hàng', 'Phương thức thanh toán', 'Kiêm phiếu xuất kho', 'Lập kèm hóa đơn', 'Đã lập hóa đơn', 'Ngày hạch toán (*)', 'Ngày chứng từ (*)', 'Số chứng từ (*)', 'Số phiếu xuất', 'Mẫu số HĐ', 'Ký hiệu HĐ', 'Số hóa đơn', 'Ngày hóa đơn', 'Mã khách hàng', 'Tên khách hàng', 'Địa chỉ', 'Mã số thuế', 'Đơn vị giao đại lý', 'Người nộp', 'Nộp vào TK', 'Tên ngân hàng', 'Diễn giải/Lý do nộp', 'Lý do xuất', 'Mã nhân viên bán hàng', 'Số chứng từ kèm theo (Phiếu thu)', 'Số chứng từ kèm theo (Phiếu xuất)', 'Hạn thanh toán', 'Mã hàng (*)', 'Thuộc combo', 'Tên hàng', 'Là dòng ghi chú', 'Hàng khuyến mại', 'Chiết khấu thương mại', 'TK Tiền/Chi phí/Nợ (*)', 'TK Doanh thu/Có (*)', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Tỷ lệ CK (%)', 'Tiền chiết khấu', 'TK chiết khấu', 'Giá tính thuế XK', '% thuế xuất khẩu', 'Tiền thuế xuất khẩu', 'TK thuế xuất khẩu', '% thuế GTGT', '% thuế suất KHAC', 'Tiền thuế GTGT', 'TK thuế GTGT', 'Biển kiểm soát ', 'HH không TH trên tờ khai thuế GTGT', 'Mã khoản mục chi phí', 'Mã đơn vị', 'Mã đối tượng THCP', 'Mã công trình', 'Số đơn đặt hàng', 'Số hợp đồng bán', 'Mã thống kê', 'Số khế ước cho vay', 'CP không hợp lý', 'Mã kho', 'TK giá vốn', 'TK Kho', 'Đơn giá vốn', 'Tiền vốn', 'Hàng hóa giữ hộ/bán hộ'];
/* Đúng mẫu 67 cột app kế toán cũ đang tạo (_buildExcel): 7 dòng đầu mẫu MISA, 1 phiếu = 1 chứng từ BH + XK cùng số */
function ktMauMisa(ngay, ds, so) {
  const d7 = KT_COT.map(() => null); d7[27] = 'Chi tiết hàng tiền'; d7[66] = 'Chi tiết giá vốn';
  const ra = [['FILE MẪU CHỨNG TỪ BÁN HÀNG ĐỂ NHẬP VÀO PHẦN MỀM AMIS ACCOUNTING'], ['Hướng dẫn:'], ['- Điền dữ liệu vào các cột tương ứng trên file này'], ['- Các cột có dấu (*) là những cột bắt buộc'], ['- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'], ['- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa'], d7, KT_COT.slice()], vn = ktVN(ngay);
  ds.forEach((x) => x.dong.forEach((d, i) => { const tt = ktDaTT(x), dien = i ? '' : `Ban hang ${x.ch} - ${x.nv} giao ${vn.slice(0, 5)} [${x.inv}]`, sl = d.sl * d.e.hs, ct = so[x.inv];
    const o = { 'Hình thức bán hàng': 'Bán hàng hóa trong nước', 'Phương thức thanh toán': tt ? 'Thu tiền ngay - Tiền mặt' : 'Chưa thu tiền', 'Kiêm phiếu xuất kho': 'Có', 'Lập kèm hóa đơn': 'Không', 'Ngày hạch toán (*)': vn, 'Ngày chứng từ (*)': vn, 'Số chứng từ (*)': ct, 'Số phiếu xuất': ct.replace(/^BH/, 'XK'), 'Mã khách hàng': x.kh, 'Tên khách hàng': x.ch, 'Diễn giải/Lý do nộp': dien, 'Lý do xuất': dien, 'Mã nhân viên bán hàng': x.ma_nv,
      'Mã hàng (*)': d.e.ma, 'Tên hàng': d.e.ten, 'Là dòng ghi chú': 'Không', 'Hàng khuyến mại': 'Không', 'TK Tiền/Chi phí/Nợ (*)': tt ? 1111 : 1311, 'TK Doanh thu/Có (*)': Number(d.e.dt), 'ĐVT': d.e.dvt, 'Số lượng': sl, 'Đơn giá': Math.round((d.tien / sl) * 100) / 100, 'Thành tiền': d.tien, 'Mã kho': d.e.kho, 'TK giá vốn': Number(d.e.gv), 'TK Kho': Number(d.e.tk) };
    ra.push(KT_COT.map((c) => (c in o ? o[c] : null))); }));
  return ra;
}

/* ---------- CÔNG NỢ ---------- */
const ktTuoi = (r, x) => (x.tu ? Math.max(0, Math.round((new Date(r.nay) - new Date(x.tu)) / 864e5)) : 0);
const KT_TUOI = [['', 'Tất cả'], ['30', 'Trên 30 ngày'], ['60', 'Trên 60 ngày'], ['am', 'Trả trước']];
async function manKtCn(body, ep) {
  if (KT_S.cn && !ep) return veKtCn(body);
  await apiDem('kt_cn', {}, (r, cu) => { if ($('#body') !== body) return; if (!r.ok) return ktHong(body, 'Công nợ cửa hàng', r, () => manKtCn(body, 1)); if (!cu) KT_S.cn = r; veKtCn(body, r, cu); });
}
function veKtCn(body, r0, cu) {
  const r = r0 || KT_S.cn, no = r.ds.filter((x) => x.du > 0), tre = r.den ? Math.round((new Date(r.nay) - new Date(r.den)) / 864e5) : 0, lon = (n) => no.filter((x) => ktTuoi(r, x) > n), them = ktTong(r.ds, (x) => x.them), ro = (n) => no.filter((x) => x.truoc && ktTuoi(r, x) <= n).length; // ro: nợ từ trước kỳ của file nên chưa biết đã quá n ngày chưa
  const the = (n, mau) => `<button class="k" data-t="${n}"><small>Nợ trên ${n} ngày</small><b class="${lon(n).length ? mau : ro(n) ? '' : 'ok'}">${!lon(n).length && ro(n) ? 'Chưa rõ' : soVN(ktTong(lon(n), (x) => x.du))}</b><small>${lon(n).length ? lon(n).length + ' khách' : ''}${lon(n).length && ro(n) ? ', ' : ''}${ro(n) ? ro(n) + ' khách chưa rõ' : lon(n).length ? '' : 'Không có'}</small></button>`;
  const sale = [...new Set(r.ds.flatMap((x) => (x.sale ? x.sale.split(', ') : [])))].sort();
  body.innerHTML = `<h2 class="t ktm">Công nợ cửa hàng</h2>${r.ds.length ? `<div class="panel"><div class="mut">Phải thu, chốt đến ${ddmmJ(r.den)}/${r.den.slice(0, 4)}</div><div class="sllto">${soVN(ktTong(no, (x) => x.du))} đ</div><div class="mut">${no.length} khách đang nợ</div>
      ${tre > 7 ? `<p class="warn">Số này đã cũ ${tre} ngày. Xuất file mới từ MISA rồi nạp lại.</p>` : ''}${them > 0 ? `<p class="mut">Đơn công nợ giao sau ngày chốt: ${soVN(them)} đ, chưa cộng vào số trên.</p>` : ''}
      ${ro(60) ? `<p class="mut">${ro(60)} khách nợ từ trước kỳ của file nên chưa rõ đã bao lâu. Xuất kỳ từ đầu năm để biết đủ.</p>` : ''}
      <div class="ntnut"><button class="btn ${tre > 7 ? 'p' : ''}" id="ktnap">Nạp file MISA mới</button></div></div>
    <div class="kpis ktk2">${the(30, 'warn')}${the(60, 'bad')}</div>
    <div class="ktloc"><input class="o" type="search" id="cntim" placeholder="Tìm khách, cửa hàng, mã" aria-label="Tìm" value="${esc(KT_S.cnTim)}"></div><div class="klloc"><select class="o" id="cntu" aria-label="Tuổi nợ">${KT_TUOI.map((t) => `<option value="${t[0]}" ${t[0] === KT_S.cnTuoi ? 'selected' : ''}>${t[1]}</option>`).join('')}</select><select class="o" id="cnsa" aria-label="Nhân viên quản lý"><option value="">Mọi nhân viên</option>${sale.map((s) => `<option ${s === KT_S.cnSale ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div><div id="cnds"></div>
    <p class="mut">Số ngày tính từ đơn cũ nhất chưa trả hết, coi tiền trả trừ vào đơn cũ trước. Nguồn: file MISA ${esc(r.boi)} nạp ${esc(r.luc.replace('T', ' '))}.</p>`
    : `<div class="panel"><b>Chưa có số công nợ</b><p class="mut">Trên MISA mở báo cáo "Chi tiết công nợ phải thu khách hàng", chọn kỳ từ đầu năm đến hôm nay, xuất Excel rồi nạp vào đây. Kỳ càng dài, số ngày nợ càng đúng.</p><button class="btn p" id="ktnap">Chọn file MISA</button></div>`}<input type="file" id="ktf" accept=".xlsx,.xls" hidden>`;
  $('#ktnap').onclick = () => $('#ktf').click(); $('#ktf').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) ktNapCn(body, f); }; if (!r.ds.length) return;
  const ve = () => {
    const t = KT_S.cnTuoi, ds = r.ds.filter((x) => (t === 'am' ? x.du < 0 : x.du > 0 && (!t || ktTuoi(r, x) > Number(t))) && (!KT_S.cnSale || x.sale.split(', ').includes(KT_S.cnSale)) && ktKhop(KT_S.cnTim, x.ten, x.ma, x.ch.join(' '))).sort((a, b) => Math.abs(b.du) - Math.abs(a.du));
    $('#cnds').innerHTML = ds.length ? `<div class="nti ktcong"><span class="mut">${ds.length} khách</span><b>${soVN(ktTong(ds, (x) => x.du))} đ</b></div><div class="panel">${ds.slice(0, 80).map((x) => { const n = ktTuoi(r, x); return `<button class="ntn" data-k="${r.ds.indexOf(x)}"><span><b>${esc(x.ten || x.ma)}</b><span class="mut">${esc(x.sale || x.ma)}</span></span><span class="ntp"><b>${soVN(x.du)}</b>${x.du > 0 ? `<span class="st ${n > 60 ? 's3' : n > 30 ? 's2' : 's1'}">${x.truoc ? 'trên ' : ''}${n} ngày</span>` : '<span class="st s4">trả trước</span>'}</span></button>`; }).join('')}</div>${ds.length > 80 ? `<p class="mut">Đang hiện 80 khách nợ nhiều nhất trên ${ds.length}. Gõ tên để tìm.</p>` : ''}` : '<div class="trong">Không có khách nào.</div>';
    $('#cnds').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => ktHopKhach(r, r.ds[b.dataset.k])));
  }; ve();
  $('#cntim').oninput = (e) => { KT_S.cnTim = e.target.value; ve(); }; $('#cntu').onchange = (e) => { KT_S.cnTuoi = e.target.value; ve(); }; $('#cnsa').onchange = (e) => { KT_S.cnSale = e.target.value; ve(); };
  body.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { $('#cntu').value = KT_S.cnTuoi = b.dataset.t; ve(); $('#cnds').scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
}
function ktHopKhach(r, x) {
  const d = (a, b) => `<div class="nti"><span>${a}</span><b>${b}</b></div>`;
  hop(`<div class="ktdau"><h3>${esc(x.ten || x.ma)}</h3><button class="btn" id="ktx" aria-label="Đóng">✕</button></div>${d(`Còn nợ đến ${ddmmJ(r.den)}`, soVN(x.du) + ' đ')}${x.du > 0 ? d('Đơn cũ nhất chưa trả', x.truoc ? 'trước ' + ddmmJ(x.tu) : ddmmJ(x.tu)) + d('Đã nợ', (x.truoc ? 'trên ' : '') + ktTuoi(r, x) + ' ngày') : ''}${d('Trả gần nhất', x.tra ? ddmmJ(x.tra) + '/' + x.tra.slice(0, 4) : 'không có trong kỳ')}${x.them ? d('Giao thêm sau ngày chốt', soVN(x.them) + ' đ') : ''}${d('Mã MISA', esc(x.ma))}${x.sale ? d('Nhân viên quản lý', esc(x.sale)) : ''}${x.ch.length ? `<p class="mut">Cửa hàng: ${x.ch.map(esc).join(', ')}</p>` : '<p class="mut">Mã này chưa gắn với cửa hàng nào trong danh mục.</p>'}<div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`); $('#ktx').onclick = dongHop;
}
/** Đọc báo cáo "Chi tiết công nợ phải thu khách hàng" của MISA. aoa: mảng dòng, ngày là số seri. Cột tìm theo tiêu đề vì MISA đổi thứ tự cột theo mẫu. */
function ktDocCn(aoa, nay) {
  const chu = (v) => String(v == null ? '' : v).trim(), so = (v) => (typeof v === 'number' ? v : Number(chu(v).replace(/[^\d.-]/g, '')) || 0);
  const h = aoa.findIndex((r) => r && ktK(r[0]) === 'ma khach hang'); if (h < 0) throw new Error('Không phải báo cáo "Chi tiết công nợ phải thu khách hàng" của MISA.');
  const c = (t) => aoa[h].findIndex((x) => ktK(x) === t), cN = c('ngay hach toan'), cP = c('phat sinh'), cD = c('so du'); if (cN < 0 || cP < 0 || cD < 0) throw new Error('File thiếu cột Ngày hạch toán, Phát sinh hoặc Số dư. Chọn báo cáo chi tiết.');
  const ngay = (v) => { if (typeof v === 'number' && v > 30000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5); return d.toISOString().slice(0, 10); } const m = chu(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  let ten = '', k = null, tNo = 0, tCo = 0, cong = null; const kh = [];
  for (let i = h + 2; i < aoa.length; i++) { const r = aoa[i] || [], a = chu(r[0]); if (!a) continue; const t = a.match(/^Tên khách hàng\s*:\s*(.*)$/i); if (t) { ten = t[1].trim(); k = null; continue; } if (/^tổng cộng/i.test(a)) { cong = [so(r[cP]), so(r[cP + 1])]; continue; }
    if (!k || k.ma !== a) { k = { ma: a, ten, dau: null, cuoi: 0, ds: [] }; kh.push(k); }
    const d = ngay(r[cN]), du = so(r[cD]) - so(r[cD + 1]); if (!d) { if (k.dau === null && !k.ds.length) k.dau = du; k.cuoi = du; continue; }
    const n = so(r[cP]), v = so(r[cP + 1]); k.ds.push([d, n, v]); tNo += n; tCo += v; }
  if (!kh.length) throw new Error('File không có khách hàng nào.'); if (cong && (Math.abs(cong[0] - tNo) > 1 || Math.abs(cong[1] - tCo) > 1)) throw new Error('Cộng các dòng không khớp dòng Tổng cộng của file. Xuất lại từ MISA rồi thử.');
  const sai = kh.filter((x) => Math.abs((x.dau || 0) + ktTong(x.ds, (d) => d[1] - d[2]) - x.cuoi) > 1); if (sai.length) throw new Error(`${sai.length} khách có phát sinh không khớp số dư, ví dụ ${sai[0].ten || sai[0].ma}. Xuất lại từ MISA rồi thử.`);
  const ky = aoa.slice(0, h).map((r) => (r || []).map(chu).join(' ')).join(' '), het = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); let m, den = '', tu = '';
  if ((m = ky.match(/từ ngày\s*(\d{1,2}\/\d{1,2}\/\d{4})/i))) tu = ngay(m[1]);
  if ((m = ky.match(/đến ngày\s*(\d{1,2}\/\d{1,2}\/\d{4})/i))) den = ngay(m[1]); else if ((m = ky.match(/tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i))) { den = het(+m[2], +m[1]); tu = den.slice(0, 8) + '01'; } else if ((m = ky.match(/quý\s*(\d)\s*năm\s*(\d{4})/i))) { den = het(+m[2], m[1] * 3); tu = `${m[2]}-${String(m[1] * 3 - 2).padStart(2, '0')}-01`; } else if ((m = ky.match(/năm\s*(\d{4})/i))) { den = m[1] + '-12-31'; tu = m[1] + '-01-01'; }
  if (!den) den = kh.reduce((a, x) => x.ds.reduce((b, d) => (d[0] > b ? d[0] : b), a), ''); if (den > nay) den = nay; if (!tu) tu = kh.reduce((a, x) => x.ds.reduce((b, d) => (d[0] < b ? d[0] : b), a), den);
  return { den, tu, ds: kh.filter((x) => Math.round(x.cuoi)).map((x) => { // số dư còn lại nằm ở các đơn mới nhất → lùi từ cuối về tới đơn cũ nhất chưa trả hết
    const ds = x.ds.slice().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)), du = Math.round(x.cuoi); let con = du, t = '', truoc = false;
    if (du > 0) { for (let i = ds.length - 1; i >= 0 && con > 0; i--) if (ds[i][1] > 0) { con -= ds[i][1]; t = ds[i][0]; } if (con > 0) { truoc = true; t = tu; } }
    return { ma: x.ma, ten: x.ten, du, tu: t, truoc, tra: ds.reduce((a, d) => (d[2] > 0 ? d[0] : a), '') }; }) };
}
async function ktNapCn(body, f) {
  hop('<div class="tai">Đang đọc file…</div>'); const the = $('#hop').firstElementChild, loi = (t) => { if (the.isConnected) hop(`<h3>Chưa nạp được</h3><p class="bad">${esc(t)}</p><div class="hang"><button class="btn p" onclick="dongHop()">Đóng</button></div>`); };
  if (!(await ktXlsx())) return loi(KT_MANG); let k; try { const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); k = ktDocCn(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true }), homNay()); } catch (e) { return loi(/^(Không|File|Cộng|\d)/.test(e.message) ? e.message : 'Không đọc được file này. Chọn file Excel xuất từ MISA.'); }
  if (!the.isConnected) return; const no = k.ds.filter((x) => x.du > 0), am = k.ds.filter((x) => x.du < 0), d = (a, b) => `<div class="nti"><span>${a}</span><b>${b}</b></div>`;
  hop(`<h3>Kiểm tra trước khi lưu</h3>${d('Kỳ trong file', ddmmJ(k.tu) + ' đến ' + ddmmJ(k.den) + '/' + k.den.slice(0, 4))}${d(`${no.length} khách đang nợ`, soVN(ktTong(no, (x) => x.du)) + ' đ')}${am.length ? d(`${am.length} khách trả trước`, soVN(ktTong(am, (x) => x.du)) + ' đ') : ''}<p class="mut">So số tổng với MISA. Số cũ vẫn giữ trong sổ.</p><div class="loi" id="ktl"></div><div class="hang"><button class="btn" onclick="dongHop()">Hủy</button><button class="btn p" id="ktok">Lưu</button></div>`);
  let van = false; $('#ktok').onclick = async (e) => { const r = await ktGui(e.target, 'Đang lưu…', $('#ktl'), 'kt_cn_nap', { den: k.den, ds: k.ds, tong: ktTong(k.ds, (x) => x.du), van_luu: van }); if (!r) return; if (!r.ok) { van = true; e.target.textContent = 'Vẫn lưu'; return; } KT_S.cn = r; donDem(); dongHop(); bao('Đã cập nhật công nợ'); if ($('#body') === body) veKtCn(body); };
}

/* ---------- Giám đốc chọn ai dùng Quỹ tiền mặt + Nộp tiền ---------- */
const KT_MO = [['', 'Chỉ tôi'], ['kt', 'Tôi và kế toán'], ['het', 'Cả người giao, sale, kho']];
const ktMoQuyO = (mo) => (S.toi.vai !== 'chu' || S.toi.xem_thay ? '' : `<div class="panel ktmo"><label for="ktmq">Ai dùng mục này</label><select class="o" id="ktmq" onchange="ktMoQuy(this)" data-cu="${esc(mo || '')}">${KT_MO.map((x) => `<option value="${x[0]}" ${x[0] === (mo || '') ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div>`);
async function ktMoQuy(o) {
  const cu = o.dataset.cu, n = { '': 'Chỉ mình anh thấy mục Quỹ tiền mặt. Mọi người khác không thấy nữa.', kt: 'Kế toán sẽ xem và ghi được Thu chi, nhập tiền nộp thay người giao và bấm nhận.', het: 'Kế toán như trên. Người giao, sale, kho thấy mục Nộp tiền của riêng mình và tự khai.' }[o.value];
  if (!confirm(n + ' Đổi?')) return (o.value = cu); o.disabled = true; const r = await api('kt_mo_quy', { mo: o.value }); o.disabled = false; if (!r.ok) { o.value = cu; return bao(r.loi); } o.dataset.cu = o.value; if (NT_S.r) NT_S.r.mo = o.value; bao('Đã đổi. Mọi người thấy khi mở lại app.');
}
const KT_MAN = { kt_hd: manKtHd, kt_misa: manKtMisa, kt_cn: manKtCn };
