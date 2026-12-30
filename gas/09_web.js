/** Router web app. POST JSON {loai, token?, ...}. GET chỉ ?loai=ping. */
function doGet(e) {
  return jsonOut_({ ok: true, app: 'nemthanh-one', phien_ban: ONE.PHIEN_BAN, luc: bayGio_() });
}

function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData && e.postData.contents || '{}'); } catch (x) { return jsonOut_({ ok: false, loi: 'JSON sai' }); }
  try { return jsonOut_(xuLy_(p)); }
  catch (err) { return jsonOut_({ ok: false, loi: String(err && err.message || err) }); }
}

function xuLy_(p) {
  switch (p.loai) {
    case 'ping': return { ok: true, phien_ban: ONE.PHIEN_BAN };
    case 'ds_dang_nhap': return { ok: true, ds: dsDangNhap_(), co_chu: coChu_() };
    case 'dang_nhap': return dangNhap_(p);
    case 'khoi_tao': return khoiTao_(p);
    case 'push_cho': return pushCho_(p); // máy chủ chuông: chỉ trả mã, không nội dung
    case 'sg_may': return sgMay_(p); // máy đọc ảnh Sài Gòn: khóa riêng, chỉ lấy ảnh chờ và trả kết quả đọc
  }
  var nv = kiemToken_(p.token);
  if (!nv) return { ok: false, can_dang_nhap: true, loi: 'Phiên hết hạn, đăng nhập lại.' };
  // Chủ xem thay nhân viên (anh giao 15/12): chỉ XEM — chặn mọi thao tác ghi để không ghi nhầm dưới tên người khác
  var laGhi = nv._xem_thay && /^(qt_ghi|qt_dem|qt_huy|nt_nop|nt_nhan|nt_huy|sq_gui|sq_bo|tt_xl|tt_ph|tt_them|sll_bao|sll_xl|doi_pin|cc_cham|cc_ly_do|cc_duyet|tb_gui|tb_doc|tb_xn|bc_gui|bc_ky_gui|bc_gap|ghim_toa_do|ghim_sai|ghim_sai_duyet|vd_trang_thai|vd_hoan|vd_hoan_xong|cc_gui_cu|nv_cu_bam|don_gui|don_len|gt_gui|ch_moi_gui|ch_note_ghi|hd_anh|ghi|sua|xem_thay|dong_bo_ngay|menu_luu|viec_cu_sua|td_gui|viec_sua_nhieu|gtr_ghi|gtr_lai|sl_sua|dl_ghi|dl_sua|kh_ghi|kh_huy|kng_kiem|hd_gui)$|^dm_|^kt_(?!nay$|hd_xem$|soat$|cn$)|^chdm_(?!xem$)|^sg_(?!xem$|tep$)/.test(p.loai);
  if (laGhi) return thayGhi_(nv, p); // 47_thao_tac_thay.js: chỉ mở khi Chủ đã bấm "Cho thao tác"
  if (p.loai === 'xt_ds') return thayDs_(nv);
  return chayLenh_(nv, p);
}

