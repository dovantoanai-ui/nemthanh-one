/* SÀI GÒN NHẬP BẰNG ẢNH (V-261229-SG1). Nhân viên: chọn loại, chụp, gửi. Người kiểm: ảnh cạnh form đã điền sẵn số máy đọc, sửa ô sai rồi "Đúng, ghi sổ".
   Form dùng chung với nhập tay ở saigon.js: đặt SG_K = lượt ảnh ngay trước khi mở form thì form chạy kiểu kiểm ảnh. */
'use strict';
let SG_K = null;
const SG_LA = {
  nhap: ['Nhập hàng', 'Phiếu gửi hoặc thùng hàng', 'Chụp phiếu gửi hàng. Không có phiếu thì ghi ra giấy: tên hàng, số gói, ngày sản xuất, số hỏng.'],
  ban: ['Hóa đơn bán siêu thị', 'Hóa đơn siêu thị đã ký', 'Chụp cả tờ hóa đơn đã ký, thấy rõ tên cửa hàng, số lượng và tổng tiền.'],
  le: ['Đơn lẻ, CTV', 'Khách lẻ hoặc cộng tác viên', 'Chụp hóa đơn, thấy rõ tên khách, SĐT, số lượng và tổng tiền.'],
  tang: ['Tặng đối tác', 'Hàng tặng, không tính tiền', 'Ghi ra giấy: tặng ai, hàng gì, mấy gói, lý do. Rồi chụp tờ giấy.'],
  thu: ['Thu tiền, nộp tiền', 'Phiếu thu, ảnh chuyển khoản', 'Chụp phiếu thu hoặc màn hình chuyển khoản. Tiền mặt thì ghi ra giấy: ai trả, bao nhiêu.'],
  chi: ['Chi phí phát sinh', 'Ship, gửi xe, vật tư…', 'Chụp hóa đơn, biên lai. Không có thì ghi ra giấy: chi gì, bao nhiêu tiền, rồi chụp.'],
  kiem: ['Kiểm kho', 'Tờ ghi số đếm', 'Đếm từng loại, ghi ra giấy tên hàng và số gói, rồi chụp tờ giấy.'],
  ch: ['Cửa hàng mới', 'Chụp biển hiệu, ghim điểm', 'Đứng trước cửa hàng, chụp biển hiệu cho rõ tên và địa chỉ, rồi ghim điểm.'] };
const SG_ATT = { cho_doc: ['s2', 'Đang đọc'], cho_kiem: ['s2', 'Chờ kiểm'], chup_lai: ['s3', 'Chụp lại'], xong: ['s1', 'Đã ghi sổ'] };
const SG_CHI = ['Vận chuyển, ship', 'Xăng, gửi xe', 'Bao bì, vật tư', 'Tiếp khách', 'Khác'];
const SG_PHU = {
  ban: [['tra', 'Tiền hàng', [['ngay', 'Đã thu tiền'], ['sau', 'Chưa thu'], ['ct', 'Trả thẳng công ty']]]],
  le: [['kx', 'Bán cho ai', [['le', 'Khách lẻ'], ['ctv', 'CTV']]], ['tra', 'Tiền hàng', [['ngay', 'Đã thu tiền'], ['sau', 'Chưa thu'], ['ct', 'Khách chuyển công ty']]]],
  thu: [['viec', 'Việc gì', [['thu', 'Thu tiền khách'], ['nop', 'Nộp về công ty']]]],
  chi: [['loai_chi', 'Chi cho việc gì', SG_CHI.map((x) => [x, x])], ['nguon', 'Tiền lấy từ đâu', [['giu', 'Tiền bán đang giữ'], ['rieng', 'Tôi tự bỏ tiền']]]] };
const sgPhuChu = (a) => (SG_PHU[a.loai] || []).map(([k, , ds]) => (ds.find((x) => x[0] === a.phu[k]) || [])[1]).filter(Boolean).join(' · ');
const sgAnhOk = (a) => (a.ok && /^image\/[a-z.+-]+$/.test(a.mime) && /^[A-Za-z0-9+/=]+$/.test(a.b64) ? `<img src="data:${a.mime};base64,${a.b64}" alt="Ảnh chứng từ">` : `<p class="bad">${esc(a.loi || 'Ảnh không mở được.')}</p>`);

