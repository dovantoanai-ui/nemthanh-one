/**
 * NemThanh One — backend Apps Script MỚI (09/12/2026, V-261209-01).
 * NGUYÊN TẮC: Sheet CŨ chỉ ĐỌC (openById + getValues). Mọi ghi chỉ vào 8 sổ NT mới.
 */
var ONE = {
  PHIEN_BAN: '0.75.1',
  SO: {            // 9 sổ mới (Drive "NemThanh One — Dữ liệu")
    NT1: '1zBmuqX3sWTAXopc05IHxMz05I9FfrqkA4jz56U7ptWU', // danh mục
    NT2: '1x3_FNwkOJ27bvIqPsbesrHYrug1sS-SeJpupPySkWSQ', // bán hàng
    NT3: '1Lgd-CBmkGnmZQ2wvfmXDoj-QQqCmFtmYFG7gfhZ1km0', // giao vận
    NT4: '1_FceqsISPk3sAtarMZI1F3VDbWNezjlPJWM7TYPljWA', // kho
    NT5: '1xjhTlL3I4wLR5D-LfJtPdfI70AT7oBdMxV_2xdD-lTw', // kế toán 🔒
    NT6: '12T6yGkbrmfLp7uBXFf3Eu13MwL0e5fob0tXeZp-WadI', // nhân sự 🔒
    NT7: '1iELLon_aI_cCrngLoWhIpmt-8YCaLFpQOHxoQZEWGVE', // điều hành
    NT8: '19aZy70E3-pOQy6H6LJa6Xzih3SzsAvPsJPTY8-k6LZ8', // hệ thống
    NT9: '1k8qcFGVhXmRlY6zRU5wrbLaatgL6nT8A5KeYoVMIp7E'  // chi nhánh Sài Gòn (V-261223-27)
  },
  // Bảng "Tổng quan bộ máy" (agent-ceo, họp đêm D3 ghi lại mỗi ngày) — One CHỈ ĐỌC, chỉ Chủ xem (V-261215-02)
  BO_MAY: { id: '1LM66xVspQ-_NfLwOlwpOYpZeG4eMt53ZbQBgpo1OfAw', tab_id: 815000001, tab: 'Tổng quan bộ máy' },
  CU: {            // Sheet CŨ — CHỈ ĐỌC
    MASTER: '1koko05SHlVy9f2qqhFNqvu6NeD-U8ktvU1UFd0ci0sQ',
    VDS:    '1gg3lGgKU4YrUNvut6ZWqxrab-gf-uGuI9DHKQuVekQk',
    DH:     '1HtCIAu3IRmykYZtKXqIJsyOPA82NyOZtfTmfX5Q9iZs',
    KHO_HN: '1yaIX1O6Pucgif_Yxv-mnWQ80n8RVjft95PRu4bq_JgI',
    KHO_TH: '1e92CyYhtft1CC0kodfKK8v35vGIUW3S0gf0EiuTqWAU',
    PB:     '199cIkm-rOWulw_iuMRF_OKnHosMAhN_VtHgFBiXfQVw',
    HGV:    '1oo-VACPY0uSc8nMBgMOKi3LxsHuU4jIvDNv4BoSQE0A',
    KT_TELE:'14FXAHwMi2grlgzdytt_Av4mKXg0dNinwVGCcdVM8bCs',
    MISA:   '1RQkZK7XrUBQL0nsfXvT4f6gHQIDWc24s5CnzPAJ2emw',
    CRM:    '1eIbbqqTukW1XKmJcWsSA4BCsq_SxhwWowroRci0rS8s'  // so-khach-le (CRM khách lẻ)
  },
  // NGOẠI LỆ DUY NHẤT của luật "Sheet cũ chỉ đọc" (anh duyệt 19/12/2026, V-261219-07): Kiểm tồn chỉ THÊM dòng vào tab Kiem_ton
  // của Sheet "Lên đơn máy" (26_kiem_ton.js; chưa có tab thì tạo). Không sửa / xóa dòng có sẵn, không đụng tab khác.
  // Từ 26/12 (V-261226-15, anh "OK code"): đơn đặt cũng THÊM dòng vào tab Don_bo_sung cùng Sheet (29_sale_cu.js donGui_).
  LEN_DON_GHI: { id: '1PBXxJdXkFZGzWp0G_Fog7S5nLPYm0NDl1uCG6CxxGbU', tab: 'Kiem_ton', tab_don: 'Don_bo_sung' },
  // NGOẠI LỆ 2 (anh duyệt 21/12/2026, V-261221-03): hóa đơn giao nhập trên One GỬI QUA CỬA của app giao hàng cũ (web app van-don-sale,
  // lệnh 'hoadon' + 'anh_hoadon') → tab HoaDon. Không ghi thẳng Sheet, không sửa code hệ cũ (27_hoa_don_cu.js).
  // NGOẠI LỆ 3 (anh duyệt 23/12/2026, V-261223-01): màn Kho lệch ghi cột "Tình trạng" tab LoiDoiChieu khi Giám đốc đóng dòng (43_giai_trinh.js).
  // NGOẠI LỆ 4 (anh OK code 23/12/2026, V-261223-10 "sửa app cũng đồng nghĩa sửa trên sheet"): quản lý sửa chỗ lệch → ghi đúng ô của HoaDon,
  // DanhMucSieuThi (giá) và KhoHaNoi (số lượng, mới/cũ), có nhật ký + hoàn lại (34_sua_lech.js). Không thêm, không xóa dòng.
  // NGOẠI LỆ 5 (anh OK code 23/12/2026, V-261223-13): Đơn lẻ Hà Nội THÊM dòng DonLe vào KhoHaNoi; thu tiền / hủy chỉ sửa ô trên dòng One đã thêm, không xóa dòng (35_don_le.js).
  // NGOẠI LỆ 6 (anh OK code 26/12/2026, V-261226-19): Nhập kho Hà Nội THÊM dòng HangGiao, NhapXuat vào KhoHaNoi; sửa / hủy chỉ sửa số trên dòng One đã thêm (45_kho_hn.js).
  // Địa chỉ web app van-don-sale KHÔNG để trong git (repo công khai): ONE.VDS_WEB gán ở gas/zz_rieng.js (đã .gitignore, clasp vẫn đẩy lên).
  PHIEN_GIO: 720,       // phiên đăng nhập 30 ngày (anh chốt 15/12); đổi PIN là phiên cũ mất hiệu lực
  THAO_TAC_PHUT: 60,    // Chủ bấm "Cho thao tác" khi xem thay: tự khóa lại sau ngần này phút (V-261226-21)
  XEM_THAY_GIO: 12,     // phiên Chủ xem thay NV
  SAI_TOI_DA: 8,        // sai PIN 8 lần → khóa 10 phút
  KHOA_PHUT: 10,
  GAN_DAY_NGAY: 62      // bảng "gần đây" cho tab lớn
};

