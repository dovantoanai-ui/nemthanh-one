/**
 * Đồng bộ Sheet CŨ → 8 sổ MỚI. Sheet cũ CHỈ ĐỌC. Chạy theo lịch 10 phút (caiDat).
 * Mỗi lượt tối đa ~4,5 phút; việc nào chưa tới chu kỳ thì bỏ qua.
 */
var _CT = ''; // chi tiết thời gian của việc vừa chạy (ghi vào log)
var DB_NGAN_SACH_MS = 170000; // không mở việc mới sau 170 giây (giới hạn 1 lượt là 360 giây)

function chayDongBo(epTatCa) {
  var batDau = Date.now(), p = PropertiesService.getScriptProperties();
  var dangChay = p.getProperty('ONE_DB_DANG_CHAY');
  if (dangChay && Date.now() - Number(dangChay) < 6 * 60000) return 'đang có lượt khác chạy';
  p.setProperty('ONE_DB_DANG_CHAY', String(Date.now()));
  try { damBaoLichDoiChieu_(); } catch (e) {}
  try { damBaoLichTinhSan_(); } catch (e) {}
  try { donGuiQuet_(); } catch (e) {} // đơn đặt One chưa sang Sheet Lên đơn máy → gửi lại
  try { ccGuiCuQuet_(); } catch (e) {} // chấm công One chưa sang app cũ → gửi lại
  try { klHen_(); } catch (e) {} // kho lệch: 3 lượt so bù + thông báo mỗi ngày (V-261223-01)
  try { cnHen_(); } catch (e) {} // chốt ngày: sổ kho các ngày cũ trong tháng (V-261223-08)
  try { tlQuet_(); } catch (e) {} // cửa hàng thu luôn mà phiếu ghi nợ → thông báo (V-261225-05)
  try { slBao_(); } catch (e) {} // quản lý sửa phiếu / giá trên app → 1 tin gộp cho kế toán (V-261223-10)
  try { sgBangLam_(); } catch (e) {} // Sheet theo dõi Sài Gòn còn sót thì ghi nốt (V-261225-01)
  try { sgNhac_(); } catch (e) {} // Sài Gòn: nhắc kiểm kho 8h, nhắc chốt ngày 20h (V-261229-SG2)
  try { hdcQuet_(); } catch (e) {} // hóa đơn One chưa lên Sheet cũ → gửi lại (V-261221-03)
  var ketQua = [];
  var log = tabMoi_('NT8', 'log_dong_bo');
  if (log.getLastRow() === 0) log.appendRow(['luc', 'viec', 'nguon_cu', 'dich_moi', 'so_dong', 'giay', 'loi', 'chi_tiet']);
  try {
    var viec = DONG_BO.map(function (j) { return { j: j, cuoi: Number(p.getProperty('ONE_DB_' + j.ma) || 0) }; })
      .filter(function (x) { return epTatCa === true || Date.now() - x.cuoi >= x.j.phut * 60000; })
      .sort(function (a, b) { return a.cuoi - b.cuoi; });
    for (var i = 0; i < viec.length; i++) {
      var j = viec[i].j, uoc = Number(p.getProperty('ONE_DBT_' + j.ma) || 30000) * 1.3;
      if (i > 0 && Date.now() - batDau + uoc > 300000) continue; // không đủ giờ cho việc này → để lượt sau
      if (Date.now() - batDau > DB_NGAN_SACH_MS) break;
      var t0 = Date.now(), n = 0, loi = ''; _CT = '';
      p.setProperty('ONE_DB_' + j.ma, String(Date.now())); // đánh dấu TRƯỚC: lỡ bị cắt thì việc này xuống cuối hàng, không chặn việc khác
      p.setProperty('ONE_DBT_' + j.ma, String(400000));  // nếu bị cắt, lần sau coi như việc rất lâu
      try { n = chayViec_(j); }
      catch (e) { loi = String(e && e.message || e); }
      p.setProperty('ONE_DBT_' + j.ma, String(Date.now() - t0));
      var dongLog = [bayGio_(), j.ma, j.nguon + '!' + j.tab, j.so + '.' + j.dich, n, Math.round((Date.now() - t0) / 1000), loi, _CT];
      log.appendRow(dongLog); SpreadsheetApp.flush(); ketQua.push(dongLog); // ghi ngay từng việc, lượt bị cắt vẫn còn dấu
    }
  } finally {
    p.deleteProperty('ONE_DB_DANG_CHAY');
    if (ketQua.length) { _memoBang = {}; try { homNayDH_(); } catch (e) {} try { _bangNho = {}; gtrDong_(['tien', 'kho', 'anh']); } catch (e) {} } // tính sẵn màn Hôm nay + Cần giải trình; tổng quan + KPI tính ở lịch riêng tinhSanLich (V-261221-08)
    if (log.getLastRow() > 5000) log.deleteRows(2, log.getLastRow() - 4000);
  }
  return ketQua.length + ' việc';
}

