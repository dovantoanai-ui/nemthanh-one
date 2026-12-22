/* Màn "đã chuyển sang NemThanh One" cho app giao hàng / sale / điều hành cũ (V-261222-06 đợt 4).
 * ĐÃ GẮN 22/12/2026. Cách gắn: chép sang nemthanh-hub/apps/ và thêm <script src="da-chuyen.js"></script> trước </body> của 3 trang.
 * Chỉ che giao diện: không xóa dữ liệu, không chặn script của app cũ (việc gửi nền vẫn chạy).
 * Còn dữ liệu chưa gửi trong máy thì cho vào app cũ để gửi. Quản lý cần xem app cũ: thêm ?cu=1 vào địa chỉ. */
(function () {
  if (/[?&]cu=1\b/.test(location.search)) return;
  var MOI = 'https://dovantoanai-ui.github.io/nemthanh-one/';
  function doc(k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function chuaGui() {
    var n = { 'hóa đơn': 0, 'đơn đặt': 0, 'chấm công': 0, 'ghé thăm': 0, 'báo tồn': 0 };
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (/^gh_inv_\d/.test(k)) n['hóa đơn'] += doc(k).length;
      else if (/^sale_invs_/.test(k)) n['hóa đơn'] += doc(k).filter(function (x) { return x && !x.synced; }).length;
    }
    n['đơn đặt'] = doc('gh_ld_cho').length;
    n['chấm công'] = doc('gh_cc_cho').length;
    n['ghé thăm'] = doc('gh_gt_cho').length;
    n['báo tồn'] = doc('gh_tk_queue').length;
    return Object.keys(n).filter(function (k) { return n[k] > 0; }).map(function (k) { return n[k] + ' ' + k; });
  }
  function che() {
    var con = chuaGui(), o = document.createElement('div');
    o.id = 'dachuyen';
    o.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;background:#f4f7f5;color:#1c2b22;display:flex;align-items:center;justify-content:center;padding:24px;font:16px/1.5 system-ui,sans-serif;text-align:center;overflow:auto');
    o.innerHTML = '<div style="max-width:360px"><h2 style="margin:0 0 8px">App này đã chuyển sang NemThanh One</h2>' +
      '<p>Từ nay làm việc trên app mới. Đăng nhập bằng tên của bạn và mã PIN quản lý gửi.</p>' +
      '<a href="' + MOI + '" style="display:block;background:#1e7a46;color:#fff;border-radius:10px;padding:16px;font-weight:700;text-decoration:none">Mở NemThanh One</a>' +
      (con.length ? '<div style="margin-top:20px;padding:12px;border:1px solid #e0a800;border-radius:10px"><p style="margin:0 0 8px">Máy này còn <b>' + con.join(', ') + '</b> chưa gửi.</p>' +
        '<button id="dcgui" style="border:0;border-radius:8px;padding:12px 16px;font:inherit;font-weight:700;background:#ffe9a8">Vào app cũ để gửi nốt</button></div>' : '') + '</div>';
    document.body.appendChild(o);
    var b = document.getElementById('dcgui');
    if (b) b.onclick = function () { o.remove(); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', che); else che();
})();