/** 6 phòng ban mặc định (gieo lần đầu vào NT1.phong_ban; sau đó sửa ở Danh mục). */
var PHONG_BAN_MAC_DINH = [
  ['dieu-hanh',  'Điều hành',      'Việc, KPI, 3 khối, danh mục', 1],
  ['kinh-doanh', 'Kinh doanh',     'Đơn đặt, cửa hàng, ghé thăm', 2],
  ['giao-van',   'Giao vận',       'Vận đơn, hóa đơn, ngày công', 3],
  ['kho',        'Kho & Sản xuất', 'Nhập – gửi – bán lẻ, sản lượng', 4],
  ['ke-toan',    'Kế toán',        'Công nợ, sổ quỹ, đối chiếu', 5],
  ['cskh',       'CSKH',           'Phản hồi khách, nhật ký cửa hàng', 6],
  ['crm',        'CRM khách lẻ',   'Khách lẻ, đơn lẻ, chăm sóc, hạng', 7],
  ['sai-gon',    'Sài Gòn',        'Nhập hàng, bán, thu tiền, kho', 8]
];

/**
 * BẢNG ĐỒNG BỘ: Sheet cũ → sổ mới. kieu:
 *  guong      : chép nguyên, chuẩn hóa tiêu đề (snake không dấu), thêm cột _dong (số dòng nguồn)
 *  thang_dai  : gộp mọi tab <tien_to>YYYY-MM dạng (người × SP × ngày 1..31) → bảng dài (ngay, nhan_vien, san_pham, so_luong)
 *  thang_noi  : nối mọi tab <tien_to>YYYY-MM cùng tiêu đề thành 1 bảng
 *  cua_hang   : DanhMucSieuThi → cua_hang + bang_gia (dạng dài)
 *  nhan_vien  : DM_NhanVien → nhan_vien (giữ cột sửa ở One)
 * phut = chu kỳ tối thiểu giữa 2 lần chép; ganDay = tạo thêm tab <tab>_gan_day lọc theo cột ngày.
 */