function chayViec_(j) {
  if (j.kieu === 'nhan_vien') return dongBoNhanVien_();
  if (j.kieu === 'guong') return dbGuong_(j);
  if (j.kieu === 'thang_dai') return dbThangDai_(j);
  if (j.kieu === 'thang_noi') return dbThangNoi_(j);
  if (j.kieu === 'cua_hang') return dbCuaHang_(j);
  throw new Error('kieu la: ' + j.kieu);
}

/** Tiêu đề cũ → tên cột mới (bỏ cột trống / chú thích dài, đánh số trùng). */
function chuanTieuDe_(h) {
  var dung = {}, ra = [];
  h.forEach(function (x, i) {
    var s = slug_(x);
    if (!s || s.length > 60) { ra.push(null); return; }
    if (dung[s]) { dung[s]++; s = s + '_' + dung[s]; } else dung[s] = 1;
    ra.push(s);
  });
  return ra;
}

function docCu_(j) {
  var sh = soCu_(j.nguon).getSheetByName(j.tab);
  if (!sh) throw new Error('không thấy tab cũ ' + j.tab);
  return sh.getDataRange().getValues();
}

function dbGuong_(j) {
  var t0 = Date.now();
  var v = docCu_(j);
  _CT = 'doc ' + Math.round((Date.now() - t0) / 1000) + 's (' + v.length + 'x' + (v[0] ? v[0].length : 0) + ')';
  t0 = Date.now();
  if (!v.length) return 0;
  var ten = chuanTieuDe_(v[0]);
  var giu = []; ten.forEach(function (t, i) { if (t) giu.push(i); });
  var tieuDe = giu.map(function (i) { return ten[i]; }).concat(['_dong']);
  var dong = [];
  for (var r = 1; r < v.length; r++) {
    var row = v[r], co = false;
    var x = giu.map(function (i) { var g = giaTri_(row[i]); if (g !== '' && g != null) co = true; return g; });
    if (!co) continue;
    x.push(r + 1); dong.push(x);
  }
  var p = PropertiesService.getScriptProperties(), kDu = 'ONE_DB_DU_' + j.ma;
  var n = dong.length;
  var canDu = !j.chiGanDay && (!j.ganDay || Date.now() - Number(p.getProperty(kDu) || 0) > 24 * 3600 * 1000);
  if (canDu) { ghiBang_(j.so, j.dich, tieuDe, dong); if (j.ganDay) p.setProperty(kDu, String(Date.now())); }
  _CT += ', ghi du ' + (canDu ? Math.round((Date.now() - t0) / 1000) + 's' : 'bo qua');
  if (j.ganDay) {
    var iN = tieuDe.indexOf(j.ganDay);
    if (iN >= 0) {
      var moc = Utilities.formatDate(new Date(Date.now() - ONE.GAN_DAY_NGAY * 86400000), ONE_TZ_(), 'yyyy-MM-dd');
      var gan = dong.filter(function (x) { var d = ngayISO_(x[iN]); return d && d >= moc; })
        .map(function (x) { var y = x.slice(); y[iN] = ngayISO_(x[iN]); return y; });
      ghiBang_(j.so, j.dich + '_gan_day', tieuDe, gan);
    }
  }
  return n;
}

/** Tab theo tháng dạng (người × SP × ngày 1..31) → bảng dài. */
function dbThangDai_(j) {
  var ss = soCu_(j.nguon), dong = [];
  var re = new RegExp('^' + j.tab.replace('-', '\\-') + '(\\d{4})-(\\d{2})$');
  ss.getSheets().forEach(function (sh) {
    var m = sh.getName().match(re); if (!m) return;
    var v = sh.getDataRange().getValues(); if (v.length < 2) return;
    var h = v[0].map(function (x) { return String(x).trim(); });
    var iMa = 0, iNv = 1, iSp = 2;
    for (var r = 1; r < v.length; r++) {
      var nv = String(v[r][iNv] || '').trim(), sp = String(v[r][iSp] || '').trim();
      if (!nv && !sp) continue;
      for (var c = 3; c < h.length; c++) {
        var ngay = Number(h[c]); if (!(ngay >= 1 && ngay <= 31)) continue;
        var sl = v[r][c]; if (sl === '' || sl == null || Number(sl) === 0) continue;
        dong.push([m[1] + '-' + m[2] + '-' + ('0' + ngay).slice(-2), String(v[r][iMa] || ''), nv, sp, Number(sl) || sl, sh.getName()]);
      }
    }
  });
  dong.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  return ghiBang_(j.so, j.dich, ['ngay', 'ma_nv', 'nhan_vien', 'san_pham', 'so_luong', '_tab'], dong);
}