/* ---------- NHÂN VIÊN CHỤP ---------- */
const sgLuoi = () => `<div class="sgluoi">${Object.keys(SG_LA).map((k) => `<button class="btn" type="button" data-la="${k}"><b>${SG_LA[k][0]}</b><span class="mut">${SG_LA[k][1]}</span></button>`).join('')}</div>`;
const sgNoiLuoi = (g) => g.querySelectorAll('[data-la]').forEach((b) => (b.onclick = () => sgChup(b.dataset.la)));
function sgChonChup() { hop(`<h3>Gửi bằng ảnh</h3>${sgLuoi()}<div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`); sgNoiLuoi($('#hop')); }
/* co: việc đã biết sẵn (chuyến, cửa hàng) · cu: lượt bị báo chụp lại */
function sgChup(loai, co, cu) {
  const L = SG_LA[loai], phu = { ...(co || {}) }, msk = taoMsk(), nhom = cu ? [] : (SG_PHU[loai] || []).filter((x) => !(x[0] in phu)); let da = false, tim = false;
  sgHop(cu ? 'Chụp lại: ' + L[0].toLowerCase() : L[0], `${cu ? `<p class="bad">${esc(cu.ly)}</p>` : ''}<p class="mut">${L[2]}</p>${sgOAnh('Chụp ảnh', 'tối đa 3 ảnh cho 1 phiếu')}<div class="sgthu" id="sgthu"></div>
    ${nhom.map(([k, t, ds]) => `<fieldset class="sgchon"><legend>${t} *</legend>${ds.map(([v, c]) => `<button class="btn" type="button" data-k="${k}" data-v="${esc(v)}" aria-pressed="false">${c}</button>`).join('')}</fieldset>`).join('')}
    ${loai === 'ch' && !cu ? '<div class="ntho" style="margin-top:12px"><button class="btn" type="button" id="sgtd">Ghim điểm</button><span class="mut" id="sgtdc">đứng tại cửa hàng rồi bấm</span></div>' : ''}<label for="sggc" style="margin-top:12px">Ghi chú</label><input class="o" id="sggc" maxlength="300" placeholder="Không bắt buộc">`, 'Gửi');
  const A = sgNoiAnh((ds) => { da = false; $('#sgthu').innerHTML = ds.map((t) => sgAnhOk({ ok: 1, ...t })).join(''); $('#sga').textContent = ds.length ? 'Chụp lại' : 'Chụp ảnh'; }); $('#sga').classList.add('p', 'sgchup');
  $('#hop').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { phu[b.dataset.k] = b.dataset.v; $('#hop').querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  if ($('#sgtd')) $('#sgtd').onclick = async (e) => { const n = e.target, c = $('#sgtdc'); n.disabled = true; tim = true; c.textContent = 'Đang lấy vị trí…'; const v = await layGPS(); tim = false; if (!n.isConnected) return; n.disabled = false; if (v.loi || v.lat == null) { c.innerHTML = `<span class="bad">${esc(v.loi || 'Chưa lấy được vị trí')}. Vẫn gửi ảnh được.</span>`; phu.toa_do = ''; return; } phu.toa_do = `${v.lat.toFixed(6)},${v.lng.toFixed(6)}`; c.textContent = `Đã ghim${v.sai_so ? `, sai số ${Math.round(v.sai_so)} m` : ''}`; };
  $('#hok').onclick = async (e) => {
    if (A.doc) return sgL('Đợi đọc xong ảnh.'); if (!A.ds.length) return sgL('Chụp ảnh trước khi gửi.'); const th = nhom.find((x) => !phu[x[0]]); if (th) return sgL(`Chọn "${th[1]}".`); if (tim) return sgL('Đợi lấy xong vị trí.'); if (loai === 'ch' && !cu && phu.toa_do === undefined) return sgL('Bấm "Ghim điểm" khi đứng tại cửa hàng.');
    if (A.xau && !da) { da = true; return sgL(`${NHAC_ANH[A.xau]}, máy dễ đọc sai. Chụp lại, hoặc bấm Gửi lần nữa.`); }
    await sgGui(e.target, 'sg_a_gui', { loai_anh: loai, ma: cu ? cu.ma : '', phu, ghi_chu: $('#sggc').value.trim(), anh: A.ds, ma_su_kien: msk }, 'Đã gửi ảnh, không cần nhập số');
  };
}
const sgDongAnh = (a, ai) => { const s = SG_ATT[a.tt]; return `<button class="ntn" data-a="${esc(a.ma)}"><span><b>${ai ? esc(a.ai) + ' · ' : ''}${SG_LA[a.loai][0]}</b><span class="mut">${sgNgayGio(a.luc)}${sgPhuChu(a) ? ' · ' + sgPhuChu(a) : ''}</span>${a.tt === 'chup_lai' ? `<span class="bad">${esc(a.ly)}</span>` : ''}</span><span class="st ${s[0]}">${s[1]}</span></button>`; };
/* Ảnh mình đã gửi */
function sgVeDaGui(r) { const xep = { chup_lai: 0, cho_doc: 1, cho_kiem: 1, xong: 2 }, ds = (r.anh || []).filter((a) => a.cua_toi).sort((a, b) => xep[a.tt] - xep[b.tt]).slice(0, 20); return `<div class="panel"><h3>Ảnh đã gửi</h3>${ds.map((a) => sgDongAnh(a)).join('') || '<div class="mut">Chưa gửi ảnh nào trong 7 ngày qua.</div>'}</div>`; }
/* Hàng chờ của người kiểm: cũ trước, để tồn kho và tiền đang giữ đúng thứ tự */
function sgVeCho(r) {
  const ds = (r.anh || []).filter((a) => a.tt === 'cho_doc' || a.tt === 'cho_kiem').reverse(), lai = (r.anh || []).filter((a) => a.tt === 'chup_lai').length, l = r.may_luc, phut = l ? (Date.now() - new Date(l + '+07:00')) / 6e4 : 1e9;
  return `<div class="panel"><h3>Ảnh chờ kiểm (${ds.length})</h3><p class="${phut < 20 ? 'mut' : 'bad'}">${!l ? 'Máy đọc chưa nối. Vẫn kiểm được, số phải tự nhập theo ảnh.' : phut < 20 ? `Máy đọc chạy lúc ${l.slice(11, 16)}` : `Máy đọc dừng từ ${sgNgayGio(l)}. Vẫn kiểm được, số phải tự nhập theo ảnh.`}</p>${ds.map((a) => sgDongAnh(a, 1)).join('') || '<div class="mut">Không còn ảnh chờ.</div>'}${lai ? `<p class="mut">${lai} ảnh đang chờ nhân viên chụp lại.</p>` : ''}</div>`;
}
const sgNoiDong = (g) => g.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { const a = SG_S.r.anh.find((x) => x.ma === b.dataset.a); if (!a) return; if (SG_S.r.duyet && a.doc !== undefined && a.tt !== 'chup_lai') return sgKiemAnh(a); a.tt === 'chup_lai' && a.cua_toi ? sgChup(a.loai, {}, a) : sgXemLuot(a); }));
async function sgXemLuot(a) {
  const s = SG_ATT[a.tt], cho = a.tt !== 'xong' && (a.cua_toi || SG_S.r.duyet);
  hop(`<h3>${SG_LA[a.loai][0]}</h3><p class="mut">${esc(a.ai)} gửi ${sgNgayGio(a.luc)}${sgPhuChu(a) ? ' · ' + sgPhuChu(a) : ''}</p><span class="st ${s[0]}">${s[1]}</span>${a.tt === 'xong' ? `<p>Phiếu ${esc(a.mp)}, ${esc(a.xl)} kiểm.</p>` : a.ly ? `<p class="bad">${esc(a.ly)}</p>` : ''}${a.gc ? `<p class="mut">Ghi chú: ${esc(a.gc)}</p>` : ''}<div class="sgthu lon" id="sgxl"><div class="tai">Đang tải ảnh…</div></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button>${cho ? '<button class="btn" id="sgxh">Hủy ảnh này</button>' : ''}</div>`);
  if (cho) $('#sgxh').onclick = () => sgHoiLy('Hủy ảnh', 'Ảnh này sẽ không vào sổ.', 'sg_a_huy', { ma: a.ma }, 'Đã hủy ảnh'); const o = $('#sgxl'), ds = await sgTaiAnh(a.anh); if (o.isConnected) o.innerHTML = ds.map(sgAnhOk).join('');
}
const SG_TEP = {};
const sgTaiAnh = (ids) => Promise.all(ids.map(async (id) => SG_TEP[id] || api('sg_tep', { id }).then((a) => { if (a.ok) SG_TEP[id] = a; return a; })));

