/**
 * ĐỐI CHIẾU One với hệ cũ — chạy mỗi sáng 6h (lịch tự cài) + bấm "Chạy lại" ở màn Đối chiếu (chỉ Chủ).
 * CHỈ ĐỌC hệ cũ (đọc Sheet cũ). Kết quả ghi NT8.doi_chieu (sổ mới).
 * 3 nhóm kiểm:
 *  1. Đồng bộ: mỗi bảng chép — có lỗi / trễ không; 10 dòng cuối Sheet cũ đã sang One đúng từng ô chưa.
 *  2. Số dòng theo ngày: bảng có cột "ngày" — số dòng ngày kiểm ở Sheet cũ = ở One.
 *  3. Giao hàng theo người (số cửa hàng, SL giao, SL đổi, doanh thu): tính từ Sheet hóa đơn cũ = tính từ bảng chép One.
 *     (So với số app cũ trả về — ?loai=data_ngay — do bộ kiểm hằng ngày bên máy làm, vì máy chủ One không có quyền gọi URL ngoài.)
 */
var DC_COT = ['lan', 'luc', 'ngay_kiem', 'nhom', 'muc', 'cu', 'moi', 'ket_qua', 'ghi_chu'];

function chayDoiChieu() { return doiChieu_(ngayLui_(1)); }

/** Cài lịch 6h sáng một lần (gọi từ lượt đồng bộ). */
function damBaoLichDoiChieu_() {
  var p = PropertiesService.getScriptProperties(); if (p.getProperty('ONE_DC_LICH') === '1') return;
  var co = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'chayDoiChieu'; });
  if (!co) ScriptApp.newTrigger('chayDoiChieu').timeBased().everyDays(1).atHour(6).nearMinute(30).inTimezone(ONE_TZ_()).create();
  p.setProperty('ONE_DC_LICH', '1');
}

function dcSo_(x) { if (typeof x === 'number') return x; var s = String(x == null ? '' : x).trim(); if (!/^-?[\d.,]+$/.test(s)) return null; var n = soTien_(s); return isFinite(n) ? n : null; }
function dcGiong_(a, b) {
  var x = a == null ? '' : String(a).trim(), y = b == null ? '' : String(b).trim();
  if (x === y) return true;
  var n1 = dcSo_(a), n2 = dcSo_(b); if (n1 != null && n2 != null) return Math.abs(n1 - n2) < 0.01;
  var d1 = ngayISO_(x), d2 = ngayISO_(y); if (d1 && d2 && x.length <= 10 && y.length <= 10) return d1 === d2;
  return x.replace(/\s+/g, ' ') === y.replace(/\s+/g, ' ');
}

