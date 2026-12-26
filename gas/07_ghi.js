/**
 * GHI dữ liệu nhập trên One — CHỈ vào bảng riêng "<...>_one" trong sổ mới (bảng đồng bộ từ hệ cũ bị ghi đè mỗi lượt nên không ghi vào đó).
 * Không ghi Sheet cũ. Mỗi lần ghi/sửa: khóa, kiểm quyền + dữ liệu, ghi nhật ký NT8.
 */
var GHI = {
  viec_one: { so: 'NT7', tab: 'viec_one', pb: ['dieu-hanh'], vai: ['chu', 'ql'], tienTo: 'VO',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'khoi', 'bo_phan', 'nguoi_nhan', 'viec', 'bat_dau', 'han', 'trang_thai', 'uu_tien', 'nguon', 'ghi_chu', 'sua_luc', 'sua_boi', 'nhan_luc', 'xong_luc', 'tep_ten', 'tep_id', 'tep_mime', 'bao_cao'],
    nhap: { viec: 'chu', nguoi_nhan: 'chu', khoi: ['Sản xuất', 'Vận hành', 'Kinh doanh', 'Khác'], bat_dau: 'ngay?', han: 'ngay', uu_tien: ['Thường', 'Gấp'], ghi_chu: 'chu?', bo_phan: 'chu?', bao_cao: ['', 'Không', 'Hằng ngày', 'Hằng tuần'] },
    sua: { trang_thai: ['Chờ nhận', 'Đang làm', 'Xin gia hạn', 'Chờ duyệt', 'Hoàn thành', 'Đã hủy'], bat_dau: 'ngay?', han: 'ngay', ghi_chu: 'chu?', nguoi_nhan: 'chu', bao_cao: ['Không', 'Hằng ngày', 'Hằng tuần'] },
    choNguoiNhan: ['trang_thai', 'ghi_chu'], // người nhận (mọi phòng) đổi được trạng thái + ghi chú việc của mình
    kiemSua: function (nv, cu, moi) { return viecKiemSua_(nv, cu, moi); }, // quyền theo người giao việc (25_viec.js, V-261216-10)
    mac_dinh: { trang_thai: 'Chờ nhận', nguon: 'one', uu_tien: 'Thường', khoi: 'Khác', bao_cao: 'Không' } },
  quyet_de_xuat: { so: 'NT7', tab: 'quyet_de_xuat_one', pb: ['dieu-hanh'], vai: ['chu'], tienTo: 'QD',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'de_xuat_ma', 'quyet', 'ghi_chu'],
    nhap: { de_xuat_ma: 'chu', quyet: ['Duyệt', 'Bỏ', 'Để sau', 'Hoàn thành'], ghi_chu: 'chu?' } },
  // Đề xuất gửi trên One: QL gửi → anh quyết → QL báo xong → anh xác nhận hoàn thành
  de_xuat_one: { so: 'NT7', tab: 'de_xuat_one', pb: ['dieu-hanh'], vai: ['chu', 'ql'], tienTo: 'DX',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'noi_dung', 'ly_do', 'can_gi', 'han_mong_muon', 'trang_thai', 'ghi_chu_anh', 'sua_luc', 'sua_boi'],
    nhap: { noi_dung: 'chu', ly_do: 'chu?', can_gi: 'chu?', han_mong_muon: 'ngay?' },
    sua: { trang_thai: ['Chờ quyết', 'Duyệt', 'Bỏ', 'Để sau', 'Báo xong', 'Hoàn thành'], ghi_chu_anh: 'chu?' },
    kiemSua: function (nv, cu, moi) {
      if (nv.vai === 'chu') return '';
      if (moi.ghi_chu_anh != null) return 'Chỉ anh ghi chú quyết.';
      if (moi.trang_thai && moi.trang_thai !== 'Báo xong') return 'Chỉ anh quyết đề xuất.';
      if (moi.trang_thai === 'Báo xong' && cu.trang_thai !== 'Duyệt') return 'Chỉ báo xong đề xuất đã duyệt.';
      return '';
    }, mac_dinh: { trang_thai: 'Chờ quyết' } },
  nhan_xet_one: { so: 'NT7', tab: 'nhan_xet_one', pb: ['dieu-hanh'], vai: ['chu', 'ql'], tienTo: 'NX',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ma_goc', 'noi_dung'], nhap: { ma_goc: 'chu', noi_dung: 'chu' } },
  // Sổ ngày riêng từng người (chỉ chính mình đọc / sửa)
  so_ngay_one: { so: 'NT7', tab: 'so_ngay_one', pb: TAT_CA_PB, vai: ['chu', 'ql', 'nv'], tienTo: 'SN', rieng: true,
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'nhom', 'viec', 'ke_hoach_ma', 'xong', 'xong_luc', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { ngay: 'ngay', nhom: 'chu?', viec: 'chu', ke_hoach_ma: 'chu?' },
    sua: { xong: ['', '1'], xong_luc: 'chu?', viec: 'chu', nhom: 'chu?', ngay: 'ngay', trang_thai: ['Hiệu lực', 'Đã xóa'] }, mac_dinh: { trang_thai: 'Hiệu lực' } },
  cuoi_ngay_one: { so: 'NT7', tab: 'cuoi_ngay_one', pb: TAT_CA_PB, vai: ['chu', 'ql', 'nv'], tienTo: 'CN', rieng: true, khongTrung: true,
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'tam_trang', 'nang_luong', 'ngu_gio', 'ghi_chu'],
    nhap: { ngay: 'ngay', tam_trang: 'chu?', nang_luong: 'chu?', ngu_gio: 'chu?', ghi_chu: 'chu?' } },
  ke_hoach_one: { so: 'NT7', tab: 'ke_hoach_one', pb: TAT_CA_PB, vai: ['chu', 'ql', 'nv'], tienTo: 'KH', rieng: true,
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ky', 'ky_gia_tri', 'muc_tieu', 'chi_so_do', 'trang_thai', 'ghi_chu', 'sua_luc', 'sua_boi'],
    nhap: { ky: ['Tháng', 'Tuần'], ky_gia_tri: 'chu', muc_tieu: 'chu', chi_so_do: 'chu?' },
    sua: { trang_thai: ['Đang làm', 'Đạt', 'Không đạt', 'Bỏ'], muc_tieu: 'chu', ghi_chu: 'chu?' }, mac_dinh: { trang_thai: 'Đang làm' } },
  phieu_kho_one: { so: 'NT4', tab: 'phieu_kho_one', pb: ['kho'], vai: ['chu', 'ql', 'nv'], tienTo: 'PK',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'kho', 'ngay', 'loai', 'san_pham', 'so_luong', 'nguoi_lien_quan', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { kho: ['Hà Nội', 'Thanh Hóa'], ngay: 'ngay', loai: ['Nhập kho', 'Xuất giao', 'Nhận về', 'Gửi Hà Nội', 'Bán lẻ', 'Tặng', 'Hủy'],
            san_pham: 'sp', so_luong: 'so', nguoi_lien_quan: 'chu?', ghi_chu: 'chu?' },
    sua: { trang_thai: ['Hiệu lực', 'Đã hủy'], ghi_chu: 'chu?' },
    mac_dinh: { trang_thai: 'Hiệu lực' } },

  // ===== KẾ TOÁN 🔒 =====
  so_quy_one: { so: 'NT5', tab: 'so_quy_one', pb: ['ke-toan'], vai: ['chu', 'ql', 'nv'], tienTo: 'SQ',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'quy', 'loai', 'so_tien', 'noi_dung', 'doi_tuong', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { ngay: 'ngay', quy: ['Tiền mặt HN', 'Tiền mặt TH', 'Ngân hàng'], loai: ['Thu', 'Chi'], so_tien: 'tien', noi_dung: 'chu', doi_tuong: 'chu?', ghi_chu: 'chu?' },
    sua: { trang_thai: ['Hiệu lực', 'Đã hủy'], ghi_chu: 'chu?' }, mac_dinh: { trang_thai: 'Hiệu lực' } },
  thu_tien_ch_one: { so: 'NT5', tab: 'thu_tien_ch_one', pb: ['ke-toan', 'giao-van', 'kinh-doanh'], vai: ['chu', 'ql', 'nv'], tienTo: 'TT',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'cua_hang', 'so_tien', 'hinh_thuc', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { ngay: 'ngay', cua_hang: 'ch', so_tien: 'tien', hinh_thuc: ['Tiền mặt', 'Chuyển khoản'], ghi_chu: 'chu?' },
    sua: { trang_thai: ['Chờ kế toán xác nhận', 'Đã xác nhận', 'Đã hủy'], ghi_chu: 'chu?' }, suaPb: ['ke-toan'],
    mac_dinh: { trang_thai: 'Chờ kế toán xác nhận' } },
  de_xuat_chi_one: { so: 'NT5', tab: 'de_xuat_chi_one', pb: TAT_CA_PB, vai: ['chu', 'ql', 'nv'], tienTo: 'DC',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay_can', 'so_tien', 'noi_dung', 'ly_do', 'trang_thai', 'ghi_chu_duyet', 'sua_luc', 'sua_boi'],
    nhap: { ngay_can: 'ngay', so_tien: 'tien', noi_dung: 'chu', ly_do: 'chu?' },
    sua: { trang_thai: ['Chờ duyệt', 'Duyệt', 'Từ chối', 'Đã chi'], ghi_chu_duyet: 'chu?' }, suaPb: ['ke-toan'],
    mac_dinh: { trang_thai: 'Chờ duyệt' } },

  // ===== KINH DOANH =====
  don_dat_one: { so: 'NT2', tab: 'don_dat_one', pb: ['kinh-doanh', 'giao-van'], vai: ['chu', 'ql', 'nv'], tienTo: 'DD',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay_giao', 'cua_hang', 'san_pham', 'so_luong', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi', 'mo_moi'],
    nhap: { ngay_giao: 'ngay', cua_hang: 'ch', ghi_chu: 'chu?' }, dongSP: { so_luong: 'so', mo_moi: 'chu?' },
    sua: { trang_thai: ['Mới', 'Đã giao', 'Hủy'], ghi_chu: 'chu?' }, suaPb: ['kinh-doanh', 'giao-van'], mac_dinh: { trang_thai: 'Mới' } },
  ghe_tham_one: { so: 'NT2', tab: 'ghe_tham_one', pb: ['kinh-doanh'], vai: ['chu', 'ql', 'nv'], tienTo: 'GT',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'cua_hang', 'ket_qua', 'ton_ke', 'ghi_chu'],
    nhap: { ngay: 'ngay', cua_hang: 'ch', ket_qua: ['Có đơn', 'Không đơn', 'Đóng cửa', 'Khác'], ton_ke: 'chu?', ghi_chu: 'chu?' } },

  // ===== GIAO VẬN =====
  hoa_don_one: { so: 'NT3', tab: 'hoa_don_one', pb: ['giao-van', 'kinh-doanh'], vai: ['chu', 'ql', 'nv'], tienTo: 'HD',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'cua_hang', 'san_pham', 'tinh_trang', 'so_luong', 'don_gia', 'thanh_tien', 'thanh_toan', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi',
      'anh', 'tep_ten', 'tep_id', 'tep_mime', 'cu_tt', 'cu_luc', 'cu_anh',
      'kl', 'ck_pt', 'ck_tien', 'vat_pt', 'vat_tien', 'tong_cuoi', 'hinh_thuc', 'khong_anh'], canTep: 'ảnh hóa đơn', // V-261221-03: ảnh bắt buộc + gửi sang tab HoaDon app cũ (27_hoa_don_cu)
    // V-261221-09: đủ trường như app giao hàng cũ — giá / KL từng dòng, CK % + VAT % cả phiếu, hình thức + trạng thái thanh toán, "Không chụp được"
    nhap: { ngay: 'ngay', cua_hang: 'ch', ck_pt: 'pt?', vat_pt: 'pt?', hinh_thuc: ['', 'Tiền mặt', 'Chuyển khoản', 'Công nợ'],
      thanh_toan: ['Chưa thanh toán', 'Đã thanh toán', 'Một phần'], ghi_chu: 'chu?', khong_anh: 'chu?' },
    dongSP: { tinh_trang: ['Giao', 'Đổi', 'Tặng', 'Thu hồi', 'Hủy'], so_luong: 'so', don_gia: 'gia?', kl: 'chu?' }, tinhGia: true,
    sua: { trang_thai: ['Hiệu lực', 'Đã hủy'], thanh_toan: ['Chưa thanh toán', 'Đã thanh toán', 'Một phần'], ghi_chu: 'chu?' }, mac_dinh: { trang_thai: 'Hiệu lực', cu_tt: 'Chờ gửi' }, suaVai: ['chu', 'ql'] },

  // ===== CSKH =====
  phan_hoi_one: { so: 'NT2', tab: 'phan_hoi_one', pb: ['cskh', 'kinh-doanh'], vai: ['chu', 'ql', 'nv'], tienTo: 'PH',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'khach', 'kenh', 'noi_dung', 'muc_do', 'xu_ly', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { ngay: 'ngay', khach: 'chu', kenh: ['Điện thoại', 'Zalo', 'Messenger', 'Tại cửa hàng', 'Khác'], noi_dung: 'chu', muc_do: ['Thường', 'Gấp'], xu_ly: 'chu?' },
    sua: { trang_thai: ['Mới', 'Đang xử lý', 'Đã xong'], xu_ly: 'chu?' }, mac_dinh: { trang_thai: 'Mới' } },
  // CRM khách lẻ: ghi trên One (sổ CRM cũ chỉ đọc)
  khach_one: { so: 'NT2', tab: 'khach_one', pb: ['crm', 'cskh'], vai: ['chu', 'ql', 'nv'], tienTo: 'KH',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'sdt', 'ten_goi', 'xung_ho', 'dia_chi', 'khu_vuc', 'nguon', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { sdt: 'sdt', ten_goi: 'chu', xung_ho: ['anh/chị', 'anh', 'chị'], dia_chi: 'chu?', khu_vuc: ['Hà Nội', 'Thanh Hóa', 'Khác'], nguon: ['Messenger', 'Zalo', 'Điện thoại', 'TikTok', 'Shopee', 'Giới thiệu', 'Khác'], ghi_chu: 'chu?' },
    sua: { trang_thai: ['Hiệu lực', 'Đã hủy'], ten_goi: 'chu', dia_chi: 'chu?', ghi_chu: 'chu?' }, mac_dinh: { trang_thai: 'Hiệu lực' } },
  don_le_one: { so: 'NT2', tab: 'don_le_one', pb: ['crm', 'cskh'], vai: ['chu', 'ql', 'nv'], tienTo: 'DL',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'sdt', 'kenh', 'san_pham', 'so_luong', 'tong_tien', 'thanh_toan', 'dia_chi_giao', 'ghi_chu', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { ngay: 'ngay', sdt: 'sdt', kenh: ['Messenger', 'Zalo', 'Điện thoại', 'Tại cửa hàng', 'Khác'], tong_tien: 'tien', thanh_toan: ['Chưa thanh toán', 'Chuyển khoản', 'Tiền mặt / COD'], dia_chi_giao: 'chu?', ghi_chu: 'chu?' },
    dongSP: { so_luong: 'so' },
    sua: { trang_thai: ['Mới', 'Đã giao', 'Hủy'], thanh_toan: ['Chưa thanh toán', 'Chuyển khoản', 'Tiền mặt / COD'], ghi_chu: 'chu?' }, mac_dinh: { trang_thai: 'Mới' } },
  cham_soc_one: { so: 'NT2', tab: 'cham_soc_one', pb: ['crm', 'cskh'], vai: ['chu', 'ql', 'nv'], tienTo: 'CS',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'sdt', 'kenh', 'ket_qua', 'y_kien', 'hen_ngay', 'viec_id', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { ngay: 'ngay', sdt: 'sdt', kenh: ['Zalo', 'Điện thoại', 'Messenger', 'Khác'], ket_qua: ['Đã liên hệ', 'Có đơn', 'Hẹn lại', 'Không nghe máy', 'Không mua nữa', 'Bỏ qua'], y_kien: 'chu?', hen_ngay: 'ngay?', viec_id: 'chu?' },
    sua: { trang_thai: ['Hiệu lực', 'Đã hủy'], y_kien: 'chu?' }, mac_dinh: { trang_thai: 'Hiệu lực' } },
  // Kiểm tồn tại quầy (V-261219-07): ảnh quầy bắt buộc + số tồn từng SP → NT3 + tab Kiem_ton Sheet "Lên đơn máy" (26_kiem_ton.js; máy lên đơn tự căn cứ số tồn)
  kiem_ton_one: { so: 'NT3', tab: 'kiem_ton_one', pb: ['giao-van', 'kinh-doanh'], vai: ['chu', 'ql', 'nv'], tienTo: 'KT',
    cot: ['ma', 'tao_luc', 'nguoi_tao', 'ngay', 'cua_hang', 'san_pham', 'ton', 'day_len_don', 'anh', 'ghi_chu', 'tep_ten', 'tep_id', 'trang_thai', 'sua_luc', 'sua_boi'],
    nhap: { ngay: 'ngay', cua_hang: 'ch', ghi_chu: 'chu?' }, dongSP: { ton: 'so0' }, canTep: 'ảnh quầy',
    sauMa: function (nv, o, cacDong) { ktDayLenDon_(nv, o, cacDong); },
    sua: { trang_thai: ['Hiệu lực', 'Đã hủy'], ghi_chu: 'chu?' }, mac_dinh: { trang_thai: 'Hiệu lực' } }
};

