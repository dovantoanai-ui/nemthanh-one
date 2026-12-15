/**
 * BÁO CÁO TUẦN / THÁNG (anh chốt 15/12/2026) — cạnh báo cáo ngày (16_bao_cao.js), cùng lưu NT7.bao_cao_one.
 *  - Kinh doanh + Quản lý: báo cáo tháng 10 mục; mỗi mục máy tự điền số + 2 ô viết (Kết quả – nguyên nhân · Kế hoạch tháng sau).
 *  - Phòng khác: khung chung 4 mục (KPI · Việc đã làm · Vấn đề phát sinh · Tối ưu công việc), cùng 2 ô viết.
 *  - Tuần (mọi người): số tuần tự điền + 3 ô (Đã làm được · Vướng mắc / cần hỗ trợ · Kế hoạch tuần sau).
 *  - Hạn: tuần = Thứ 7 của tuần đó; tháng = ngày 3 tháng sau. Lưu: loai 'tuan' / 'thang', ma_viec 'W:2026-W51' / 'M:2026-12'. Nộp lại = bản mới nhất có hiệu lực.
 * Số máy điền là THAM KHẢO từ sổ One (hóa đơn 62 ngày, Dot_mo_ma, KPI_Thang) — thiếu dữ liệu ghi rõ, không bịa.
 */
var BCK = {
  TU: '2026-12-16', // chỉ nhắc / tính trễ các kỳ có hạn từ ngày này (ngày áp dụng)
  MUC_KD: [['kpi', 'KPI'], ['ma_moi', 'Mở mã mới'], ['diem_moi', 'Mở điểm mới'], ['doi', 'Đổi trả – Hủy'], ['cong_no', 'Công nợ'], ['tot30', 'Tăng doanh thu 30 điểm bán tốt'],
    ['yeu30', 'Tăng doanh thu 30 điểm bán yếu'], ['dt_ma_moi', 'Tăng doanh thu mã mới'], ['van_de', 'Xử lý vấn đề phát sinh'], ['toi_uu', 'Tối ưu hiệu quả công việc']],
  MUC_CHUNG: [['kpi', 'KPI'], ['viec', 'Việc đã làm trong tháng'], ['van_de', 'Xử lý vấn đề phát sinh'], ['toi_uu', 'Tối ưu hiệu quả công việc']]
};
function bckLaKD_(ng) { return ng.vai === 'ql' || ng.vai === 'chu' || kieuNV_(ng.chuc_vu) === 'sale'; }
function bckThuHai_(ky) { // 'YYYY-Www' → ngày thứ Hai
  var m = String(ky).match(/^(\d{4})-W(\d{2})$/); if (!m) return '';
  var j4 = new Date(Date.UTC(+m[1], 0, 4)), t2 = new Date(j4); t2.setUTCDate(j4.getUTCDate() - ((j4.getUTCDay() || 7) - 1) + (+m[2] - 1) * 7);
  return t2.toISOString().slice(0, 10);
}
function bckHan_(kieu, ky) { return kieu === 'tuan' ? ngayCong_(bckThuHai_(ky), 5) : Utilities.formatDate(new Date(+ky.slice(0, 4), +ky.slice(5, 7), 3), ONE_TZ_(), 'yyyy-MM-dd'); }
function bckKhoang_(kieu, ky) {
  if (kieu === 'tuan') { var t2 = bckThuHai_(ky); return [t2, ngayCong_(t2, 6)]; }
  return [ky + '-01', Utilities.formatDate(new Date(+ky.slice(0, 4), +ky.slice(5, 7), 0), ONE_TZ_(), 'yyyy-MM-dd')];
}
function bckThangTruoc_(th) { return Utilities.formatDate(new Date(+th.slice(0, 4), +th.slice(5, 7) - 2, 1), ONE_TZ_(), 'yyyy-MM'); }
/** Lọc hóa đơn theo khu vực người đó: sale = cửa hàng mình quản lý; quản lý / chủ = toàn bộ. */
function bckKhuVuc_(ng) {
  if (ng.vai === 'ql' || ng.vai === 'chu') return { het: true, laCua: function () { return true; }, ch: null };
  var chToi = {}; bang_('NT1', 'cua_hang').forEach(function (c) { if (khopNguoi_(c.nv_quan_ly, ng) && !/dung|dong cua/.test(bo_dau_(c.tinh_trang))) chToi[bo_dau_(c.sieu_thi)] = c.sieu_thi; });
  return { het: false, ch: chToi, laCua: function (r) { return khopNguoi_(r.nv_quan_ly, ng) || !!chToi[bo_dau_(r.cua_hang)]; } };
}
function bckHD_(kv, tu, den) { return bang_('NT3', 'hoa_don_gan_day').filter(function (r) { var d = ngayISO_(r.ngay); return d && d >= tu && d <= den && kv.laCua(r); }); }
function bckDuLieuTu_() { var m = '9999'; bang_('NT3', 'hoa_don_gan_day').forEach(function (r) { var d = ngayISO_(r.ngay); if (d && d < m) m = d; }); return m; }
function bckGom_(hd) { // tiền + SL theo cửa hàng
  var t = { tien: 0, giao: 0, doi: 0, thu: 0, tang: 0, ch: {}, no: 0, noCH: {} };
  hd.forEach(function (r) {
    var v = tienHD_(r), q = so_(r.so_luong), c = r.cua_hang || '?', tt = r.tinh_trang; t.tien += v; cong_(t.ch, c, v);
    if (tt === 'Giao') t.giao += q; else if (tt === 'Doi') t.doi += q; else if (tt === 'Tang') t.tang += q; else if (/thu hoi/i.test(bo_dau_(tt))) t.thu += -Math.min(0, soTien_(r.thanh_tien));
    if (tt === 'Giao' && r.thanh_toan === 'Chua thanh toan') { var n = so_(r.thanh_tien_2) || so_(r.thanh_tien); t.no += n; cong_(t.noCH, c, n); }
  });
  return t;
}
var pt_ = function (a, b) { return b ? Math.round((a - b) * 1000 / b) / 10 : null; };
var tl_ = function (d, g) { return g ? Math.round(d * 1000 / g) / 10 : 0; };