/* ---------- NGƯỜI KIỂM ---------- */
const sgVang = (o) => { if (!o) return; o.classList.add('sgvang'); const x = () => o.classList.remove('sgvang'); o.addEventListener('input', x, { once: true }); o.addEventListener('change', x, { once: true }); };
/* Điền ô: có số thì điền, máy nghi hoặc không thấy thì tô vàng */
const sgDien = (s, v, nghi) => { const o = $(s); if (!o) return; if (v !== '' && v != null) o.value = typeof v === 'number' ? soVN(v) : v; if (nghi || v === '' || v == null) sgVang(o); };
const sgNghi = (k, f) => !k.doc || (k.doc.nghi || []).includes(f);
/* Dòng hàng: tô ô nghi, ghi lại chữ trên giấy, so giá đặt */
function sgVangDong(d, x, giaDat) {
  const o = (c) => d.querySelector(`[data-c="${c}"]`), n = x.nghi || [], coGia = o('gia') && !o('gia').disabled; if (n.includes('sp') || !x.sp) sgVang(o('sp')); if (n.includes('sl') || !x.sl) sgVang(o('sl') || o('nhan')); if (o('nsx') && (n.includes('ngay_san_xuat') || !x.nsx)) sgVang(o('nsx'));
  const lech = coGia && giaDat && x.gia && x.gia !== giaDat; if (coGia && (n.includes('gia') || n.includes('don_gia') || !x.gia || lech)) sgVang(o('gia'));
  const chu = [x.giay && !(x.sp && boDauJ(x.giay) === boDauJ(x.sp)) ? `Trên giấy: ${esc(x.giay)}` : '', coGia && !x.gia ? 'Giấy không ghi giá, đang lấy giá đặt' : '', lech ? `<span class="bad">Giá đặt ${soVN(giaDat)}, giấy ghi ${soVN(x.gia)}</span>` : ''].filter(Boolean).join(' · '); if (chu) d.insertAdjacentHTML('beforeend', `<div class="mut">${chu}</div>`);
}
/* So tổng app tính với tổng ghi trên giấy, gọi mỗi lần form tính lại */
function sgSoTong(k, tong) {
  const o = $('#sgkt'); if (!k || !o) return; const g = k.doc && k.doc.tong; if (g === '' || g == null) { o.innerHTML = '<p class="mut">Máy không thấy tổng tiền trên giấy, tự so với ảnh.</p>'; return; }
  const l = tong - g; o.innerHTML = `<div class="nti${l ? ' sgvang' : ''}"><span>Tổng ghi trên giấy</span><b>${soVN(g)} đ</b></div>${l ? `<p class="bad">App tính ${l > 0 ? 'nhiều' : 'ít'} hơn giấy ${soVN(Math.abs(l))} đ.</p>` : '<p class="mut">Khớp tổng app tính.</p>'}`;
}
/* sgHop gọi khi đang kiểm ảnh: ảnh một bên, form một bên */
function sgHopKiem(k, noi) {
  const d = k.doc, truoc = k.loai === 'kiem' ? SG_S.r.anh.filter((a) => a.ma !== k.ma && a.luc < k.luc && (a.tt === 'cho_doc' || a.tt === 'cho_kiem') && /^(nhap|ban|le|tang)$/.test(a.loai)).length : 0;
  return `<div class="sgkm"><div class="sgthu lon" id="sgka"><div class="tai">Đang tải ảnh…</div></div><div><p class="mut">${esc(k.ai)} chụp ${sgNgayGio(k.luc)}${sgPhuChu(k) ? ` · <b>${sgPhuChu(k)}</b>` : ''}${k.gc ? ` · ${esc(k.gc)}` : ''}</p>${!d || !d.ct ? `<p class="bad">${k.tt === 'cho_doc' ? 'Máy chưa đọc ảnh này, nhập số theo ảnh.' : esc(k.ly || 'Máy không đọc được, nhập số theo ảnh.')}</p>` : `${d.ten ? `<p class="mut">Tên trên giấy: ${esc(d.ten)}</p>` : ''}${d.gc ? `<p class="mut">Máy ghi: ${esc(d.gc)}</p>` : ''}<p class="mut">Ô vàng là chỗ máy không chắc.</p>`}${truoc ? `<p class="bad">Còn ${truoc} ảnh xuất, nhập gửi trước lúc kiểm kho chưa ghi. Ghi các ảnh đó trước thì số lệch mới đúng.</p>` : ''}${noi}<div id="sgkt"></div></div></div>`;
}
function sgNoiKiem(k) {
  const b = $('#hop').firstElementChild; b._k = k; b.classList.add('rong'); const h = $('#hok'); if (h && !k.hoi) h.textContent = 'Đúng, ghi sổ';
  h.insertAdjacentHTML('beforebegin', '<button class="btn" type="button" id="hlai">Chụp lại</button>'); $('#hlai').onclick = () => sgBaoLai(k); if ($('#sgk')) $('#sgk').hidden = true;
  sgTaiAnh(k.anh).then((ds) => { const o = b.querySelector('#sgka'); if (o && o.isConnected) { o.innerHTML = ds.map(sgAnhOk).join(''); o.querySelectorAll('img').forEach((i) => (i.onclick = () => i.classList.toggle('to'))); } });
}
/* sgGui gọi: trả lệnh đã đổi sang ghi sổ từ ảnh, hoặc null khi còn ô vàng chưa xem */
function sgGoiKiem(nut, goi, d) {
  const b = nut.closest('.k2'), k = b && b._k; if (!k || k.hoi || goi === 'sg_a_lai') return { goi, d };
  const v = [...b.querySelectorAll('.sgvang')].filter((o) => o.offsetParent), n = String(v.length); if (v.length && b.dataset.da !== n) { b.dataset.da = n; sgL(`Còn ${n} chỗ màu vàng. So với ảnh rồi bấm lần nữa.`); v[0].scrollIntoView({ block: 'center' }); return null; }
  const { anh, khong_anh, ma_su_kien, ...x } = d; return { goi: 'sg_a_ghi', d: { ma: k.ma, goi, d: x } };
}
function sgBaoLai(k) {
  hop(`<h3>Báo chụp lại</h3><p>${esc(k.ai)} sẽ nhận thông báo.</p><div class="sgchon">${['Ảnh mờ, không đọc được số', 'Thiếu góc, chụp cả tờ giấy', 'Sai loại giấy tờ', 'Thiếu tên cửa hàng hoặc tổng tiền'].map((x) => `<button class="btn" type="button" data-ly>${x}</button>`).join('')}</div><label for="sgly">Lý do *</label><textarea class="o" id="sgly" rows="2" maxlength="200"></textarea><div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" id="hqv">Quay lại</button><button class="btn p" id="hok">Báo chụp lại</button></div>`); $('#hop').onclick = null;
  $('#hop').querySelectorAll('[data-ly]').forEach((b) => (b.onclick = () => ($('#sgly').value = b.textContent))); $('#hqv').onclick = () => sgKiemAnh(k); $('#hok').onclick = (e) => { const ly = $('#sgly').value.trim(); if (ly.length < 5) return sgL('Ghi lý do (từ 5 chữ).'); sgGui(e.target, 'sg_a_lai', { ma: k.ma, ly_do: ly }, 'Đã báo chụp lại'); };
}
function sgKiemAnh(a) {
  const r = SG_S.r, d = a.doc || {}, mo = (f) => { SG_K = { ...a, hoi: 0 }; try { f(); } finally { SG_K = null; } }, ch = r.ch.find((c) => c.ma === (a.phu.ma_ch || d.ch));
  if (a.loai === 'ban') return mo(() => sgFormBan(null, ch || null, 'ch')); if (a.loai === 'le') return mo(() => sgFormBan(null, null, 'le')); if (a.loai === 'tang') return mo(() => sgFormTang()); if (a.loai === 'chi') return mo(sgFormChi); if (a.loai === 'kiem') return mo(() => sgFormKiem(r)); if (a.loai === 'ch') return mo(() => sgFormCHMoi(d.ten || ''));
  if (a.loai === 'nhap') {
    const ve = r.chuyen.filter((c) => c.tt === 'gui'), c0 = ve.find((c) => c.ma === a.phu.ma_chuyen); if (c0) return mo(() => sgFormNhan(c0)); if (!ve.length) return mo(() => sgFormNhap(r, []));
    SG_K = { ...a, hoi: 1 }; try { sgHoiChuyen(ve, 'Có chuyến Thanh Hóa đang về', 'Nhận', (c) => mo(() => sgFormNhan(c)), () => mo(() => sgFormNhap(r, ve.map((c) => c.ma))), r); } finally { SG_K = null; } return;
  }
  if (a.phu.viec === 'nop') return mo(() => sgFormNop((r.giu.find((g) => g.id === a.nv) || { tien: 0 }).tien));
  const no = {}; sgNo(r).forEach((p) => { const c = no[p.ch] || (no[p.ch] = { ma: p.ch, ten: p.ten, ds: [] }); c.ds.push(p); }); const c1 = no[a.phu.ma_ch || d.ch]; if (c1) return mo(() => sgFormThu(c1));
  SG_K = { ...a, hoi: 1 }; try { sgHop('Thu tiền của ai?', `${Object.values(no).map((c) => `<button class="ntn" type="button" data-no="${esc(c.ma)}"><span><b>${esc(c.ten)}</b><span class="mut">${c.ds.length} hóa đơn còn nợ</span></span><b>${soVN(sgCong(c.ds, (p) => p.no))}</b></button>`).join('') || '<p class="bad">Không còn ai nợ. Hóa đơn bán của lượt này đã ghi sổ chưa?</p>'}`, 'Xem lại sau'); } finally { SG_K = null; }
  $('#hok').onclick = dongHop; $('#hop').querySelectorAll('[data-no]').forEach((b) => (b.onclick = () => mo(() => sgFormThu(no[b.dataset.no]))));
}
/* ---------- CHI PHÍ PHÁT SINH ---------- */
function sgFormChi() {
  const r = SG_S.r, k = SG_K, d = k.doc || {}, giu = (r.giu.find((g) => g.id === k.nv) || { tien: 0 }).tien; let luon = false;
  sgHop('Chi phí phát sinh', `<label for="sc1">Ngày chi *</label><input class="o" type="date" id="sc1" value="${r.nay}" min="${r.lui}" max="${r.nay}"><label for="sc2">Loại chi *</label><select class="o" id="sc2">${SG_CHI.map((x) => `<option ${x === k.phu.loai_chi ? 'selected' : ''}>${x}</option>`).join('')}</select><label for="sc3">Chi cho việc gì *</label><input class="o" id="sc3" maxlength="200"><label for="sc4">Số tiền (đ) *</label><input class="o" id="sc4" inputmode="numeric"><label for="sc5">Tiền lấy từ đâu *</label><select class="o" id="sc5"><option value="giu">Tiền bán ${esc(k.ai)} đang giữ</option><option value="rieng">${esc(k.ai)} tự bỏ tiền, công ty trả lại</option></select><p class="mut" id="sc6"></p>`, 'Ghi khoản chi');
  sgDien('#sc1', d.ngay >= r.lui ? d.ngay : '', sgNghi(k, 'ngay')); sgDien('#sc3', d.nd || k.gc, sgNghi(k, 'noi_dung')); sgDien('#sc4', d.tong, sgNghi(k, 'tong')); sgOTien($('#sc4')); $('#sc5').value = k.phu.nguon; const g = () => ($('#sc6').textContent = $('#sc5').value === 'giu' ? `${k.ai} đang giữ ${soVN(giu)} đ, khoản này trừ vào số phải nộp.` : 'Nằm ở mục Thu tiền tới khi công ty bấm "Đã trả lại".'); $('#sc5').onchange = g; g(); $('#hop').addEventListener('input', () => (luon = false));
  $('#hok').onclick = async (e) => { const t = ntSo($('#sc4').value), nd = $('#sc3').value.trim(); if (!$('#sc1').value) return sgL('Chọn ngày chi.'); if (nd.length < 3) return sgL('Ghi chi cho việc gì.'); if (!t) return sgL('Nhập số tiền chi.'); const x = await sgGui(e.target, 'sg_chi', { ngay: $('#sc1').value, loai_chi: $('#sc2').value, noi_dung: nd, tien: t, nguon: $('#sc5').value, van_luu: luon ? 1 : '' }, 'Đã ghi khoản chi'); if (x.trung) { luon = true; if ($('#hl')) sgL(x.loi + ' Bấm lần nữa nếu đây là khoản khác.'); } };
}
function sgVeChi(r) {
  const ds = r.chi || [], thang = ds.filter((c) => !c.huy && c.ngay.slice(0, 7) === r.thang), no = ds.filter((c) => !c.huy && c.nguon === 'rieng' && !c.tl);
  return `<div class="panel"><div class="kldau"><h3>Chi phí phát sinh</h3><b>${soVN(sgCong(thang, (c) => c.tien))}</b></div>${no.length ? `<p class="bad">Công ty còn phải trả lại nhân viên ${soVN(sgCong(no, (c) => c.tien))} đ.</p>` : ''}${ds.map((c) => `<button class="ntn${c.huy ? ' sghuy' : ''}" data-ci="${esc(c.ma)}"><span><b>${esc(c.nd)}</b><span class="mut">${ddmmJ(c.ngay)} · ${esc(c.l)} · ${esc(c.ai)}</span></span><span class="ntp"><b>${soVN(c.tien)}</b>${c.huy || c.nguon !== 'rieng' ? '' : `<span class="st ${c.tl ? 's1' : 's2'}">${c.tl ? 'Đã trả lại' : 'Chờ trả lại'}</span>`}</span></button>`).join('') || '<div class="mut">Tháng này chưa có khoản chi nào.</div>'}</div>`;
}
function sgNoiChi(g) {
  g.querySelectorAll('[data-ci]').forEach((b) => (b.onclick = () => {
    const r = SG_S.r, c = r.chi.find((x) => x.ma === b.dataset.ci); hop(`<h3>${esc(c.nd)}</h3><p class="mut">${esc(c.ma)} · ${ddmmJ(c.ngay)} · ${esc(c.ai)}${c.huy ? ' · đã hủy' : ''}</p>${sgLan('Số tiền', soVN(c.tien) + ' đ', esc(c.l))}${sgLan('Tiền từ', c.nguon === 'giu' ? 'Tiền bán đang giữ' : 'Nhân viên tự bỏ', c.tl ? `${esc(c.tb)} trả lại ${sgNgayGio(c.tl)}` : '')}${sgNhatKy(c.nk)}<div class="ntnut">${c.anh.length ? '<button class="btn" id="cia">Xem ảnh</button>' : ''}${!c.huy && c.nguon === 'rieng' && !c.tl && r.q.nhan_tien ? '<button class="btn p" id="cit">Đã trả lại</button>' : ''}${!c.huy && !c.tl && r.duyet ? '<button class="btn" id="cih">Hủy khoản chi</button>' : ''}</div><div class="loi" id="hl" role="alert"></div><div class="hang"><button class="btn" onclick="dongHop()">Đóng</button></div>`);
    if ($('#cia')) $('#cia').onclick = () => sgXemAnh(c.anh); if ($('#cit')) $('#cit').onclick = (e) => { if (confirm(`Công ty đã trả ${c.ai} ${soVN(c.tien)} đ?`)) sgGui(e.target, 'sg_chi_tra', { ma: c.ma }, 'Đã ghi trả lại tiền'); }; if ($('#cih')) $('#cih').onclick = () => sgHoiLy('Hủy khoản chi', `${esc(c.nd)}, ${soVN(c.tien)} đ.`, 'sg_chi_huy', { ma: c.ma }, 'Đã hủy khoản chi');
  }));
}