function coQuyenSua_(nv, g) {
  if (nv.vai === 'chu') return true;
  if (g.suaVai && g.suaVai.indexOf(nv.vai || 'nv') < 0) return false; // hóa đơn: nhân viên không sửa / hủy (anh 22/12, V-261222-05)
  if (g.suaPb) return dsPB_(nv).some(function (p) { return g.suaPb.indexOf(p) >= 0; });
  return coQuyenGhi_(nv, g);
}
function coQuyenGhi_(nv, g) {
  if (g.vai.indexOf(nv.vai || 'nv') < 0) return false;
  return nv.vai === 'chu' || dsPB_(nv).some(function (p) { return g.pb.indexOf(p) >= 0; }) || (g.tab === 'don_dat_one' && ldTP_(nv)); // trưởng phòng sale lên đơn được (anh 25/12)
}

/** Kiểm 1 giá trị theo luật: 'chu' bắt buộc · 'chu?' tùy · 'ngay' · 'so' >0 · 'sp' tên SP có trong danh mục · [..] chọn 1. */
function kiemGT_(ten, luat, v) {
  v = v == null ? '' : String(v).trim();
  if (Array.isArray(luat)) { if (luat.indexOf(v) < 0) throw new Error('"' + ten + '" phải là: ' + luat.join(' / ')); return v; }
  if (luat === 'chu?') return v.slice(0, 500);
  if (luat === 'pt?') { var p0 = v ? Number(v.replace(',', '.')) : 0; if (!(p0 >= 0 && p0 <= 100)) throw new Error('"' + ten + '" phải là % từ 0 đến 100'); return p0; }
  if (luat === 'gia?') { var g0 = v ? Math.round(Number(v.replace(/[.\s]/g, '').replace(',', '.'))) : 0; if (!(g0 >= 0) || g0 > 1e9) throw new Error('"' + ten + '" phải là giá ≥ 0'); return g0; }
  if (luat === 'sdt') { var so = chuanSdt_(v); if (!/^0\d{9,10}$/.test(so)) throw new Error('"' + ten + '" phải là số điện thoại 10–11 số'); return so; }
  if (luat === 'ngay?') { if (!v) return ''; var d0 = ngayISO_(v); if (!d0) throw new Error('"' + ten + '" phải là ngày'); return d0; }
  if (!v) throw new Error('Thiếu "' + ten + '"');
  if (luat === 'chu') return v.slice(0, 500);
  if (luat === 'ngay') { var d = ngayISO_(v); if (!d) throw new Error('"' + ten + '" phải là ngày'); return d; }
  if (luat === 'so0') { var n0 = Number(v.replace(',', '.')); if (!(n0 >= 0) || n0 > 1e7) throw new Error('"' + ten + '" phải là số ≥ 0'); return n0; }
  if (luat === 'so') { var n = Number(v.replace(',', '.')); if (!(n > 0) || n > 1e7) throw new Error('"' + ten + '" phải là số > 0'); return n; }
  if (luat === 'tien') { var t = Math.round(Number(v.replace(/[.\s]/g, '').replace(',', '.'))); if (!(t > 0) || t > 1e11) throw new Error('"' + ten + '" phải là số tiền > 0'); return t; }
  if (luat === 'ch') { if (dsCuaHang_().indexOf(v) < 0) throw new Error('Cửa hàng "' + v + '" không có trong danh mục'); return v; }
  if (luat === 'sp') { if (dsSanPham_().indexOf(v) < 0) throw new Error('Sản phẩm "' + v + '" không có trong danh mục'); return v; }
  return v;
}

