/** Danh mục: phòng ban · nhân sự · PIN. CHỈ Chủ sửa (kiểm ở router). */
var COT_NV = ['id','ma_nv','ten','ten_goi','chuc_vu','khoi','vai_md','telegram_id','phong_ban','vai','trang_thai','nguon','sua_tai_one','sua_luc','sua_boi'];
var COT_PB = ['id','ten','mo_ta','thu_tu','trang_thai'];
var VAI = { chu: 'Chủ', ql: 'Quản lý', nv: 'Nhân viên' };

function docPB_() {
  var ds = docBang_('NT1', 'phong_ban');
  if (!ds.length) {
    ds = PHONG_BAN_MAC_DINH.map(function (x) { return { id: x[0], ten: x[1], mo_ta: x[2], thu_tu: x[3], trang_thai: 'mo' }; });
    ghiObj_('NT1', 'phong_ban', COT_PB, ds);
  }
  // Phòng thêm sau trong code (Sài Gòn, V-261223-27) mà bảng chưa có: hiện luôn, lần sửa phòng ban tới sẽ ghi vào bảng
  PHONG_BAN_MAC_DINH.forEach(function (x) { if (x[0] === SG.PB && !ds.some(function (p) { return p.id === x[0]; })) ds = ds.concat([{ id: x[0], ten: x[1], mo_ta: x[2], thu_tu: x[3], trang_thai: 'mo' }]); });
  return ds.sort(function (a, b) { return Number(a.thu_tu) - Number(b.thu_tu); });
}
function timNV_(id) { return docBang_('NT1', 'nhan_vien').filter(function (x) { return x.id === id; })[0] || null; }
function dsPB_(nv) { return String(nv.phong_ban || '').split(',').map(function (s) { return s.trim(); }).filter(String); }
/** Kho của NV (V-261223-05): 'HN' = khối Vận hành, 'TH' = khối Sản xuất. '' = xem cả hai (chủ, quản lý, phòng khác, NV kho chưa ghi khối). */
function khoCua_(nv) {
  var pb = dsPB_(nv); if (nv.vai === 'chu' || nv.vai === 'ql' || pb.indexOf('kho') < 0 || pb.indexOf('dieu-hanh') >= 0 || pb.indexOf('ke-toan') >= 0) return '';
  return { 'van hanh': 'HN', 'san xuat': 'TH' }[bo_dau_(nv.khoi)] || '';
}
function hoSo_(nv) {
  return { id: nv.id, ten: nv.ten, ten_goi: nv.ten_goi || nv.ten, chuc_vu: nv.chuc_vu, vai: nv.vai || 'nv',
           phong_ban: nv.vai === 'chu' ? docPB_().map(function (p) { return p.id; }) : dsPB_(nv), menu: menuDoc_(nv.id), kho_lech: klXem_(nv), len_don: coSale_(nv), giai_trinh: gtrNhom_(nv).some(function (n) { return n !== 'kho'; }), kho: khoCua_(nv), don_le: !!dlQuyen_(nv), kho_hn: !!khQuyen_(nv), kho_hn_ghi: ['het', 'ghi'].indexOf(khQuyen_(nv)) >= 0, sl_luong: !!sllQuyen_(nv), nop_tien: ntQuyen_(nv), quy_tm: qtDuoc_(nv), sg: sgQ_(nv), sg_rieng: sgRieng_(nv) };
}
/** Thứ tự menu mỗi người tự xếp (anh duyệt 15/12): { <phòng ban>: { o: [nhãn theo thứ tự], n: số mục trên thanh } }.
 *  Chỉ đổi thứ tự hiển thị — quyền xem từng mục vẫn do app + máy chủ chặn như cũ. Lưu Script Properties (nhỏ, không cần bảng). */
