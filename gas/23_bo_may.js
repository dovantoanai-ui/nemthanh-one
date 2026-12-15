/**
 * Báo cáo AI — bảng "Tổng quan bộ máy" (54 agent) đọc THẲNG từ Sheet của agent-ceo (chỉ đọc, không chép).
 * Chỉ tài khoản Chủ: route nằm sau chốt chặn vai 'chu' ở 09_web.js + kiểm lại ở đây. V-261215-02.
 */
function boMay_(nv, p) {
  if (!nv || nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Chủ xem được.' };
  var khoa = 'bomay|v1';
  if (!p.lam_moi) { var dem = demLay_(khoa); if (dem) return dem; }
  var ss = SpreadsheetApp.openById(ONE.BO_MAY.id);
  var sh = ss.getSheets().filter(function (s) { return s.getSheetId() === ONE.BO_MAY.tab_id; })[0] || ss.getSheetByName(ONE.BO_MAY.tab);
  if (!sh) return { ok: false, loi: 'Không thấy tab "' + ONE.BO_MAY.tab + '".' };
  var n = sh.getLastRow(); if (n < 3) return { ok: false, loi: 'Bảng trống.' };
  var v = sh.getRange(1, 1, n, 7).getDisplayValues();
  var TT = ['✅', '🟡', '⚠️', '🔴', '💤', '⏸️'];
  var dong = v.slice(3).filter(function (r) { return String(r[1]).trim(); }).map(function (r) {
    var tt = String(r[3]).trim(), ma = TT.filter(function (t) { return tt.indexOf(t) === 0 || tt.indexOf(t.replace('\uFE0F', '')) === 0; })[0] || '';
    var link = String(r[5]).trim();
    return { pb: String(r[0]).trim(), agent: String(r[1]).trim(), lam: r[2], tt: tt, ma_tt: ma, kq: r[4], link: /^https?:\/\//.test(link) ? link : '', link_chu: /^https?:\/\//.test(link) ? '' : link, nk: r[6] };
  });
  var kq = { ok: true, tieu_de: v[0][0], chu_thich: v[1][0], cot: v[2], dong: dong, url: ss.getUrl() + '#gid=' + sh.getSheetId(), doc_luc: bayGio_() };
  demGhi_(khoa, kq, 600);
  return kq;
}
