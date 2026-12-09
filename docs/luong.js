/* NemThanh One — mục "Lương" (V-261209-04). Cuống lương = link Drive, chỉ hiện SAU KHI nhập đúng PIN; app không hiện số tiền.
   Không lưu PIN / link vào localStorage, sessionStorage hay cache; ô PIN xóa ngay sau khi gửi;
   dữ liệu trên màn tự xóa sau 5 phút không dùng hoặc khi rời màn. Dùng $, esc, api, S, manDangNhap của app.js. */
(function () {
  'use strict';
  const HET_GIO_MS = 300000;
  let goc = null, hen = null, dongHo = null, ds = [], nvChon = '', nvXin = '', pinChu = '', kqCuoi = null;

  const nhanThang = (t) => `Tháng ${t.slice(5, 7)}/${t.slice(0, 4)}`;
  const linkOk = (l) => /^https:\/\/(drive|docs)\.google\.com\//i.test(String(l || ''));

  /* Xóa mọi thứ nhạy cảm trong bộ nhớ (PIN của Chủ giữ để đổi người xem, chỉ trong biến này) + dừng hẹn giờ không dùng. */
  function quen() { clearTimeout(hen); hen = null; pinChu = ''; nvXin = ''; kqCuoi = null; }
  /* Rời màn: xóa hết, bỏ luôn việc canh màn. */
  function don() { quen(); clearInterval(dongHo); dongHo = null; goc = null; }
  function hetGio() { if (goc) veForm('Đã xóa khỏi màn hình vì 5 phút không dùng. Nhập lại PIN để xem tiếp.'); }
  function datHen() { if (hen) { clearTimeout(hen); hen = setTimeout(hetGio, HET_GIO_MS); } }

  async function manLuong(body) {
    don();
    const g = (goc = document.createElement('div'));
    body.innerHTML = ''; body.appendChild(g);
    nvChon = (S.toi && S.toi.id) || localStorage.getItem('one_nv') || '';
    dongHo = setInterval(() => { if (goc && !goc.isConnected) don(); }, 1000); // thấy màn bị thay (đổi mục, thoát) → xóa
    ['pointerdown', 'keydown', 'input'].forEach((ev) => g.addEventListener(ev, datHen));
    g.innerHTML = '<div class="tai">Đang tải danh sách…</div>';
    const r = await api('ds_dang_nhap'); // danh sách tên công khai có sẵn
    if (g !== goc) return;
    if (!r.ok) { g.innerHTML = `<div class="panel bad">${esc(r.loi)}</div><button class="btn" id="lg-lai" type="button">Thử lại</button>`; $('#lg-lai', g).onclick = () => manLuong(body); return; }
    ds = r.ds || [];
    veForm('');
  }

  function veForm(tb) {
    const g = goc; if (!g) return;
    quen();
    g.innerHTML = `<h2 class="t">Xem lương</h2>
      <p class="mut">Chọn tên và nhập PIN (cùng PIN đăng nhập NemThanh One). Cuống lương mở bằng link Drive; app không hiện số tiền.</p>
      <div class="panel lg-form"><label for="lg-nv">Tên</label>
        <select id="lg-nv" class="o"><option value="">— chọn —</option>${ds.map((x) => `<option value="${esc(x.id)}"${x.id === nvChon ? ' selected' : ''}>${esc(x.ten)}</option>`).join('')}</select>
        <label for="lg-pin">PIN</label>
        <input id="lg-pin" class="o" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off">
        <button class="cta" id="lg-xem" type="button">Xem</button><div class="loi" id="lg-loi">${esc(tb || '')}</div></div>`;
    $('#lg-xem', g).onclick = gui;
    $('#lg-pin', g).onkeydown = (e) => { if (e.key === 'Enter') gui(); };
  }

  async function gui() {
    const g = goc; if (!g) return;
    const nv = $('#lg-nv', g).value, o = $('#lg-pin', g), pin = o.value.trim(), loi = $('#lg-loi', g), nut = $('#lg-xem', g);
    if (!nv) { loi.textContent = 'Chọn tên trước.'; return; }
    if (!/^\d{4,6}$/.test(pin)) { loi.textContent = 'PIN gồm 4–6 chữ số.'; return; }
    const x = ds.find((d) => d.id === nv);
    if (x && !x.co_pin) { loi.textContent = 'Chưa có PIN. Nhờ anh Toàn đặt PIN ở Danh mục.'; return; }
    o.value = ''; nut.disabled = true; loi.textContent = ''; nvChon = nv; // xóa ô PIN ngay sau khi gửi
    const r = await api('luong_xem', { token: '', nv_id: nv, pin }); // token rỗng: không cần (và không gửi) phiên đăng nhập
    if (g !== goc) return;
    if (!r.ok) {
      nut.disabled = false;
      loi.textContent = (r.loi || 'Lỗi') + (r.con_lai > 0 && r.con_lai <= 2 ? ` Còn ${r.con_lai} lần thử.` : '');
      return;
    }
    nvXin = nv; pinChu = Array.isArray(r.ds_nguoi) ? pin : ''; // chỉ Chủ: giữ PIN trong biến (không đâu khác) để đổi người xem khỏi gõ lại
    veKetQua(r);
  }

  function veKetQua(r, tb) {
    const g = goc; if (!g) return;
    kqCuoi = r; // kết quả đang hiện (để quay lại khi Chủ chọn người không xem được)
    const chu = Array.isArray(r.ds_nguoi);
    let ai = '';
    if (chu) {
      const toi = { nv_id: nvXin, ten: ((ds.find((d) => d.id === nvXin) || {}).ten || 'Tôi') + ' (tôi)' };
      const dsAi = [toi].concat(r.ds_nguoi.filter((x) => x.nv_id !== nvXin));
      ai = `<label for="lg-ai">Xem lương của</label><select id="lg-ai" class="o">${dsAi.map((x) => `<option value="${esc(x.nv_id)}"${x.nv_id === r.nguoi.nv_id ? ' selected' : ''}>${esc(x.ten)}</option>`).join('')}</select>`;
    }
    const dong = (r.thang || []).filter((t) => linkOk(t.link)).map((t) => `<div class="panel lg-th"><b>${esc(nhanThang(t.thang))}</b>
      <a class="btn p lg-mo" href="${esc(t.link)}" target="_blank" rel="noopener noreferrer">Mở cuống lương</a></div>`).join('');
    g.innerHTML = `<h2 class="t">Cuống lương · ${esc(r.nguoi.ten)}</h2>
      <p class="mut">Bấm “Mở cuống lương” để mở file trên Drive ở tab mới. App không lưu link và tự xóa khỏi màn hình sau 5 phút không dùng.</p>
      ${ai}${tb ? `<div class="loi">${esc(tb)}</div>` : ''}${dong || '<div class="panel trong">Chưa có cuống lương nào.</div>'}
      <div class="hang"><button class="btn" id="lg-xong" type="button">Xong — xóa khỏi màn hình</button></div>`;
    $('#lg-xong', g).onclick = () => veForm('');
    const sel = $('#lg-ai', g); if (sel) sel.onchange = () => doiNguoi(sel.value);
    clearTimeout(hen); hen = setTimeout(hetGio, HET_GIO_MS);
  }

  /* Chủ đổi người xem: gửi lại PIN đã giữ trong biến (backend vẫn kiểm PIN + vai mỗi lần). */
  async function doiNguoi(xem) {
    const g = goc; if (!g) return;
    if (!pinChu) return veForm('Nhập lại PIN để xem tiếp.');
    g.querySelectorAll('select,button').forEach((b) => (b.disabled = true));
    const r = await api('luong_xem', { token: '', nv_id: nvXin, pin: pinChu, ...(xem && xem !== nvXin ? { xem_nv_id: xem } : {}) });
    if (g !== goc) return;
    if (!r.ok) {
      if (r.khong_thay && kqCuoi) return veKetQua(kqCuoi, r.loi); // không thấy người này: báo tại chỗ, giữ màn + PIN (không đá ra form)
      return veForm(r.loi || 'Lỗi');
    }
    veKetQua(r);
  }

  /* Lối vào ở màn đăng nhập (không cần đăng nhập cả One). */
  function moLuongDangNhap() {
    don();
    $('#app').innerHTML = `<div class="lg-trang"><div class="lg-dau"><div class="logo"><i>NT</i>NemThanh One</div><span class="sp"></span>
      <button class="btn" id="lg-ve" type="button">← Đăng nhập</button></div><div class="lg-than" id="lg-than"></div></div>`;
    $('#lg-ve').onclick = () => { don(); manDangNhap(); };
    manLuong($('#lg-than'));
  }

  window.manLuong = manLuong;
  window.moLuongDangNhap = moLuongDangNhap;
})();
