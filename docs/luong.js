/* NemThanh One — mục "Lương" (V-261209-04). Ai đăng nhập thì thấy cuống lương CỦA NGƯỜI ĐÓ: mỗi tháng 1 link Drive; app không hiện số tiền.
   Hỏi máy chủ mỗi lần mở mục (không lưu link vào localStorage / cache). Chủ có thêm ô chọn xem người khác. Dùng $, esc, api, S của app.js. */
(function () {
  'use strict';
  const nhanThang = (t) => `Tháng ${t.slice(5, 7)}/${t.slice(0, 4)}`;
  const linkOk = (l) => /^https:\/\/(drive|docs)\.google\.com\//i.test(String(l || ''));

  async function manLuong(body, xem) {
    body.innerHTML = '<div class="tai">Đang tải…</div>';
    const r = await api('luong_cua_toi', xem ? { xem_nv_id: xem } : {});
    if (!body.isConnected) return; // đã chuyển sang mục khác
    if (!r.ok) {
      body.innerHTML = `<div class="panel bad">${esc(r.loi || 'Lỗi')}</div><div class="hang"><button class="btn" id="lg-lai" type="button">Thử lại</button></div>`;
      $('#lg-lai', body).onclick = () => manLuong(body);
      return;
    }
    let ai = '';
    if (Array.isArray(r.ds_nguoi)) { // chỉ Chủ: chọn xem người khác
      const toi = { nv_id: S.toi.id, ten: (S.toi.ten_goi || 'Tôi') + ' (tôi)' };
      const dsAi = [toi].concat(r.ds_nguoi.filter((x) => x.nv_id !== S.toi.id));
      ai = `<label for="lg-ai">Xem lương của</label><select id="lg-ai" class="o">${dsAi.map((x) => `<option value="${esc(x.nv_id)}"${x.nv_id === r.nguoi.nv_id ? ' selected' : ''}>${esc(x.ten)}</option>`).join('')}</select>`;
    }
    const dong = (r.thang || []).filter((t) => linkOk(t.link)).map((t) => `<div class="panel lg-th"><b>${esc(nhanThang(t.thang))}</b>
      <a class="btn p lg-mo" href="${esc(t.link)}" target="_blank" rel="noopener noreferrer">Mở cuống lương</a></div>`).join('');
    body.innerHTML = `<h2 class="t">Cuống lương · ${esc(r.nguoi.ten)}</h2>
      <p class="mut">Bấm “Mở cuống lương” để mở file PDF trên Drive ở tab mới. App không hiện số tiền.</p>
      ${ai}${dong || '<div class="panel trong">Chưa có cuống lương nào.</div>'}`;
    const sel = $('#lg-ai', body); if (sel) sel.onchange = () => manLuong(body, sel.value === S.toi.id ? '' : sel.value);
  }

  window.manLuong = manLuong;
})();