function doiChieu_(ngay) {
  var t0 = Date.now(), lan = Utilities.formatDate(new Date(), ONE_TZ_(), 'yyyyMMdd-HHmm'), luc = bayGio_(), ra = [];
  var them = function (nhom, muc, cu, moi, kq, gc) { ra.push({ lan: lan, luc: luc, ngay_kiem: ngay, nhom: nhom, muc: muc, cu: cu, moi: moi, ket_qua: kq, ghi_chu: gc || '' }); };
  var p = PropertiesService.getScriptProperties();
  var log = docBangSheet_('NT8', 'log_dong_bo'), loiCuoi = {};
  log.forEach(function (r) { loiCuoi[r.viec] = r; }); // dòng cuối mỗi việc
  var moc = Utilities.formatDate(new Date(Date.now() - ONE.GAN_DAY_NGAY * 86400000), ONE_TZ_(), 'yyyy-MM-dd');

  DONG_BO.forEach(function (j) {
    var muc = j.dich + ' ← ' + j.tab;
    try {
      var cuoi = Number(p.getProperty('ONE_DB_' + j.ma) || 0), tre = cuoi ? Math.round((Date.now() - cuoi) / 60000) : 99999;
      var lg = loiCuoi[j.ma];
      if (lg && lg.loi) { them('1. Đồng bộ', muc, '', '', '🔴', 'Lần chép cuối lỗi: ' + String(lg.loi).slice(0, 150)); return; }
      if (tre > j.phut * 3 + 20) { them('1. Đồng bộ', muc, '', '', '⚠️', 'Đã ' + tre + ' phút chưa chép (chu kỳ ' + j.phut + ' phút)'); }
      if (j.kieu !== 'guong') { if (tre <= j.phut * 3 + 20) them('1. Đồng bộ', muc, '', '', '✅', 'Chép ' + tre + ' phút trước (kiểu ' + j.kieu + ': chỉ kiểm độ trễ + lỗi)'); return; }
      var sh = soCu_(j.nguon).getSheetByName(j.tab); if (!sh) { them('1. Đồng bộ', muc, '', '', '🔴', 'Không thấy tab cũ'); return; }
      var cuoiDong = sh.getLastRow(), soCot = sh.getLastColumn(); if (cuoiDong < 2) { them('1. Đồng bộ', muc, 0, '', '✅', 'Tab cũ trống'); return; }
      var ten = chuanTieuDe_(sh.getRange(1, 1, 1, soCot).getValues()[0]);
      var bangMoi = j.ganDay ? j.dich + '_gan_day' : j.dich, moi = docBangSheet_(j.so, bangMoi), theoDong = {};
      moi.forEach(function (r) { theoDong[r._dong] = r; });
      // 10 dòng cuối
      var n = Math.min(10, cuoiDong - 1), duoi = sh.getRange(cuoiDong - n + 1, 1, n, soCot).getValues(), thieu = 0, sai = [], xet = 0;
      duoi.forEach(function (row, k) {
        var so = cuoiDong - n + 1 + k, co = row.some(function (x) { return x !== '' && x != null; }); if (!co) return;
        if (j.ganDay) { var iN = ten.indexOf(j.ganDay); var dd = iN >= 0 ? ngayISO_(giaTri_(row[iN])) : ''; if (!dd || dd < moc) return; }
        xet++; var r = theoDong[so]; if (!r) { thieu++; return; }
        ten.forEach(function (c, i) { if (!c) return; var a = giaTri_(row[i]); if (c === j.ganDay) a = ngayISO_(a); if (!dcGiong_(a, r[c])) sai.push('dòng ' + so + ' ' + c + ': "' + String(a).slice(0, 30) + '" ≠ "' + String(r[c]).slice(0, 30) + '"'); });
      });
      var kq = '✅', gc = 'Chép ' + tre + ' phút trước · ' + xet + ' dòng cuối khớp từng ô';
      if (sai.length) { kq = '🔴'; gc = sai.length + ' ô lệch: ' + sai.slice(0, 3).join(' · '); }
      else if (thieu) { kq = tre <= j.phut + 15 ? '⚠️' : '🔴'; gc = thieu + '/' + xet + ' dòng cuối chưa có trên One' + (kq === '⚠️' ? ' (chưa tới lượt chép)' : ''); }
      them('1. Đồng bộ', muc, cuoiDong - 1, moi.length, kq, gc);
      // số dòng của ngày kiểm
      var iNg = ten.indexOf('ngay');
      if (iNg >= 0) {
        var cot = sh.getRange(2, iNg + 1, cuoiDong - 1, 1).getValues(), dc = 0;
        cot.forEach(function (x) { if (ngayISO_(giaTri_(x[0])) === ngay) dc++; });
        var dm = moi.filter(function (r) { return ngayISO_(r.ngay) === ngay; }).length;
        if (dc || dm) them('2. Số dòng ngày ' + nhanNgay_(ngay), muc, dc, dm, dc === dm ? '✅' : '🔴', dc === dm ? '' : 'Lệch ' + (dm - dc) + ' dòng');
      }
    } catch (e) { them('1. Đồng bộ', muc, '', '', '🔴', 'Lỗi khi kiểm: ' + String(e && e.message || e).slice(0, 150)); }
  });

  // 3. Giao hàng theo người: tính từ Sheet hóa đơn CŨ (mọi tab HoaDon*) và từ bảng chép trên One, cùng luật app cũ (tienHD_)
  try {
    var gom = function (ds) { var m = {}; ds.forEach(function (r) {
      if (ngayISO_(r.ngay) !== ngay || !String(r.cua_hang || '').trim()) return;
      var k = bo_dau_(r.nguoi_giao) || '(trống)', o = m[k] = m[k] || { nv: String(r.nguoi_giao || '').trim(), ch: {}, giao: 0, doi: 0, tien: 0 };
      var tt = bo_dau_(r.tinh_trang), sl = soTien_(r.so_luong);
      if (tt.indexOf('giao') >= 0) { o.ch[bo_dau_(r.cua_hang)] = 1; o.giao += sl; }
      if (tt.indexOf('doi') >= 0) o.doi += sl;
      o.tien += tienHD_(r);
    }); return m; };
    var dongCu = [];
    soCu_('VDS').getSheets().forEach(function (sh) {
      if (bo_dau_(sh.getName()).replace(/[^a-z0-9]/g, '').indexOf('hoadon') !== 0 || sh.getLastRow() < 2) return;
      var v = sh.getDataRange().getValues(), h = chuanTieuDe_(v[0]);
      if (h.indexOf('ngay') < 0 || h.indexOf('tinh_trang') < 0) return;
      for (var r = 1; r < v.length; r++) { if (ngayISO_(giaTri_(v[r][h.indexOf('ngay')])) !== ngay) continue; var o = {}; h.forEach(function (c, i) { if (c) o[c] = giaTri_(v[r][i]); }); dongCu.push(o); }
    });
    var mc = gom(dongCu), mm = gom(docBangSheet_('NT3', 'hoa_don_gan_day')), tong = { cu: [0, 0, 0, 0], moi: [0, 0, 0, 0] };
    var vec = function (o) { return o ? [Object.keys(o.ch).length, o.giao, o.doi, Math.round(o.tien)] : [0, 0, 0, 0]; };
    var TEN3 = ['cửa hàng', 'SL giao', 'SL đổi', 'doanh thu'], lechD = function (a, b) { return TEN3.filter(function (t, i) { return Math.abs(a[i] - b[i]) > (i === 3 ? 1000 : 0.01); }); };
    Object.keys(mc).concat(Object.keys(mm).filter(function (k) { return !mc[k]; })).forEach(function (k) {
      var a = vec(mc[k]), b = vec(mm[k]); for (var i = 0; i < 4; i++) { tong.cu[i] += a[i]; tong.moi[i] += b[i]; }
      if (!a.some(Boolean) && !b.some(Boolean)) return;
      var l = lechD(a, b);
      them('3. Giao hàng ' + nhanNgay_(ngay) + ' theo người', (mc[k] || mm[k]).nv || k, a.map(soVN_).join(' · '), b.map(soVN_).join(' · '), l.length ? '🔴' : '✅', l.length ? 'Lệch: ' + l.join(', ') : 'Khớp');
    });
    var lt = lechD(tong.cu, tong.moi);
    them('3. Giao hàng ' + nhanNgay_(ngay) + ' theo người', 'TỔNG', tong.cu.map(soVN_).join(' · '), tong.moi.map(soVN_).join(' · '), lt.length ? '🔴' : '✅', lt.length ? 'Lệch: ' + lt.join(', ') : 'Khớp');
  } catch (e) { them('3. Giao hàng theo người', 'hoa_don', '', '', '⚠️', 'Lỗi khi kiểm: ' + String(e && e.message || e).slice(0, 150)); }

  // 4. Chấm công song song (2 tuần đầu anh chốt 09/12: chấm cả app cũ lẫn One) — ai đã chấm trên One
  try {
    var src = ccNguon_();
    docBang_('NT1', 'nhan_vien').filter(phaiCham_).forEach(function (x) {
      var ls = ccLuot_(x, ngay, ngay, src)[ngay] || [], ok = ls.filter(function (l) { return l.ok; });
      var cu = ok.filter(function (l) { return l.nguon === 'app cũ'; }), mo = ok.filter(function (l) { return l.nguon === 'One'; });
      var ta = function (a) { return a.map(function (l) { return (l.kieu === 'vao' ? 'vào ' : 'ra ') + l.gio; }).join(', '); };
      if (!cu.length && !mo.length) { if (new Date(ngay + 'T00:00:00').getDay() !== 0) them('4. Chấm công song song ' + nhanNgay_(ngay), x.ten_goi || x.ten, '—', '—', '⚠️', 'Không chấm ở cả hai app'); return; }
      var kq = cu.length && mo.length ? '✅' : '⚠️', gc = cu.length && mo.length ? 'Chấm cả hai' : mo.length ? 'Chỉ chấm trên One' : 'Chưa chấm trên One';
      var tuChoi = ls.filter(function (l) { return !l.ok && l.nguon === 'One'; }); if (tuChoi.length) gc += ' · One từ chối ' + tuChoi.length + ' lần: ' + tuChoi[0].canh_bao.slice(0, 80);
      them('4. Chấm công song song ' + nhanNgay_(ngay), x.ten_goi || x.ten, ta(cu) || '—', ta(mo) || '—', kq, gc);
    });
  } catch (e) { them('4. Chấm công song song', 'cham_cong', '', '', '⚠️', 'Lỗi khi kiểm: ' + String(e && e.message || e).slice(0, 150)); }

  // ghi lịch sử (giữ 30 lần gần nhất)
  var cu = docBangSheet_('NT8', 'doi_chieu'), lans = {};
  cu.forEach(function (r) { lans[r.lan] = 1; });
  var giu = Object.keys(lans).sort().slice(-29);
  ghiObj_('NT8', 'doi_chieu', DC_COT, cu.filter(function (r) { return giu.indexOf(String(r.lan)) >= 0; }).concat(ra));
  return dcTom_(ra, Math.round((Date.now() - t0) / 1000));
}