/** SĐT về dạng 0xxxxxxxxx (bỏ dấu cách, chấm, +84). */
function chuanSdt_(v) { var s = String(v || '').replace(/[^\d+]/g, ''); if (s.indexOf('+84') === 0) s = '0' + s.slice(3); else if (/^84\d{9}$/.test(s)) s = '0' + s.slice(2); else if (/^\d{9}$/.test(s)) s = '0' + s; return s; }

function dsSanPham_() {
  return docBang_('NT1', 'san_pham').map(function (r) { return String(r.ten_san_pham || r.ten_misa || '').trim(); }).filter(String);
}
function dsCuaHang_() {
  var k = 'ds_ch|' + demBan_('NT1.cua_hang'), dem = demLay_(k); if (dem) return dem;
  var gap = {}, ds = [];
  docBang_('NT1', 'cua_hang').forEach(function (r) { var t = String(r.sieu_thi || '').trim(); if (t && !gap[t]) { gap[t] = 1; ds.push(t); } });
  ds.sort(function (a, b) { return a.localeCompare(b, 'vi'); });
  demGhi_(k, ds, 21600); return ds;
}
/** Giá bán theo cửa hàng × SP (bảng giá chép từ DanhMucSieuThi). */
var _giaMap = null; // nhớ trong 1 lần gọi: gia_ch hỏi ~30 SP, trước đọc đệm lại từng SP (113 giây)
function giaBan_(cuaHang, sp) {
  if (_giaMap) return _giaMap[bo_dau_(cuaHang) + '|' + bo_dau_(sp)] || 0;
  var k = 'gia|' + demBan_('NT1.bang_gia'), m = demLay_(k);
  if (!m) { m = {}; docBang_('NT1', 'bang_gia').forEach(function (r) { var g = Number(String(r.gia).replace(/[^\d.]/g, '')); if (g > 0) m[bo_dau_(r.cua_hang) + '|' + bo_dau_(r.san_pham)] = g; }); demGhi_(k, m, 21600); }
  _giaMap = m;
  return m[bo_dau_(cuaHang) + '|' + bo_dau_(sp)] || 0;
}
/** Giá danh mục của 1 cửa hàng cho form hóa đơn (V-261221-09): { gia: { 'tên SP': giá } }, chỉ SP có giá. */
function giaCH_(p) {
  var ch = String(p.cua_hang || '').trim(); if (!ch) return { ok: false, loi: 'Thiếu cửa hàng' };
  var gia = {}; dsSanPham_().forEach(function (sp) { var g = giaBan_(ch, sp); if (g > 0) gia[sp] = g; });
  return { ok: true, cua_hang: ch, gia: gia };
}
/** Danh sách cho ô chọn (SP từ MasterData, người từ nhân viên). */
function dsChon_() {
  var kd = 'ds_chon3|' + demBan_('NT1.san_pham') + '|' + demBan_('NT1.nhan_vien') + '|' + demBan_('NT1.cua_hang'), dem = demLay_(kd); if (dem) return dem;
  var kq = { ok: true, san_pham: dsSanPham_(), cua_hang: dsCuaHang_(),
    nguoi: docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && !sgRieng_(x); }).map(function (x) { return x.ten_goi || x.ten; }).sort(),
    // Giao việc (V-261216-13): họ tên + chức vụ + khối + phòng ban để chọn người nhận và tự điền phòng
    nguoi_ct: docBang_('NT1', 'nhan_vien').filter(function (x) { return x.trang_thai !== 'nghi' && x.chuc_vu !== 'Nghỉ việc' && !sgRieng_(x); })
      .map(function (x) { return { g: x.ten_goi || x.ten, ten: x.ten || x.ten_goi, cv: x.chuc_vu || '', khoi: x.khoi || '', pb: String(x.phong_ban || '').split(/[,;]\s*/).filter(String) }; }),
    phong_ban: docPB_().map(function (b) { return { id: b.id, ten: b.ten }; }) };
  demGhi_(kd, kq, 21600);
  return kq;
}