/** Số tự điền cho 1 kỳ. */
function bckSo_(ng, kieu, ky) {
  var kv = bckKhuVuc_(ng), k = bckKhoang_(kieu, ky), tu = k[0], den = k[1] > homNay_() ? homNay_() : k[1], duTu = bckDuLieuTu_(), kd = bckLaKD_(ng);
  var thieu = tu < duTu ? 'Hóa đơn trên One chỉ có từ ' + duTu.slice(8) + '/' + duTu.slice(5, 7) + ' — số tiền / đổi / công nợ kỳ này THIẾU phần trước ngày đó.' : '';
  var bt = bcTong_({ vai: 'chu' }, { thang: tu.slice(0, 7) }).dong.filter(function (x) { return x.id === ng.id; })[0] || {};
  var viecKy = docBang_('NT7', 'viec_one').concat(docBang_('NT7', 'viec')).filter(function (r) { return khopNguoi_(r.nguoi_nhan, ng) && !/huy/.test(bo_dau_(r.trang_thai)); });
  var xongKy = viecKy.filter(function (r) { var l = String(r.sua_luc || '').slice(0, 10); return bcLaXong_(r.trang_thai) && l >= tu && l <= den; });
  var treKy = viecKy.filter(function (r) { return !bcLaXong_(r.trang_thai) && ngayISO_(r.han) && ngayISO_(r.han) < homNay_(); });
  if (kieu === 'tuan') {
    var so = [];
    if (kd) {
      var g = bckGom_(bckHD_(kv, tu, den)), mm = bckMoMoi_(ng, kv, tu, den);
      so.push({ n: 'Doanh số tuần' + (kv.het ? ' (toàn kênh)' : ' (khu vực)'), v: g.tien, k: 'tien' }, { n: 'Cửa hàng có giao', v: Object.keys(g.ch).length }, { n: 'SL giao / đổi', v: soVN_(g.giao) + ' / ' + soVN_(g.doi) + ' (' + tl_(g.doi, g.giao) + '%)' },
        { n: 'Mở mới trong tuần', v: mm.dot.length + ' đợt · M0 ' + soVN_(mm.m0) + ' đ' });
      var ghe = docBang_('NT2', 'ghe_tham').concat(docBangSheet_('NT2', 'ghe_tham_one')).filter(function (r) { var d = ngayISO_(r.ngay); return d >= tu && d <= den && (kv.het || khopNguoi_(r.sale, ng) || khopNguoi_(r.nguoi_tao, ng)); }).length;
      so.push({ n: 'Lượt ghé thăm', v: ghe });
    } else if (kieuNV_(ng.chuc_vu) === 'giao') {
      var hdG = bang_('NT3', 'hoa_don_gan_day').filter(function (r) { var d = ngayISO_(r.ngay); return d >= tu && d <= den && khopNguoi_(r.nguoi_giao, ng); }), gg = bckGom_(hdG);
      so.push({ n: 'Doanh số giao tuần', v: gg.tien, k: 'tien' }, { n: 'Cửa hàng đã giao', v: Object.keys(gg.ch).length });
    }
    so.push({ n: 'Việc xong trong tuần', v: xongKy.length }, { n: 'Việc đang trễ hạn', v: treKy.length, canh: treKy.length > 0 });
    return { so: so, thieu: thieu };
  }
  // ---- THÁNG ----
  var muc = {};
  var kpi = {}; try { kpi = kpiToi_({ vai: 'chu' }, { thang: ky, nv_id: ng.id }); } catch (e) {}
  var kpiSo = [];
  if (kpi.ok) { if (kpi.trong_tam) kpiSo.push(bckKpiDong_(kpi.trong_tam, true)); kpi.chi_so.forEach(function (x) { kpiSo.push(bckKpiDong_(x)); }); }
  muc.kpi = { so: kpiSo };
  muc.van_de = { so: [{ n: 'Lượt "Hỗ trợ / phản hồi gấp" đã gửi', v: docBangSheet_('NT7', 'bao_cao_one').filter(function (r) { return r.loai === 'gap' && r.nv_id === ng.id && String(r.ngay).slice(0, 7) === ky; }).length }] };
  muc.toi_uu = { so: [{ n: 'Việc giao xong đúng hạn', v: (bt.dung_han || 0) + '/' + (bt.viec || 0) }, { n: 'Việc đang trễ hạn', v: treKy.length, canh: treKy.length > 0 }, { n: 'Ngày nộp báo cáo cuối ngày', v: (bt.nop || 0) + '/' + (bt.ngay_lam || 0) }] };
  if (!kd) {
    muc.viec = { so: [{ n: 'Việc xong trong tháng', v: xongKy.length }], bang: { cot: ['Việc', 'Hạn', 'Trạng thái'], dong: xongKy.slice(0, 30).map(function (r) { return [r.viec, ngayISO_(r.han), r.trang_thai]; }) } };
    return { muc: muc, thieu: '' };
  }
  var hd = bckHD_(kv, tu, den), g = bckGom_(hd), thP = bckThangTruoc_(ky), kP = bckKhoang_('thang', thP), gP = bckGom_(bckHD_(kv, kP[0], kP[1])), thieuP = kP[0] < duTu;
  var mm = bckMoMoi_(ng, kv, tu, den), mmP = bckMoMoi_(ng, kv, kP[0], kP[1]);
  var a = mm.dot.filter(function (x) { return /^A/i.test(x.loai || ''); }), b = mm.dot.filter(function (x) { return !/^A/i.test(x.loai || ''); });
  var sum = function (l, f) { return l.reduce(function (s, x) { return s + (x[f] || 0); }, 0); };
  var dongMM = function (l) { return l.map(function (x) { return [x.ngay, x.ch, x.nhom || '', x.sale, Math.round(x.m0)]; }); };
  muc.ma_moi = { so: [{ n: 'Đợt mở mã mới vào điểm cũ', v: b.length }, { n: 'M0 thuần', v: sum(b, 'm0'), k: 'tien' }], bang: { cot: ['Ngày', 'Cửa hàng', 'Nhóm mã', 'Sale', 'M0'], dong: dongMM(b) } };
  muc.diem_moi = { so: [{ n: 'Điểm bán mới (đợt loại A)', v: a.length }, { n: 'M0 thuần', v: sum(a, 'm0'), k: 'tien' }, { n: 'Tổng mở mới (A + B) so mốc ' + soVN_(MOC_MO_MOI) + ' đ', v: Math.round(sum(mm.dot, 'm0') * 100 / MOC_MO_MOI) + '%' }], bang: { cot: ['Ngày', 'Cửa hàng', 'Nhóm mã', 'Sale', 'M0'], dong: dongMM(a) } };
  var doiCH = {}; hd.forEach(function (r) { if (r.tinh_trang === 'Doi') cong_(doiCH, r.cua_hang, so_(r.so_luong)); });
  muc.doi = { so: [{ n: 'SL giao / SL đổi', v: soVN_(g.giao) + ' / ' + soVN_(g.doi) }, { n: 'Tỉ lệ đổi / giao', v: tl_(g.doi, g.giao) + '%', canh: tl_(g.doi, g.giao) > 25 }, { n: 'Tỉ lệ đổi tháng trước', v: thieuP ? '❓ thiếu dữ liệu' : tl_(gP.doi, gP.giao) + '%' },
    { n: 'Tiền thu hồi', v: Math.round(g.thu), k: 'tien' }, { n: 'SL tặng', v: g.tang }, { n: 'Hủy', v: '❓ hủy ghi ở kho, chưa tách theo cửa hàng' }],
    bang: { cot: ['Cửa hàng đổi nhiều nhất', 'SL đổi'], dong: sapGiam_(doiCH, 15) } };
  muc.cong_no = { so: [{ n: 'HĐ giao ghi "Chưa thanh toán"', v: Math.round(g.no), k: 'tien' }, { n: 'Số cửa hàng còn nợ', v: Object.keys(g.noCH).length }],
    bang: { cot: ['Cửa hàng', 'Chưa thanh toán (đ)'], dong: sapGiam_(g.noCH, 20).map(function (x) { return [x[0], Math.round(x[1])]; }) }, gc: 'Theo cột Thanh toán trên hóa đơn ship trong tháng — không thay sổ công nợ kế toán.' };
  var chs = Object.keys(g.ch).concat(Object.keys(gP.ch).filter(function (c) { return g.ch[c] == null; }));
  var dongCH = function (c) { return [c, Math.round(g.ch[c] || 0), thieuP ? '❓' : Math.round(gP.ch[c] || 0), thieuP ? null : pt_(g.ch[c] || 0, gP.ch[c] || 0)]; };
  var tot = Object.keys(g.ch).filter(function (c) { return g.ch[c] > 0; }).sort(function (x, y) { return g.ch[y] - g.ch[x]; }).slice(0, 30);
  var yeu = Object.keys(g.ch).filter(function (c) { return tot.indexOf(c) < 0 && g.ch[c] > 0; }).sort(function (x, y) { return g.ch[x] - g.ch[y]; }).slice(0, 30);
  var mat = thieuP ? null : Object.keys(gP.ch).filter(function (c) { return gP.ch[c] > 0 && !(g.ch[c] > 0); });
  var sumCH = function (l, o) { return l.reduce(function (s, c) { return s + (o[c] || 0); }, 0); };
  muc.tot30 = { so: [{ n: 'Doanh số 30 điểm tốt nhất', v: Math.round(sumCH(tot, g.ch)), k: 'tien' }, { n: 'Cùng 30 điểm tháng trước', v: thieuP ? '❓ thiếu dữ liệu' : Math.round(sumCH(tot, gP.ch)), k: thieuP ? '' : 'tien' }],
    bang: { cot: ['Cửa hàng', 'Tháng này', 'Tháng trước', '±%'], dong: tot.map(dongCH) } };
  muc.yeu30 = { so: [{ n: 'Doanh số 30 điểm yếu nhất', v: Math.round(sumCH(yeu, g.ch)), k: 'tien' }, { n: 'Điểm tháng trước có bán, tháng này chưa bán', v: mat ? mat.length : '❓ thiếu dữ liệu tháng trước', canh: !!(mat && mat.length) }],
    bang: { cot: ['Cửa hàng', 'Tháng này', 'Tháng trước', '±%'], dong: yeu.map(dongCH) } };
  var m1 = mmP.dot; // đợt mở tháng trước → M1 = doanh số tháng này của mã đó
  muc.dt_ma_moi = { so: [{ n: 'Đợt mở tháng ' + nhanThang_(thP) + ': M0', v: Math.round(sum(m1, 'm0')), k: 'tien' }, { n: 'Cùng các đợt đó: M1 (tháng này)', v: Math.round(sum(m1, 'm1')), k: 'tien' }, { n: 'Giữ được', v: sum(m1, 'm0') ? Math.round(sum(m1, 'm1') * 100 / sum(m1, 'm0')) + '%' : '—' }],
    bang: { cot: ['Cửa hàng', 'Nhóm mã', 'Sale', 'M0 (' + nhanThang_(thP) + ')', 'M1 (' + nhanThang_(ky) + ')'], dong: m1.map(function (x) { return [x.ch, x.nhom || '', x.sale, Math.round(x.m0), Math.round(x.m1)]; }) } };
  var loi = bang_('NT3', 'loi_hoa_don').filter(function (r) { var d = ngayISO_(r.ngay); return d >= tu && d <= den && (kv.het || kv.ch[bo_dau_(r.cua_hang)]); });
  muc.van_de.so.push({ n: 'Lỗi hóa đơn ở cửa hàng ' + (kv.het ? 'toàn kênh' : 'mình quản lý'), v: loi.length }, { n: 'Lỗi chưa sửa', v: loi.filter(function (r) { return !/da sua|xong/.test(bo_dau_(r.trang_thai)); }).length });
  var ghe = docBang_('NT2', 'ghe_tham').concat(docBangSheet_('NT2', 'ghe_tham_one')).filter(function (r) { var d = ngayISO_(r.ngay); return d >= tu && d <= den && (kv.het || khopNguoi_(r.sale, ng) || khopNguoi_(r.nguoi_tao, ng)); }).length;
  muc.toi_uu.so.push({ n: 'Lượt ghé thăm', v: ghe });
  return { muc: muc, thieu: thieu };
}
function bckKpiDong_(x, tam) { return { n: (tam ? '★ ' : '') + x.ten, v: x.k === 'tien' ? Math.round(x.dat) : x.dat, k: x.k === 'tien' ? 'tien' : '', mt: x.mt, pt: x.pt }; }
/** Các đợt mở mới (Dot_mo_ma) có ngày mở trong khoảng, theo khu vực. */
function bckMoMoi_(ng, kv, tu, den) {
  var th = {}; th[tu.slice(0, 7)] = 1; th[den.slice(0, 7)] = 1; var dot = [];
  Object.keys(th).forEach(function (t) { var r = {}; try { r = dsMoMoi_(t, kv.het ? null : ng); } catch (e) {} (r.cua || []).forEach(function (x) { if (x.ngay >= tu && x.ngay <= den) dot.push(x); }); });
  return { dot: dot, m0: dot.reduce(function (s, x) { return s + x.m0; }, 0) };
}