function dcTom_(ra, giay) {
  var dem = { '✅': 0, '⚠️': 0, '🔴': 0 }; ra.forEach(function (r) { dem[r.ket_qua] = (dem[r.ket_qua] || 0) + 1; });
  return { ok: true, lan: ra.length ? ra[0].lan : '', luc: ra.length ? ra[0].luc : '', ngay_kiem: ra.length ? ra[0].ngay_kiem : '', dem: dem, giay: giay || '', muc: ra };
}

/** API: Chủ đọc lần đối chiếu mới nhất, hoặc chạy lại (chay = ngày kiểm, mặc định hôm qua). */
function doiChieuApi_(nv, p) {
  if (nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Chủ xem được.' };
  if (p.chay) return doiChieu_(ngayISO_(p.chay) || ngayLui_(1));
  var cu = docBangSheet_('NT8', 'doi_chieu'); if (!cu.length) return { ok: true, chua: true, muc: [], dem: {} };
  var lan = cu.reduce(function (a, r) { return String(r.lan) > a ? String(r.lan) : a; }, '');
  var lich = {}; cu.forEach(function (r) { var l = String(r.lan); lich[l] = lich[l] || { lan: l, luc: r.luc, ngay_kiem: r.ngay_kiem, do: 0, vang: 0 }; if (r.ket_qua === '🔴') lich[l].do++; if (r.ket_qua === '⚠️') lich[l].vang++; });
  var kq = dcTom_(cu.filter(function (r) { return String(r.lan) === lan; }));
  kq.lich = Object.keys(lich).sort().reverse().slice(0, 14).map(function (k) { return lich[k]; });
  return kq;
}