/** Chạy lệnh của người đã đăng nhập. */
function chayLenh_(nv, p) {
  // Chi nhánh Sài Gòn (V-261223-27): người chỉ thuộc Sài Gòn không gọi được lệnh nào khác
  if (sgRieng_(nv) && SG.RIENG.indexOf(p.loai) < 0 && !/^sg_/.test(p.loai)) return { ok: false, loi: 'Tài khoản Sài Gòn chỉ dùng phần Sài Gòn.' };
  if (/^sg_/.test(p.loai)) return sgDinhTuyen_(nv, p);
  if (/^kt_/.test(p.loai)) return ktDinhTuyen_(nv, p); // 48_ke_toan.js
  if (p.loai === 'xem_thay') {
    if (nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Chủ được xem thay nhân viên.' };
    var ng = timNV_(p.nv_id); if (!ng || ng.trang_thai === 'nghi') return { ok: false, loi: 'Không thấy nhân viên.' };
    var ghiDen = p.ghi === true ? Date.now() + ONE.THAO_TAC_PHUT * 60000 : 0;
    nhatKy_(nv.id, ghiDen ? 'mo_thao_tac_thay' : 'xem_thay', 'nhan_vien', ng.id);
    var hs = hoSo_(ng); hs.xem_thay = true; if (ghiDen) hs.ghi_den = ghiDen;
    return { ok: true, token: taoToken_(ng, nv.id, ghiDen), toi: hs, phong_ban: pbCua_(ng) };
  }
  switch (p.loai) {
    case 'toi': var hs0 = hoSo_(nv); if (nv._xem_thay) { hs0.xem_thay = true; if (nv._ghi_den) hs0.ghi_den = nv._ghi_den; } return { ok: true, toi: hs0, phong_ban: pbCua_(nv), token: nv._xem_thay ? undefined : taoToken_(nv) }; // mở app = gia hạn phiên 30 ngày (V-261215-12)
    case 'doi_pin':
      var nd = docND_().filter(function (x) { return x.nv_id === nv.id; })[0];
      if (!nd || bamPin_(String(p.pin_cu || ''), nd.muoi) !== nd.pin_bam) return { ok: false, loi: 'PIN cũ không đúng.' };
      var kq = datPin_(nv.id, p.pin_moi, false, nv.id); if (kq.ok) kq.token = taoToken_(nv); return kq; // token mới (token cũ mất hiệu lực khi đổi PIN)
    case 'bang': return docMan_(nv, p);
    case 'tong_quan': return tongQuan_(nv, p.pb, p.kho);
    case 'ds_chon': return dsChon_();
    case 'gia_ch': return giaCH_(p);
    case 'hd_gui': return hdcGuiTay_(nv, p);
    case 'hd_thieu_anh': return hdcThieuAnh_(nv);
    case 'hd_anh': return hdcBoSungAnh_(nv, p);
    case 'kl_ds': case 'kl_ghi': return { ok: false, loi: 'App vừa có bản mới. Đóng app rồi mở lại.' }; // bản app trước 0.66
    case 'gtr_ds': return gtrDs_(nv, p);
    case 'gtr_ghi': return gtrGhi_(nv, p);
    case 'gtr_lai': return dglLai_(nv, p);
    case 'so_ngay': return soNgay_(nv, p.ngay);
    case 'viec_moi': return { ok: true, so: viecMoiCuaToi_(nv) };
    case 'luong_cua_toi': return luongCuaToi_(nv, p); // 13_luong.js — cuống lương của người đang đăng nhập
    case 'crm_tim': return crmTim_(nv, p.tim);
    case 'crm_ho_so': return crmHoSo_(nv, p.sdt);
    case 'crm_viec': return crmViec_(nv);
    case 'ha_tang': return haTang_(nv);
    case 'van_hanh': return vanHanh_(nv, p);
    case 'doi_chieu': return doiChieuApi_(nv, p);
    case 'cc_hom_nay': return ccHomNay_(nv);
    case 'cc_cham': return ccCham_(nv, p);
    case 'bang_cong': return bangCong_(nv, p);
    case 'cc_ly_do': return ccLyDo_(nv, p);
    case 'cc_duyet': return ccDuyet_(nv, p);
    case 'cc_anh': return ccAnh_(nv, p);
    case 'ds_mo_moi': // Điều hành / quản lý: mọi sale; sale thường: chỉ số của mình
      if (coQuyenPB_(nv, 'dieu-hanh') || (nv.vai === 'ql' && coQuyenPB_(nv, 'kinh-doanh'))) return dsMoMoi_(p.thang);
      if (coQuyenPB_(nv, 'kinh-doanh')) return dsMoMoi_(p.thang, nv);
      return { ok: false, loi: 'Không có quyền.' };
    case 'tb_ds': return tbDs_(nv);
    case 'tb_gui': return tbGui_(nv, p);
    case 'tb_doc': return tbDoc_(nv, p);
    case 'tb_xn': return tbXacNhan_(nv, p);
    case 'bc_xem': return bcXem_(nv, p);
    case 'kpi_toi': return kpiToi_(nv, p);
    case 'bc_ky': return bcKy_(nv, p);
    case 'bc_ky_gui': return bcKyGui_(nv, p);
    case 'kiem_soat': return kiemSoat_(nv);
    case 'thieu_ma': return thieuMa_(nv, p);
    case 'bc_gui': return bcGui_(nv, p);
    case 'bc_tep': return bcTep_(nv, p);
    case 'bc_gap': return bcGap_(nv, p);
    case 'bc_nhan_gap': return { ok: true, ds: bcNguoiNhanGap_().filter(function (x) { return x.id !== nv.id; }) };
    case 'bc_tong': return bcTong_(nv, p);
    case 'ld_goi_y': return ldGoiY_(nv, p);
    case 'ban_do_ch': return banDoCH_(nv);
    case 'ghim_toa_do': return ghimToaDo_(nv, p);
    case 'ghim_sai': return ghimSai_(nv, p);
    case 'ghim_sai_ds': return ghimSaiDs_(nv);
    case 'ghim_sai_duyet': return ghimSaiDuyet_(nv, p);
    case 'vd_hom_nay': return vdHomNay_(nv, p);
    case 'cc_gui_cu': return String(p.ma || '').indexOf('CC') === 0 ? ccGuiCu_(String(p.ma)) : { ok: false, loi: 'Thiếu mã.' };
    case 'nv_cu': return nvCu_(nv);
    case 'don_gui': return donGuiApp_(nv, p);
    case 'gt_gui': return gtGui_(nv, p);
    case 'chdm_xem': return cdXem_(nv, p);
    case 'chdm_gui': return cdGui_(nv, p);
    case 'chdm_xl': return cdXuLy_(nv, p);
    case 'ch_moi_gui': return chMoiGui_(nv, p);
    case 'ch_note_doc': return chNoteDoc_(nv, p);
    case 'ch_note_ghi': return chNoteGhi_(nv, p);
    case 'ho_so_cu': return hoSoCu_(nv);
    case 'nv_cu_bam': return nvCuBam_(nv, p);
    case 'vd_trang_thai': return vdTrangThaiGhi_(nv, p);
    case 'vd_hoan': return vdHoan_(nv, p);
    case 'vd_hoan_xong': return vdHoanXong_(nv, p);
    case 'vd_hoan_anh': return vdHoanAnh_(nv, p);
    case 'ds_thanh_hoa': if (!coQuyenPB_(nv, 'dieu-hanh')) return { ok: false, loi: 'Không có quyền.' }; return dsThanhHoa_(p.thang);
    case 'ghi': return ghiVaHdc_(nv, p);   // hóa đơn giao: gửi thêm sang app cũ (27_hoa_don_cu)
    case 'sua': return suaVaHdc_(nv, p);
    case 'menu_luu': return menuLuu_(nv, p);
    case 'ky_luat': return kyLuat_(nv, p);
    case 'viec_trang': return viecTrang_(nv);
    case 'viec_cu_sua': return viecCuSua_(nv, p);
    case 'viec_tep': return viecTep_(nv, p);
    case 'td_gui': return tdGui_(nv, p);
    case 'viec_sua_nhieu': return viecSuaNhieu_(nv, p);
    case 'hom_nay': if (!coQuyenPB_(nv, 'dieu-hanh')) return { ok: false, loi: 'Không có quyền.' }; return homNayDH_(nv);
    case 'chot_ngay': if (!coQuyenPB_(nv, 'dieu-hanh')) return { ok: false, loi: 'Không có quyền.' }; return Object.assign(chotNgay_(p), { sua: slDuoc_(nv) });
    case 'chot_thang': if (!coQuyenPB_(nv, 'dieu-hanh')) return { ok: false, loi: 'Không có quyền.' }; return Object.assign(chotThang_(p), { sua: slDuoc_(nv) });
    case 'sl_sua': return slSua_(nv, p);
    case 'qt_xem': return qtXem_(nv, p);
    case 'qt_ghi': return qtGhi_(nv, p);
    case 'qt_dem': return qtDem_(nv, p);
    case 'qt_huy': return qtHuy_(nv, p);
    case 'qt_anh': return qtAnh_(nv, p);
    case 'nt_xem': return ntXem_(nv, p);
    case 'nt_nop': return ntNop_(nv, p);
    case 'nt_nhan': return ntNhan_(nv, p);
    case 'nt_huy': return ntHuy_(nv, p);
    case 'nt_anh': return ntAnh_(nv, p);
    case 'sq_gui': return sqGui_(nv, p);
    case 'sq_bo': return sqBo_(nv, p);
    case 'sq_anh': return sqAnh_(nv, p);
    case 'tt_xem': return ttXem_(nv, p);
    case 'tt_xl': return ttXuLy_(nv, p);
    case 'tt_ph': return ttPhanHoi_(nv, p);
    case 'tt_them': return ttThem_(nv, p);
    case 'sll_thang': return sllThangXem_(nv, p);
    case 'sll_ngay': return sllNgay_(nv, p);
    case 'sll_bao': return sllBao_(nv, p);
    case 'sll_xl': return sllXuLy_(nv, p);
    case 'dl_ds': return dlDs_(nv, p);
    case 'dl_ghi': return dlGhi_(nv, p);
    case 'dl_sua': return dlSua_(nv, p);
    case 'kng_xem': return knXem_(nv, p);
    case 'kng_kiem': return knGhi_(nv, p);
    case 'kng_lech': return knLech_(nv, p);
    case 'kh_ds': return khDs_(nv, p);
    case 'kh_ghi': return khGhi_(nv, p);
    case 'kh_huy': return khHuy_(nv, p);
    case 'sl_dong': return slDong_(nv, p);
    case 'sl_nhat_ky': return slNhatKy_(nv);
  }
  if (nv.vai !== 'chu') return { ok: false, loi: 'Chỉ Chủ được sửa Danh mục.' };
  switch (p.loai) {
    case 'dm_doc': return docDanhMuc_();
    case 'dm_sua_nv': return suaNV_(p.id, p.moi || {}, nv.id);
    case 'dm_them_nv': return themNV_(p.moi || {}, nv.id);
    case 'dm_luu_pb': return luuPB_(p.moi || {}, nv.id);
    case 'dm_dat_pin': return datPin_(p.id, p.pin, true, nv.id);
    case 'mk_ds': return mkDs_();
    case 'bo_may': return boMay_(nv, p);
    case 'mk_tao': return mkTao_(p.ids, nv.id);
    case 'dong_bo_ngay': return { ok: true, kq: chayDongBo(false) };
  }
  return { ok: false, loi: 'loai không hỗ trợ: ' + p.loai };
}

/** Danh sách phòng ban gửi về app: người Sài Gòn chỉ thấy phòng mình. */
function pbCua_(nv) { var ds = docPB_(); return sgRieng_(nv) ? ds.filter(function (p) { return p.id === SG.PB; }) : ds; }
function coQuyenPB_(nv, pb) { return nv.vai === 'chu' || dsPB_(nv).indexOf(pb) >= 0; }
function coChu_() { return docBang_('NT1', 'nhan_vien').some(function (x) { return x.vai === 'chu'; }); }