function menuDoc_(nvId) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('ONE_MENU_' + nvId) || '{}'); } catch (e) { return {}; } }
function menuLuu_(nv, p) {
  var pb = String(p.pb || ''); if (!/^[a-z-]{2,30}$/.test(pb)) return { ok: false, loi: 'Phòng ban không hợp lệ.' };
  var m = menuDoc_(nv.id);
  if (p.mac_dinh) delete m[pb];
  else {
    var o = (Array.isArray(p.o) ? p.o : []).map(String).filter(function (x) { return x && x.length <= 80; }).slice(0, 60);
    var n = Math.max(1, Math.min(5, Number(p.n) || 5));
    if (!o.length) return { ok: false, loi: 'Danh sách trống.' };
    m[pb] = { o: o, n: n };
  }
  PropertiesService.getScriptProperties().setProperty('ONE_MENU_' + nv.id, JSON.stringify(m));
  return { ok: true, menu: m };
}

/** Phòng ban mặc định từ chức vụ MasterData (chỉ dùng khi chưa gán). */
function pbTuChucVu_(cv) {
  var s = slug_(cv);
  if (/giao/.test(s)) return 'giao-van';
  if (/kinh_doanh|sale/.test(s)) return 'kinh-doanh';
  if (/kho/.test(s)) return 'kho';
  if (/ke_toan/.test(s)) return 'ke-toan';
  if (/quan_l/.test(s)) return 'dieu-hanh';
  if (/cskh|cham_soc/.test(s)) return 'cskh';
  return '';
}

/** Đồng bộ DM_NhanVien (MasterData, CHỈ ĐỌC) → NT1.nhan_vien, giữ phần đã sửa ở One. */
function dongBoNhanVien_() {
  var v = soCu_('MASTER').getSheetByName('DM_NhanVien').getDataRange().getValues();
  var h = v.shift().map(slug_);
  function idx(n) { return h.indexOf(n); }
  var iMa = idx('ma_nv'), iTen = idx('ten'), iGon = idx('ten_ngan_gon'), iCv = idx('chuc_vu'), iTg = idx('telegram_id'), iKh = idx('khoi'), iVai = idx('vai');
  var cu = {}; docBang_('NT1', 'nhan_vien').forEach(function (x) { cu[x.id] = x; });
  var thay = {};
  v.forEach(function (r) {
    var ten = String(r[iTen] || '').trim(); if (!ten) return;
    var ma = String(iMa >= 0 ? r[iMa] : '').trim();
    var id = 'NV-' + (ma ? slug_(ma).toUpperCase() : slug_(ten));
    var o = cu[id] || { id: id, nguon: 'masterdata', trang_thai: 'dang_lam' };
    if (String(o.sua_tai_one) !== 'true' && o.sua_tai_one !== true) {
      o.ma_nv = ma; o.ten = ten; o.ten_goi = iGon >= 0 ? r[iGon] : ''; o.chuc_vu = iCv >= 0 ? r[iCv] : '';
      o.telegram_id = iTg >= 0 ? r[iTg] : ''; o.khoi = iKh >= 0 ? r[iKh] : ''; o.vai_md = iVai >= 0 ? r[iVai] : '';
    }
    if (!o.phong_ban) o.phong_ban = pbTuChucVu_(o.chuc_vu);
    if (!o.vai) o.vai = /quan_l/.test(slug_(o.chuc_vu)) ? 'ql' : 'nv';
    thay[id] = o;
  });
  Object.keys(cu).forEach(function (id) { if (!thay[id]) { var o = cu[id]; if (o.nguon === 'masterdata' && o.trang_thai === 'dang_lam') o.trang_thai = 'mat_nguon'; thay[id] = o; } });
  var ds = Object.keys(thay).map(function (k) { return thay[k]; });
  return ghiObj_('NT1', 'nhan_vien', COT_NV, ds);
}