/** Chống ghi đôi (V-261222-03): mỗi lần mở form app gửi 1 mã ma_su_kien, bấm Lưu lại vẫn mã đó → trả đúng phiếu đã ghi.
 *  Trước đó khóa chống trùng theo nội dung không bắt được phiếu có ảnh (mỗi lần gửi là 1 file Drive mới). */
function ghiMoi_(nv, p) {
  var msk = String(p.ma_su_kien || '').slice(0, 40);
  if (!msk) return ghiMoi0_(nv, p);
  var c = CacheService.getScriptCache(), k = 'msk|' + nv.id + '|' + msk;
  var dau = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, p.bang + JSON.stringify(p.dong || {}), Utilities.Charset.UTF_8));
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var cu = JSON.parse(c.get(k) || 'null');
    if (cu && cu.dang) return { ok: false, loi: 'Phiếu này đang được lưu — chờ khoảng 1 phút rồi bấm Lưu lại (không bị ghi đôi).' };
    if (cu && cu.dau === dau) { cu.kq.lap_lai = true; return cu.kq; }
    if (cu) return { ok: false, da_luu: cu.kq.ma, loi: 'Phiếu đã lưu trước đó là ' + cu.kq.ma + '. Phần vừa sửa CHƯA ghi — xem lại phiếu đó trong danh sách.' };
    c.put(k, JSON.stringify({ dang: 1 }), 120);
  } finally { lock.releaseLock(); }
  var kq = null;
  try { kq = ghiMoi0_(nv, p); return kq; }
  finally {
    if (kq && kq.ok) c.put(k, JSON.stringify({ dau: dau, kq: { ok: true, ma: kq.ma, so_dong: kq.so_dong, tong_tien: kq.tong_tien } }), 21600);
    else c.remove(k);
  }
}
function ghiMoi0_(nv, p) {
  var g = GHI[p.bang]; if (!g) return { ok: false, loi: 'Bảng không ghi được: ' + p.bang };
  if (!coQuyenGhi_(nv, g)) return { ok: false, loi: 'Không có quyền ghi bảng này.' };
  var o = {}, d = p.dong || {};
  try { Object.keys(g.nhap).forEach(function (k) { o[k] = kiemGT_(k, g.nhap[k], d[k]); }); }
  catch (e) { return { ok: false, loi: e.message }; }
  Object.keys(g.mac_dinh || {}).forEach(function (k) { if (o[k] === '' || o[k] == null) o[k] = g.mac_dinh[k]; });
  if (p.bang === 'phieu_kho_one' && khoCua_(nv)) o.kho = khoCua_(nv) === 'HN' ? 'Hà Nội' : 'Thanh Hóa'; // NV kho chỉ nhập phiếu kho mình (V-261223-05)
  if (p.bang === 'phieu_kho_one' && o.kho === 'Hà Nội') return { ok: false, loi: 'Kho Hà Nội nhập ở mục Nhập kho Hà Nội để vào đúng sổ kho. Tải lại app để thấy mục này.' }; // V-261226-19
  var cacDong = [{}];
  if (g.dongSP) {
    var ct = Array.isArray(d.chi_tiet) ? d.chi_tiet : [];
    try {
      cacDong = ct.filter(function (x) { return x && x.san_pham; }).map(function (x) {
        var y = { san_pham: kiemGT_('san_pham', 'sp', x.san_pham) };
        Object.keys(g.dongSP).forEach(function (k) { y[k] = kiemGT_(k, g.dongSP[k], x[k]); });
        if (g.tinhGia) { // Giao + Thu hồi mang giá (NV gõ, trống thì giá danh mục); Đổi / Tặng / Hủy không tiền — như app cũ
          var coGia = y.tinh_trang === 'Giao' || y.tinh_trang === 'Thu hồi', gia = coGia ? (Number(y.don_gia) || giaBan_(o.cua_hang, y.san_pham)) : 0;
          y.don_gia = gia || ''; y.thanh_tien = gia ? Math.round(gia * y.so_luong) * (y.tinh_trang === 'Thu hồi' ? -1 : 1) : ''; } // Thu hồi mang số ÂM (V-261223-01)
        return y;
      });
    } catch (e) { return { ok: false, loi: e.message }; }
    if (!cacDong.length) return { ok: false, loi: 'Chưa có dòng sản phẩm nào.' };
    if (cacDong.length > 60) return { ok: false, loi: 'Tối đa 60 dòng / phiếu.' };
    if (p.bang === 'hoa_don_one') { // tổng phiếu = công thức app cũ: chỉ dòng Giao; Thành tiền = tổng − CK + VAT
      cacDong.sort(function (a, b) { return (b.tinh_trang === 'Giao') - (a.tinh_trang === 'Giao'); }); // tổng phiếu nằm ở dòng đầu → dòng Giao đứng trước Thu hồi
      var tong = cacDong.reduce(function (a, x) { return a + (x.tinh_trang === 'Giao' ? Number(x.thanh_tien) || 0 : 0); }, 0);
      o.ck_tien = Math.round(tong * (o.ck_pt || 0) / 100); o.vat_tien = Math.round((tong - o.ck_tien) * (o.vat_pt || 0) / 100); o.tong_cuoi = tong - o.ck_tien + o.vat_tien;
      if (!cacDong.some(function (x) { return x.tinh_trang === 'Giao'; })) o.tong_cuoi = cacDong.reduce(function (a, x) { return a + hdcThuHoi_(x, o.vat_pt); }, 0); // phiếu chỉ có Thu hồi: tổng âm
      var tr = null; if (!p.van_luu) try { tr = hdcTrung_(o, cacDong); } catch (e) {} // dò trùng lỗi thì vẫn cho lưu
      if (tr) return { ok: false, trung: tr, loi: 'Cửa hàng này, ngày này đã có đơn cùng sản phẩm và số lượng.' };
    }
  }
  if (g.canTep && !(p.tep && p.tep.b64) && !(p.bang === 'hoa_don_one' && o.khong_anh)) return { ok: false, loi: 'Thiếu ' + g.canTep + '.' }; // kiểm tồn: ảnh quầy bắt buộc (V-261219-07)
  if ((p.bang === 'viec_one' || g.canTep) && p.tep && p.tep.b64) { var tp = bcLuuTep_(p.tep, nv); if (!tp.ok) return tp; o.tep_ten = tp.ten; o.tep_id = tp.id; o.tep_mime = tp.mime; // file đính kèm khi giao việc (V-261216-13)
    if (g.canTep) o.anh = 'https://drive.google.com/file/d/' + tp.id + '/view'; }
  if (p.bang === 'quyet_de_xuat' && !docBang_('NT7', 'de_xuat').some(function (r) { return r.ma === o.de_xuat_ma; })) return { ok: false, loi: 'Không thấy đề xuất ' + o.de_xuat_ma };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = tabMoi_(g.so, g.tab);
    if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, g.cot.length).setValues([g.cot]); sh.setFrozenRows(1); }
    else if (sh.getLastColumn() < g.cot.length) sh.getRange(1, 1, 1, g.cot.length).setValues([g.cot]); // bảng thêm cột mới ở cuối (hóa đơn V-261221-03)
    // chống ghi trùng khi bấm 2 lần: cùng người + cùng nội dung trong 60 giây
    if (g.khongTrung) { // 1 dòng / người / ngày: có rồi thì ghi đè
      var vv = sh.getDataRange().getValues(), hh = vv[0];
      for (var j = 1; j < vv.length; j++) if (vv[j][hh.indexOf('nguoi_tao')] === (nv.ten_goi || nv.ten) && String(vv[j][hh.indexOf('ngay')]) === o.ngay) {
        o.ma = vv[j][0]; o.tao_luc = vv[j][1]; o.nguoi_tao = vv[j][2];
        sh.getRange(j + 1, 1, 1, g.cot.length).setNumberFormat('@').setValues([g.cot.map(function (k) { return o[k] == null ? '' : String(o[k]); })]);
        demMoi_(g.so + '.' + g.tab); return { ok: true, ma: o.ma, so_dong: 1 };
      }
    }
    var khoaTrung = nv.id + '|' + p.bang + '|' + JSON.stringify(o) + JSON.stringify(cacDong);
    var c = CacheService.getScriptCache(), kt = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, khoaTrung));
    if (c.get('trung|' + kt)) return { ok: false, loi: 'Vừa ghi y hệt dòng này rồi (chống bấm 2 lần).' };
    o.ma = g.tienTo + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMdd') + '-' + Utilities.getUuid().slice(0, 4);
    o.tao_luc = bayGio_(); o.nguoi_tao = nv.ten_goi || nv.ten;
    if (g.sauMa) g.sauMa(nv, o, cacDong); // kiểm tồn: đổ số tồn về tab Kiem_ton Sheet "Lên đơn máy", ghi trạng thái vào từng dòng
    var bang = cacDong.map(function (x) { var y = {}; Object.keys(o).forEach(function (k) { y[k] = o[k]; }); Object.keys(x).forEach(function (k) { y[k] = x[k]; });
      return g.cot.map(function (k) { return y[k] == null ? '' : String(y[k]); }); });
    var r = sh.getLastRow() + 1;
    sh.getRange(r, 1, bang.length, g.cot.length).setNumberFormat('@').setValues(bang);
    if (p.bang === 'don_dat_one') PropertiesService.getScriptProperties().setProperty('ONE_DON_GUI|' + o.ma, String(Date.now())); // chờ ghi sang Sheet Lên đơn máy (29_sale_cu.js)
    if (g.dongSP) o.chi_tiet = cacDong;
    c.put('trung|' + kt, '1', 60);
    demMoi_(g.so + '.' + g.tab);
    nhatKy_(nv.id, 'ghi_' + p.bang, g.so + '.' + g.tab, o.ma, null, o);
    var kq = { ok: true, ma: o.ma, so_dong: bang.length };
    if (o.day_len_don_tom) kq.day_len_don = o.day_len_don_tom;
    if (o.tong_cuoi != null) kq.tong_tien = o.tong_cuoi;
    else if (g.tinhGia) { kq.tong_tien = cacDong.reduce(function (a, x) { return a + (Number(x.thanh_tien) || 0); }, 0); kq.thieu_gia = cacDong.filter(function (x) { return x.tinh_trang === 'Giao' && !x.don_gia; }).map(function (x) { return x.san_pham; }); }
    return kq;
  } finally { lock.releaseLock(); }
}

