/**
 * KPI CỦA TÔI (anh giao 15/12/2026): mỗi người thấy KPI của mình + 1 chỉ tiêu TRỌNG TÂM.
 *  - Sale (Kinh doanh): trọng tâm = doanh số mở mới M0 thuần ≥ 25 tr/tháng (KPI_Thang cột doanh_so_mo_moi nếu có, không thì MOC_MO_MOI).
 *  - Giao vận: trọng tâm = bình quân ≥ 27 cửa hàng giao / ngày làm (VH.CT_GIAO).
 *  - Khác (kho, kế toán, quản lý): trọng tâm = % việc giao xong đúng hạn (Báo cáo).
 * Chỉ tiêu phụ lấy từ KPI_Thang (hệ cũ, chỉ đọc) đúng tháng đang xem — tháng chưa có chỉ tiêu thì ghi "chưa đặt", không bịa.
 */
function kpiToi_(nv, p) {
  var q = bcNguoi_(nv, p.nv_id); if (!q.ok) return q;
  return demBoc_('kpi|' + q.ng.id + '|' + (p.thang || ''), 1800, function () { return kpiToiTinh_(q.ng, p); });
}
function kpiToiTinh_(ng, p) {
  var thang = /^\d{4}-\d{2}$/.test(p.thang || '') ? p.thang : homNay_().slice(0, 7), nay = homNay_();
  var tu = thang + '-01', den = Utilities.formatDate(new Date(+thang.slice(0, 4), +thang.slice(5, 7), 0), ONE_TZ_(), 'yyyy-MM-dd'); if (den > nay) den = nay;
  var kieu = kieuNV_(ng.chuc_vu); if (ng.vai === 'chu' || ng.vai === 'ql') kieu = 'ql';
  var kpi = docBang_('NT2', 'kpi_thang').filter(function (r) { return String(r.thang).slice(0, 7) === thang && !r.sp_nhom && khopNguoi_(r.ten, ng); });
  var ct = function (cot, cap) { var r = kpi.filter(function (x) { return x[cot] && (!cap || cap.test(bo_dau_(x.cap))); })[0]; return r ? soTien_(r[cot]) : null; };
  var ngayLam = []; for (var d = tu; d <= den; d = ngayCong_(d, 1)) if (new Date(d + 'T00:00:00Z').getUTCDay() !== 0) ngayLam.push(d);
  var chiSo = [], tam = null;
  var hd = docBang_('NT3', 'hoa_don_gan_day').filter(function (r) { var d = ngayISO_(r.ngay); return d >= tu && d <= den; });
  if (kieu === 'sale') {
    var mm = dsMoMoi_(thang, ng), m0 = mm.the[0].v, mocMM = ct('doanh_so_mo_moi', /sale/) || MOC_MO_MOI;
    tam = { ten: 'Doanh số mở mới (M0 thuần)', dat: m0, mt: mocMM, k: 'tien', gc: mm.the[1].v + ' đợt mở mã · ' + mm.the[2].v + ' cửa hàng có mã mới' };
    var chToi = {}; docBang_('NT1', 'cua_hang').forEach(function (c) { if (khopNguoi_(c.nv_quan_ly, ng)) chToi[bo_dau_(c.sieu_thi)] = 1; });
    var mine = hd.filter(function (r) { return khopNguoi_(r.nv_quan_ly, ng) || chToi[bo_dau_(r.cua_hang)]; });
    var tien = 0, chGiao = {}, slG = 0, slD = 0;
    mine.forEach(function (r) { tien += tienHD_(r); if (r.tinh_trang === 'Giao') { chGiao[r.cua_hang] = 1; slG += so_(r.so_luong); } if (r.tinh_trang === 'Doi') slD += so_(r.so_luong); });
    var ghe = docBang_('NT2', 'ghe_tham').concat(docBangSheet_('NT2', 'ghe_tham_one')).filter(function (r) { var d = ngayISO_(r.ngay); return d >= tu && d <= den && (khopNguoi_(r.sale, ng) || khopNguoi_(r.nguoi_tao, ng)); }).length;
    chiSo.push({ ten: 'Doanh số khu vực (tiền hàng giao các cửa hàng mình quản lý)', dat: tien, mt: ct('doanh_so', /sale/), k: 'tien' });
    chiSo.push({ ten: 'Cửa hàng có giao trong tháng', dat: Object.keys(chGiao).length, mt: ct('so_ch_co_giao', /sale/) });
    chiSo.push({ ten: 'Lượt ghé thăm cửa hàng (chỉ tiêu ' + VH.CT_SALE + ' điểm/ngày)', dat: ghe, mt: VH.CT_SALE * ngayLam.length });
    chiSo.push({ ten: 'Tỉ lệ đổi / giao (càng thấp càng tốt)', dat: slG ? Math.round(slD * 1000 / slG) / 10 : 0, mt: ct('ty_le_doi_toi_da', /sale/), k: 'pt', nguoc: true });
  } else if (kieu === 'giao') {
    var ngayCH = {}, tienG = 0;
    hd.forEach(function (r) { if (!khopNguoi_(r.nguoi_giao, ng)) return; tienG += tienHD_(r); if (r.tinh_trang === 'Giao') { var d = ngayISO_(r.ngay); (ngayCH[d] = ngayCH[d] || {})[bo_dau_(r.cua_hang)] = 1; } });
    var soNgay = Object.keys(ngayCH).length, tongCH = Object.keys(ngayCH).reduce(function (a, d) { return a + Object.keys(ngayCH[d]).length; }, 0);
    var dat27 = Object.keys(ngayCH).filter(function (d) { return Object.keys(ngayCH[d]).length >= VH.CT_GIAO; }).length;
    tam = { ten: 'Cửa hàng giao bình quân / ngày đi giao', dat: soNgay ? Math.round(tongCH * 10 / soNgay) / 10 : 0, mt: VH.CT_GIAO, gc: dat27 + '/' + soNgay + ' ngày đạt ≥ ' + VH.CT_GIAO + ' cửa hàng' };
    chiSo.push({ ten: 'Doanh số giao trong tháng', dat: tienG, mt: ct('doanh_so', /giao/), k: 'tien' });
    var loiMo = docBang_('NT3', 'loi_hoa_don').filter(function (r) { return khopNguoi_(r.nv, ng) && !/da sua|xong/.test(bo_dau_(r.trang_thai)); }).length;
    chiSo.push({ ten: 'Lỗi hóa đơn chưa sửa (càng ít càng tốt)', dat: loiMo, mt: 0, nguoc: true });
  } else {
    var b = bcTong_({ vai: 'chu' }, { thang: thang }).dong.filter(function (x) { return x.id === ng.id; })[0] || {};
    tam = { ten: 'Việc được giao xong đúng hạn', dat: b.dung_han || 0, mt: b.viec || 0, gc: (b.tre || 0) + ' việc đang trễ hạn · kế hoạch đạt ' + (b.kh_dat || 0) + '/' + (b.kh || 0) };
    chiSo.push({ ten: 'Ngày nộp báo cáo cuối ngày', dat: b.nop || 0, mt: b.ngay_lam || 0 });
  }
  if (phaiCham_(ng)) {
    var cg = ccCongNguoi_(ng, thang, ccNguon_()).tong;
    chiSo.push({ ten: 'Ngày công (tới hôm nay)', dat: cg.cong, mt: ct('so_cong') || ngayLam.length });
    chiSo.push({ ten: 'Đi muộn (càng ít càng tốt)', dat: cg.muon, mt: 0, nguoc: true });
  }
  [tam].concat(chiSo).forEach(function (x) { if (!x) return; x.pt = x.mt ? Math.round((x.nguoc ? (x.dat <= x.mt ? 100 : x.mt * 100 / x.dat) : x.dat * 100 / x.mt)) : null; });
  return { ok: true, thang: thang, nguoi: { id: ng.id, ten: ng.ten || ng.ten_goi, chuc_vu: ng.chuc_vu }, kieu: kieu, trong_tam: tam, chi_so: chiSo, ngay_lam: ngayLam.length,
    gc: 'Chỉ tiêu lấy từ tab KPI_Thang (hệ cũ) đúng tháng; ô "chưa đặt" = tháng này chưa có chỉ tiêu. Mở mới theo Dot_mo_ma (M0 thuần, không trừ đổi). Số tính tới hôm nay.' };
}