function suaNV_(id, moi, ai) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var ds = docBang_('NT1', 'nhan_vien');
    var o = ds.filter(function (x) { return x.id === id; })[0];
    if (!o) return { ok: false, loi: 'Không thấy nhân viên.' };
    var cu = JSON.parse(JSON.stringify(o));
    ['ten','ten_goi','chuc_vu','khoi','telegram_id','phong_ban','vai','trang_thai'].forEach(function (k) { if (moi[k] != null) o[k] = String(moi[k]).trim(); });
    if (o.vai && !VAI[o.vai]) return { ok: false, loi: 'Vai không hợp lệ.' };
    if (['ten','ten_goi','chuc_vu','khoi','telegram_id'].some(function (k) { return moi[k] != null; })) o.sua_tai_one = true;
    o.sua_luc = bayGio_(); o.sua_boi = ai;
    ghiObj_('NT1', 'nhan_vien', COT_NV, ds);
    nhatKy_(ai, 'sua_nhan_vien', 'NT1.nhan_vien', id, cu, o);
    return { ok: true, nv: o };
  } finally { lock.releaseLock(); }
}

function themNV_(moi, ai) {
  var ten = String(moi.ten || '').trim(); if (!ten) return { ok: false, loi: 'Thiếu tên.' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var ds = docBang_('NT1', 'nhan_vien');
    var id = 'NV-ONE-' + slug_(ten).toUpperCase() + '-' + String(Date.now()).slice(-4);
    var o = { id: id, ten: ten, ten_goi: moi.ten_goi || ten, chuc_vu: moi.chuc_vu || '', khoi: moi.khoi || '',
      phong_ban: moi.phong_ban || '', vai: VAI[moi.vai] ? moi.vai : 'nv', trang_thai: 'dang_lam', nguon: 'one', sua_tai_one: true, sua_luc: bayGio_(), sua_boi: ai };
    ds.push(o); ghiObj_('NT1', 'nhan_vien', COT_NV, ds);
    nhatKy_(ai, 'them_nhan_vien', 'NT1.nhan_vien', id, null, o);
    return { ok: true, nv: o };
  } finally { lock.releaseLock(); }
}

function luuPB_(moi, ai) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var ds = docPB_();
    var id = moi.id || slug_(moi.ten).replace(/_/g, '-');
    if (!id) return { ok: false, loi: 'Thiếu tên phòng ban.' };
    var o = ds.filter(function (x) { return x.id === id; })[0];
    var cu = o ? JSON.parse(JSON.stringify(o)) : null;
    if (!o) { o = { id: id, thu_tu: ds.length + 1, trang_thai: 'mo' }; ds.push(o); }
    ['ten','mo_ta','thu_tu','trang_thai'].forEach(function (k) { if (moi[k] != null && moi[k] !== '') o[k] = moi[k]; });
    ghiObj_('NT1', 'phong_ban', COT_PB, ds);
    nhatKy_(ai, cu ? 'sua_phong_ban' : 'them_phong_ban', 'NT1.phong_ban', id, cu, o);
    return { ok: true, pb: o };
  } finally { lock.releaseLock(); }
}

/** Dữ liệu màn Danh mục (Chủ). Không bao giờ trả PIN/băm. */
function docDanhMuc_() {
  var nd = {}; docND_().forEach(function (x) { nd[x.nv_id] = x; });
  var nv = docBang_('NT1', 'nhan_vien').map(function (x) {
    var r = nd[x.id] || {};
    return { id: x.id, ma_nv: x.ma_nv, ten: x.ten, ten_goi: x.ten_goi, chuc_vu: x.chuc_vu, khoi: x.khoi, telegram_id: x.telegram_id,
      phong_ban: x.phong_ban, vai: x.vai, trang_thai: x.trang_thai, nguon: x.nguon, sua_tai_one: x.sua_tai_one,
      co_pin: !!r.pin_bam, doi_luc: r.doi_luc || '', dang_nhap_cuoi: r.dang_nhap_cuoi || '', phai_doi: r.phai_doi };
  });
  return { ok: true, phong_ban: docPB_(), nhan_vien: nv };
}