/** Nối mọi tab <tiền tố>YYYY-MM cùng tiêu đề. */
function dbThangNoi_(j) {
  var ss = soCu_(j.nguon), dong = [], tieuDe = null;
  var re = new RegExp('^' + j.tab.replace('-', '\\-') + '\\d{4}-\\d{2}$');
  ss.getSheets().filter(function (sh) { return re.test(sh.getName()); })
    .sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; })
    .forEach(function (sh) {
      var v = sh.getDataRange().getValues(); if (!v.length) return;
      var ten = chuanTieuDe_(v[0]);
      if (!tieuDe) tieuDe = ten.filter(String).concat(['_tab']);
      for (var r = 1; r < v.length; r++) {
        var o = {}, co = false;
        ten.forEach(function (t, i) { if (t) { o[t] = giaTri_(v[r][i]); if (o[t] !== '') co = true; } });
        if (!co) continue;
        o._tab = sh.getName();
        dong.push(tieuDe.map(function (t) { return o[t] == null ? '' : o[t]; }));
      }
    });
  if (!tieuDe) return 0;
  return ghiBang_(j.so, j.dich, tieuDe, dong);
}

/** DanhMucSieuThi (mỗi SP 1 cột) → cua_hang + bang_gia (dạng dài). */
function dbCuaHang_(j) {
  var v = docCu_(j);
  var ten = chuanTieuDe_(v[0]);
  var iSpDau = ten.indexOf('nem_chua'), iToa = ten.indexOf('toa_do');
  if (iSpDau < 0 || iToa < 0) throw new Error('DanhMucSieuThi đổi cấu trúc — không thấy cột nem_chua / toa_do');
  var cotCH = [];
  for (var i = 0; i < ten.length; i++) if (ten[i] && (i < iSpDau || i >= iToa)) cotCH.push(i);
  var tieuDe = ['id'].concat(cotCH.map(function (i) { return ten[i]; })).concat(['_dong']);
  var iMa = ten.indexOf('ma_khach_hang'), iTen = ten.indexOf('sieu_thi');
  var ch = [], gia = [], daCo = {};
  for (var r = 1; r < v.length; r++) {
    var tenCH = String(v[r][iTen] || '').trim(); if (!tenCH) continue;
    var ma = String(v[r][iMa] || '').trim();
    var id = 'CH-' + (ma ? slug_(ma).toUpperCase() : slug_(tenCH));
    if (daCo[id]) id = id + '-' + r; daCo[id] = 1;
    ch.push([id].concat(cotCH.map(function (i) { return giaTri_(v[r][i]); })).concat([r + 1]));
    for (var c = iSpDau; c < iToa; c++) {
      var g = v[r][c]; if (g === '' || g == null) continue;
      gia.push([id, tenCH, String(v[0][c]).trim(), g]);
    }
  }
  ghiBang_(j.so, 'bang_gia', ['cua_hang_id', 'cua_hang', 'san_pham', 'gia'], gia);
  return ghiBang_(j.so, j.dich, tieuDe, ch);
}

/** Ghi bảng ánh xạ (tài liệu sống) vào NT8.anh_xa. */
function ghiAnhXa_() {
  ghiBang_('NT8', 'anh_xa', ['viec', 'sheet_cu', 'tab_cu', 'so_moi', 'tab_moi', 'kieu', 'chu_ky_phut'],
    DONG_BO.map(function (j) { return [j.ma, j.nguon, j.tab, j.so, j.dich, j.kieu, j.phut]; }));
}

/**
 * CÀI ĐẶT — anh chạy 1 LẦN trong trình sửa Apps Script (Chạy → caiDat), bấm Cho phép quyền.
 * Tạo lịch đồng bộ 10 phút, gieo phòng ban, chép nhân viên, in MÃ KHỞI TẠO ở Nhật ký thực thi.
 */
function caiDat() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'chayDongBo') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('chayDongBo').timeBased().everyMinutes(10).create();
  docPB_(); ghiAnhXa_(); dongBoNhanVien_(); khoaKy_();
  taoMaKhoiTao();
  Logger.log('Xong cài đặt. Lần đồng bộ đầy đủ đầu tiên sẽ tự chạy trong 10 phút.');
}