/** API xem 1 kỳ: {kieu:'tuan'|'thang', ky, nv_id?}. */
function bcKy_(nv, p) {
  var q = bcNguoi_(nv, p.nv_id); if (!q.ok) return q; var ng = q.ng, nay = homNay_();
  var kieu = p.kieu === 'thang' ? 'thang' : 'tuan';
  var ky = kieu === 'tuan' ? (/^\d{4}-W\d{2}$/.test(p.ky || '') ? p.ky : tuanISO_(nay)) : (/^\d{4}-\d{2}$/.test(p.ky || '') ? p.ky : nay.slice(0, 7));
  var ma = (kieu === 'tuan' ? 'W:' : 'M:') + ky;
  var bc = docBangSheet_('NT7', 'bao_cao_one').filter(function (r) { return r.nv_id === ng.id && r.ma_viec === ma; });
  var nop = bc.filter(function (r) { return r.loai === kieu; }).slice(-1)[0];
  var tl = bc.filter(function (r) { return r.loai === 'tl'; }).map(bcGon_);
  var tuongLai = kieu === 'tuan' ? ky > tuanISO_(nay) : ky > nay.slice(0, 7);
  var so = {}; if (!tuongLai) { try { so = demBoc_('bck|' + ng.id + '|' + kieu + '|' + ky, ky < (kieu === 'tuan' ? tuanISO_(nay) : nay.slice(0, 7)) ? 21600 : 1800, function () { return bckSo_(ng, kieu, ky); }); } catch (e) { so = { loi_so: String(e.message || e) }; } }
  // Kế hoạch của kỳ (NT7.ke_hoach_one, người đó tự lập) + số việc Sổ ngày gắn với từng mục tiêu
  var sn = docBang_('NT7', 'so_ngay_one');
  var keHoach = docBang_('NT7', 'ke_hoach_one').filter(function (r) { return khopNguoi_(r.nguoi_tao, ng) && r.trang_thai !== 'Bỏ' && r.ky === (kieu === 'tuan' ? 'Tuần' : 'Tháng') && r.ky_gia_tri === ky; })
    .map(function (r) { var g = sn.filter(function (x) { return x.ke_hoach_ma === r.ma && x.trang_thai !== 'Đã xóa'; }); return { ma: r.ma, muc_tieu: r.muc_tieu, chi_so_do: r.chi_so_do, tt: r.trang_thai, ghi_chu: r.ghi_chu, so_viec: g.length, so_xong: g.filter(function (x) { return x.xong === '1'; }).length }; });
  var mau = kieu === 'thang' ? (bckLaKD_(ng) ? BCK.MUC_KD : BCK.MUC_CHUNG) : null;
  var viet = {}; if (nop && kieu === 'thang') { try { viet = JSON.parse(nop.noi_dung || '{}'); } catch (e) {} }
  return { ok: true, kieu: kieu, ky: ky, ma: ma, han: bckHan_(kieu, ky), la_toi: ng.id === nv.id, ql: bcLaQL_(nv), nguoi: { id: ng.id, ten: ng.ten || ng.ten_goi, chuc_vu: ng.chuc_vu },
    mau: mau ? mau.map(function (m) { return { k: m[0], ten: m[1] }; }) : null, so: so, ke_hoach: keHoach, tuong_lai: tuongLai,
    nop: nop ? { luc: String(nop.luc).replace('T', ' ').slice(0, 16), ngay: String(nop.ngay).slice(0, 10), da_lam: nop.da_lam, vuong: nop.vuong, mai: nop.mai, viet: viet, tre: bckHan_(kieu, ky) >= BCK.TU && String(nop.ngay).slice(0, 10) > bckHan_(kieu, ky), tep: nop.tep_id ? { id: nop.tep_id, ten: nop.tep_ten } : null } : null, tl: tl };
}
/** API nộp kỳ: {kieu, ky, da_lam, vuong, mai} (tuần) hoặc {kieu:'thang', ky, viet:{k:{kq,kh}}}. Chỉ chính người đó nộp. */
function bcKyGui_(nv, p) {
  var kieu = p.kieu === 'thang' ? 'thang' : 'tuan', ky = String(p.ky || '');
  if (kieu === 'tuan' ? !/^\d{4}-W\d{2}$/.test(ky) : !/^\d{4}-\d{2}$/.test(ky)) return { ok: false, loi: 'Sai kỳ.' };
  var nd = '', daLam = '', vuong = '', mai = '';
  if (kieu === 'tuan') { daLam = String(p.da_lam || '').trim().slice(0, 4000); vuong = String(p.vuong || '').trim().slice(0, 3000); mai = String(p.mai || '').trim().slice(0, 3000); if (!daLam) return { ok: false, loi: 'Ghi "Đã làm được" trước khi nộp.' }; }
  else {
    var v = p.viet || {}, o = {}, co = false;
    Object.keys(v).slice(0, 12).forEach(function (k) { if (!/^[a-z0-9_]+$/.test(k)) return; var kq = String((v[k] || {}).kq || '').trim().slice(0, 2500), kh = String((v[k] || {}).kh || '').trim().slice(0, 2500); if (kq || kh) { o[k] = { kq: kq, kh: kh }; co = true; } });
    if (!co) return { ok: false, loi: 'Viết ít nhất 1 mục trước khi nộp.' };
    nd = JSON.stringify(o);
    if (nd.length > 45000) return { ok: false, loi: 'Báo cáo quá dài.' };
  }
  var tep = null; if (p.tep) { tep = bcLuuTep_(p.tep, nv); if (!tep.ok) return tep; }
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = bcTab_(), ma = 'BC' + Utilities.formatDate(new Date(), ONE_TZ_(), 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    var o2 = { ma: ma, luc: bayGio_(), ngay: homNay_(), nv_id: nv.id, nguoi_bc: nv.ten_goi || nv.ten, nguoi: nv.ten || nv.ten_goi, vai: nv.vai, loai: kieu,
      ma_viec: (kieu === 'tuan' ? 'W:' : 'M:') + ky, ten_viec: (kieu === 'tuan' ? 'Báo cáo tuần ' : 'Báo cáo tháng ') + ky, noi_dung: nd, da_lam: daLam, vuong: vuong, mai: mai,
      tep_ten: tep ? tep.ten : '', tep_id: tep ? tep.id : '', tep_mime: tep ? tep.mime : '' };
    sh.appendRow(BC.COT.map(function (c) { return o2[c]; }));
    demMoi_('NT7.bao_cao_one');
  } finally { lock.releaseLock(); }
  return { ok: true, ma: ma };
}
/** Kỳ chưa nộp đã quá hạn (dùng cho chuông cá nhân). */
function bckChuaNop_(ng) {
  if (!bcPhaiBC_(ng)) return [];
  var nay = homNay_(), bc = docBangSheet_('NT7', 'bao_cao_one').filter(function (r) { return r.nv_id === ng.id && (r.loai === 'tuan' || r.loai === 'thang'); });
  var co = {}; bc.forEach(function (r) { co[r.ma_viec] = 1; });
  var ra = [];
  for (var i = 1; i <= 4; i++) { var w = tuanISO_(ngayCong_(nay, -7 * i)), h = bckHan_('tuan', w); if (h >= BCK.TU && h < nay && !co['W:' + w]) ra.push({ kieu: 'tuan', ky: w, han: h }); }
  var thT = bckThangTruoc_(nay.slice(0, 7)), hT = bckHan_('thang', thT); if (hT >= BCK.TU && hT < nay && !co['M:' + thT]) ra.push({ kieu: 'thang', ky: thT, han: hT });
  var w0 = tuanISO_(nay), h0 = bckHan_('tuan', w0); if (h0 === nay && !co['W:' + w0]) ra.push({ kieu: 'tuan', ky: w0, han: h0, hom_nay: true });
  return ra;
}