var DONG_BO = [
  // NT1 danh mục
  { ma:'nhan_vien',   nguon:'MASTER', tab:'DM_NhanVien',   so:'NT1', dich:'nhan_vien', kieu:'nhan_vien', phut:10 },
  { ma:'san_pham',    nguon:'MASTER', tab:'DM_SanPham',    so:'NT1', dich:'san_pham',  kieu:'guong', phut:30 },
  { ma:'nhom_sp',     nguon:'MASTER', tab:'DM_Nhom',       so:'NT1', dich:'nhom_sp',   kieu:'guong', phut:60 },
  { ma:'nha_cung_cap',nguon:'MASTER', tab:'DM_NhaCungCap', so:'NT1', dich:'nha_cung_cap', kieu:'guong', phut:60 },
  { ma:'cua_hang',    nguon:'VDS',    tab:'DanhMucSieuThi',so:'NT1', dich:'cua_hang',  kieu:'cua_hang', phut:30 },
  { ma:'khu_vuc',     nguon:'VDS',    tab:'KhuVuc',        so:'NT1', dich:'khu_vuc',   kieu:'guong', phut:30 },
  // NT2 bán hàng
  { ma:'don_phat_sinh',nguon:'VDS',   tab:'Don_phat_sinh', so:'NT2', dich:'don_phat_sinh', kieu:'guong', phut:10 },
  { ma:'ghe_tham',    nguon:'VDS',    tab:'GheTham',       so:'NT2', dich:'ghe_tham',  kieu:'guong', phut:10 },
  { ma:'ch_nhat_ky',  nguon:'VDS',    tab:'CH_NhatKy',     so:'NT2', dich:'ch_nhat_ky',kieu:'guong', phut:30 },
  { ma:'ch_tiem_nang',nguon:'VDS',    tab:'CH_TiemNang',   so:'NT2', dich:'ch_tiem_nang', kieu:'guong', phut:60 },
  { ma:'kpi_thang',   nguon:'VDS',    tab:'KPI_Thang',     so:'NT2', dich:'kpi_thang', kieu:'guong', phut:30 },
  { ma:'chuong_trinh',nguon:'VDS',    tab:'ChuongTrinh',   so:'NT2', dich:'chuong_trinh', kieu:'guong', phut:60 },
  { ma:'don_dat_hang',nguon:'PB',     tab:'DonDatHang',    so:'NT2', dich:'don_dat_hang', kieu:'guong', phut:10 },
  { ma:'dot_mo_ma',   nguon:'VDS',    tab:'Dot_mo_ma',     so:'NT2', dich:'dot_mo_ma', kieu:'guong', phut:30 }, // doanh số mở mới (giao − thu hồi, không trừ đổi — anh chốt 07/12)
  // NT2 — CRM khách lẻ (chỉ đọc sổ so-khach-le)
  { ma:'crm_khach',   nguon:'CRM',    tab:'khach',         so:'NT2', dich:'crm_khach', kieu:'guong', phut:15 },
  { ma:'crm_don',     nguon:'CRM',    tab:'don',           so:'NT2', dich:'crm_don',   kieu:'guong', phut:15 },
  { ma:'crm_don_cu',  nguon:'CRM',    tab:'don_cu',        so:'NT2', dich:'crm_don_cu', kieu:'guong', phut:240 },
  { ma:'crm_cham_soc',nguon:'CRM',    tab:'cham_soc',      so:'NT2', dich:'crm_cham_soc', kieu:'guong', phut:15 },
  { ma:'crm_viec',    nguon:'CRM',    tab:'viec_hom_nay',  so:'NT2', dich:'crm_viec', kieu:'guong', phut:15 },
  { ma:'crm_hang_cho_mess',nguon:'CRM',tab:'HangChoMess',  so:'NT2', dich:'crm_hang_cho_mess', kieu:'guong', phut:15 },
  // NT3 giao vận
  { ma:'hoa_don',     nguon:'VDS',    tab:'HoaDon',        so:'NT3', dich:'hoa_don',   kieu:'guong', phut:15, ganDay:'ngay', chiGanDay:true }, // 54k dòng: chỉ chép 62 ngày gần đây (lịch sử ở Sheet cũ),
  { ma:'loi_hoa_don', nguon:'VDS',    tab:'LoiHoaDon',     so:'NT3', dich:'loi_hoa_don', kieu:'guong', phut:10 },
  { ma:'trang_thai_giao',nguon:'VDS', tab:'TrangThaiGiao', so:'NT3', dich:'trang_thai_giao', kieu:'guong', phut:10 },
  { ma:'sua_hoa_don', nguon:'VDS',    tab:'SuaHoaDon',     so:'NT3', dich:'sua_hoa_don', kieu:'guong', phut:30 },
  // NT4 kho
  { ma:'kho_ha_noi',  nguon:'KHO_HN', tab:'KhoHaNoi',      so:'NT4', dich:'kho_ha_noi', kieu:'guong', phut:20, ganDay:'ngay' },
  { ma:'kho_thanh_hoa',nguon:'KHO_TH',tab:'KhoThanhHoa',   so:'NT4', dich:'kho_thanh_hoa', kieu:'guong', phut:20, ganDay:'ngay' },
  { ma:'san_luong',   nguon:'KHO_TH', tab:'SL-',           so:'NT4', dich:'san_luong', kieu:'thang_dai', phut:30 },
  { ma:'gui_ha_noi',  nguon:'KHO_TH', tab:'GHN-',          so:'NT4', dich:'gui_ha_noi', kieu:'thang_dai', phut:30 },
  { ma:'ban_le_th',   nguon:'KHO_TH', tab:'BL-',           so:'NT4', dich:'ban_le_th', kieu:'thang_noi', phut:30 },
  // NT5 kế toán 🔒
  { ma:'cong_no_giao_dich',nguon:'VDS',tab:'CN_GiaoDich',  so:'NT5', dich:'cong_no_giao_dich', kieu:'guong', phut:20 },
  { ma:'so_quy_hn',   nguon:'MISA',   tab:'quy-hn',        so:'NT5', dich:'so_quy_hn', kieu:'guong', phut:30 },
  { ma:'quy_tien_mat',nguon:'KT_TELE',tab:'QuyTienMat',    so:'NT5', dich:'quy_tien_mat', kieu:'guong', phut:30 },
  { ma:'de_xuat_chi', nguon:'KT_TELE',tab:'DeXuatChi',     so:'NT5', dich:'de_xuat_chi', kieu:'guong', phut:30 },
  // NT6 nhân sự 🔒
  { ma:'cham_cong',   nguon:'VDS',    tab:'ChamCong',      so:'NT6', dich:'cham_cong', kieu:'guong', phut:10, ganDay:'ngay' },
  { ma:'cham_cong_ly_do',nguon:'VDS', tab:'ChamCong_LyDo', so:'NT6', dich:'cham_cong_ly_do', kieu:'guong', phut:30 },
  { ma:'nv_tu_them',  nguon:'VDS',    tab:'NV_TuThem',     so:'NT6', dich:'nv_tu_them', kieu:'guong', phut:60 },
  // NT7 điều hành
  { ma:'viec',        nguon:'DH',     tab:'Viec',          so:'NT7', dich:'viec',      kieu:'guong', phut:10 },
  { ma:'de_xuat',     nguon:'DH',     tab:'DeXuat',        so:'NT7', dich:'de_xuat',   kieu:'guong', phut:10 },
  { ma:'nhan_xet',    nguon:'DH',     tab:'NhanXet',       so:'NT7', dich:'nhan_xet',  kieu:'guong', phut:30 },
  { ma:'so_ngay',     nguon:'DH',     tab:'SoNgay',        so:'NT7', dich:'so_ngay',   kieu:'guong', phut:30 },
  { ma:'ke_hoach',    nguon:'DH',     tab:'KeHoach',       so:'NT7', dich:'ke_hoach',  kieu:'guong', phut:30 },
  { ma:'canh_bao',    nguon:'DH',     tab:'CanhBao',       so:'NT7', dich:'canh_bao',  kieu:'guong', phut:30 },
  { ma:'giao_viec_bot',nguon:'HGV',   tab:'GiaoViec',      so:'NT7', dich:'giao_viec_bot', kieu:'guong', phut:10 }
];