function suaDong_(nv, p) { // việc giao: người nhận đổi trạng thái → báo chuông người giao + Giám đốc (V-261217-09)
  var cu = p.bang === 'viec_one' ? viecTim_(String(p.ma)) : null, k = suaDong0_(nv, p);
  if (k.ok && cu && p.moi) viecBaoTT_(nv, cu, p.moi);
  return k;
}
function suaDong0_(nv, p) {
  var g = GHI[p.bang]; if (!g || !g.sua) return { ok: false, loi: 'Bảng không sửa được.' };
  var quyen = coQuyenSua_(nv, g);
  if (!quyen && !g.choNguoiNhan) return { ok: false, loi: 'Không có quyền sửa.' };
  var moi = {};
  try { Object.keys(p.moi || {}).forEach(function (k) { if (!g.sua[k]) throw new Error('Không sửa được cột ' + k); moi[k] = kiemGT_(k, g.sua[k], p.moi[k]); }); }
  catch (e) { return { ok: false, loi: e.message }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = soMoi_(g.so).getSheetByName(g.tab); if (!sh) return { ok: false, loi: 'Chưa có dữ liệu.' };
    var v = sh.getDataRange().getValues(), h = v[0], iMa = h.indexOf('ma');
    var thay = 0, cuDau = null;
    for (var r = 1; r < v.length; r++) {
      if (String(v[r][iMa]) !== String(p.ma)) continue;
      var cu = {}; h.forEach(function (k, i) { cu[k] = v[r][i]; });
      var cuaToi = cu.nguoi_tao === (nv.ten_goi || nv.ten);
      var laNguoiNhan = g.choNguoiNhan && khopNguoi_(cu.nguoi_nhan, nv) && Object.keys(moi).every(function (k) { return g.choNguoiNhan.indexOf(k) >= 0; });
      if (g.rieng && !cuaToi) return { ok: false, loi: 'Chỉ sửa được dòng của mình.' };
      if (!laNguoiNhan) {
        if (!quyen) return { ok: false, loi: 'Không có quyền sửa.' };
        if (nv.vai === 'nv' && !g.suaPb && !cuaToi) return { ok: false, loi: 'Chỉ sửa được dòng mình tạo.' };
      }
      if (g.kiemSua) { var lk = g.kiemSua(nv, cu, moi); if (lk) return { ok: false, loi: lk }; }
      Object.keys(moi).forEach(function (k) { var i = h.indexOf(k); if (i >= 0) v[r][i] = String(moi[k]); });
      if (p.bang === 'viec_one') klMoc_(cu, moi, v[r], h); // giờ nhận / hoàn thành cho kỷ luật việc giao (24_ky_luat)
      var iL = h.indexOf('sua_luc'), iB = h.indexOf('sua_boi');
      if (iL >= 0) v[r][iL] = bayGio_(); if (iB >= 0) v[r][iB] = nv.ten_goi || nv.ten;
      sh.getRange(r + 1, 1, 1, h.length).setNumberFormat('@').setValues([v[r].map(String)]);
      thay++; cuDau = cuDau || cu;
    }
    if (!thay) return { ok: false, loi: 'Không thấy mã ' + p.ma };
    demMoi_(g.so + '.' + g.tab);
    nhatKy_(nv.id, 'sua_' + p.bang, g.so + '.' + g.tab, p.ma, cuDau, moi);
    return { ok: true, so_dong: thay };
  } finally { lock.releaseLock(); }
}
