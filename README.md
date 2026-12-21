# NemThanh One

App hợp nhất 6 phòng ban NemThanh (V-261209-01). Chạy SONG SONG hệ cũ, không đụng hệ cũ.

| Phần | Ở đâu |
|---|---|
| Backend dữ liệu | `gas/` — Apps Script MỚI "NemThanh-One-API" (clasp, scriptId trong `gas/.clasp.json`) |
| App web | `docs/` — GitHub Pages (repo công khai dovantoanai-ui/nemthanh-one), gọi thẳng Apps Script mới |
| Dữ liệu | 8 sổ NT1–NT8 trong Drive "NemThanh One — Dữ liệu" (mã trong `gas/00_cau_hinh.js`) |

## Luật
- Sheet cũ CHỈ ĐỌC (`soCu_` chỉ gọi `getValues`). Mọi ghi vào sổ NT. Kiểm: `grep -n "soCu_" gas/*.js` không có setValue/append.
  - **Ngoại lệ duy nhất** (anh duyệt 19/12/2026, V-261219-07): Kiểm tồn THÊM dòng vào tab `Kiem_ton` Sheet "Lên đơn máy" (`ONE.LEN_DON_GHI`, chỉ `gas/26_kiem_ton.js`; chưa có tab thì tạo; không sửa / xóa dòng có sẵn). Từ 19/12 chiều One KHÔNG ghi `Khong_len_don` nữa. Kiểm: `node test/kiem-ton.test.js` ca 8.
- Không hardcode SP/NV: nhân viên chép từ MasterData `DM_NhanVien` → NT1.nhan_vien.
- Không PIN / token / khóa trong mã: PIN băm + muối ở NT8.nguoi_dung, khóa ký phiên tự sinh trong Script Properties.

## Cài lần đầu (anh)
1. Mở Apps Script `NemThanh-One-API` → chọn hàm `caiDat` → Chạy → Cho phép quyền. Nhật ký thực thi in MÃ KHỞI TẠO.
2. Mở app → màn "Khởi tạo tài khoản Chủ": chọn tên anh, nhập mã, đặt PIN.
3. Danh mục → đặt PIN tạm cho từng người, gán phòng ban.

## Deploy
- Backend: `cd gas && clasp push -f && clasp deploy -i <deploymentId> -d "<ghi chú>"` (giữ nguyên URL).
- Web: sửa file trong `docs/` → `git push` → GitHub Pages tự cập nhật sau ~1 phút.
- Quay lại bản trước: `clasp deploy -i <deploymentId> -V <số bản cũ>` · `git revert <commit>` rồi push.

## Đồng bộ
`chayDongBo` chạy mỗi 10 phút (trigger do `caiDat` tạo). Bảng ánh xạ cũ → mới: `DONG_BO` trong `gas/00_cau_hinh.js`, chép ra NT8.anh_xa. Nhật ký: NT8.log_dong_bo.

## Nhật ký sửa
| Ngày | Mã việc | Sửa gì | Phiên bản |
|---|---|---|---|
| 15/12/2026 | V-261215-07 | Mở app **không còn đứng im** ở "Đang mở NemThanh One…": `api()` giới hạn chờ 30 giây / lần (AbortController); `batDau` lỗi thì hiện `manLoiMo` (lý do + Thử lại / Đăng nhập lại) thay vì `return` im lặng; bắt `error` / `unhandledrejection` lúc đang mở; chốt 20 giây (app.js) + 25 giây (index.html, khi app.js không tải được). | app v38 |
| 15/12/2026 | V-261215-12 | Mở lại app **không bắt đăng nhập lại**: lệnh `toi` (chạy mỗi lần mở app) trả phiên mới 30 ngày, app lưu lại (`giuPhien`, bỏ qua khi đang xem thay). Phiên tạo trước @45 chỉ sống 12 giờ — đó là lý do bị hỏi lại. | API @48 (0.22.0), app v39 |
| 15/12/2026 | V-261215-13 | Ô **Cửa hàng gợi ý** gõ không dấu (`ganGoiYCH`, khớp mọi chữ đã gõ, tối đa 40): Lên đơn nhanh trước gắn sai mã datalist (`dlch` ≠ `dl_ch`) nên không ra gợi ý; form nhập mới cũng dùng khung này thay datalist. | app v39 |
| 16/12/2026 | V-261216-07 | Bảng dữ liệu **mất chữ T đầu** ("Toàn" → "oàn", "Thường" → "hường"): ô bảng dùng `replace('T',' ')` cho mọi chữ để đổi ngày giờ ISO → chỉ đổi khi ô là ngày giờ `YYYY-MM-DDT…`. (Commit 50d8d17 ghi nhầm mã V-261216-01.) | app v40 |
| 16/12/2026 | V-261216-10 | **Trang Việc gộp** (bỏ "Việc của tôi"): tab Tất cả / Được giao / Tôi giao / Toàn công ty (Chủ) — `viec_trang` (gas/25_viec.js). **Quyền theo người giao** kiểm ở máy chủ (`viecKiemSua_`): người nhận chỉ Nhận việc / Báo xong (→ "Chờ duyệt") / Xin gia hạn / Phản hồi; người giao + Chủ: Xác nhận hoàn thành / Làm lại / Bổ sung (nối ghi chú, đổi hạn, đổi người) / Hủy / Mở lại. Kỷ luật: giờ xong = lúc Báo xong. Chuông nhắc người giao khi có việc chờ duyệt. Việc hệ cũ chỉ xem. | API @49 (0.23.0), app v41 |
| 16/12/2026 | V-261216-12 | **Việc hệ cũ điều chỉnh trên One**: đổi trạng thái / hạn / người nhận / ghi chú ghi vào NT7.`viec_cu_one` (1 dòng / mã), `docBang_('NT7','viec')` phủ lên khi đọc (`viecCuPhu_`) → mọi màn (Việc, chuông, Báo cáo) thấy trạng thái mới; Sheet + bot Telegram cũ KHÔNG sửa. Quyền như việc One (`viecKiemSua_`). Chủ: "Đóng hàng loạt việc hệ cũ" (chọn nhiều → Hoàn thành / Hủy). Lệnh `viec_cu_sua`. | API @50 (0.24.0), app v42 |
| 16/12/2026 | V-261216-14 | **Form Giao việc**: người nhận hiện họ tên — chức vụ, gõ không dấu (`ganGoiYNV`, nguồn `ds_chon.nguoi_ct` từ danh mục NV), chọn xong tự điền Phòng / bộ phận + Khối (sửa được), lưu vẫn tên gọi; **📎 đính kèm file** (`ghi` nhận `tep`, lưu Drive qua `bcLuuTep_`, cột viec_one tep_ten/tep_id/tep_mime), mở bằng `viec_tep` chỉ người giao / người nhận / Chủ. | API @51 (0.25.0), app v43 |
| 17/12/2026 | V-261217-01 | **Mở lại app không bắt đăng nhập lại** (gốc thật của lỗi treo "Đang mở" 15/12): dòng khởi động `S.tok ? batDau() : manDangNhap()` nằm giữa app.js → mở lại vẽ ngay từ dữ liệu nhớ gọi `nutXemThay` → `layGoc` (const khai báo sau) → lỗi TDZ → màn lỗi → anh bấm Đăng nhập lại. Dời khởi động xuống cuối file. | app v44 |
| 17/12/2026 | V-261217-03 | **Báo cáo tiến độ việc giao**: cột `bao_cao` (Không / Hằng ngày / Hằng tuần) ở viec_one + viec_cu_one; tab NT7 `tien_do_viec_one`; lệnh `td_gui` (nội dung, %, file); hạn 21:00 (ngày, bỏ CN) / 21:00 thứ Bảy (tuần); chuông nhắc người nhận từ 16:00, báo người giao khi quá hạn; chỉ nhắc, không phạt. | máy chủ @52 · app v45 |
| 17/12/2026 | V-261217-08 | **Tab 📊 Tổng hợp** ở trang Việc (Chủ + người đã giao việc): 1 cần xử lý ngay · 2 theo người nhận (đang mở / quá hạn / chờ duyệt / chưa báo TĐ / xong 30 ngày / % đúng hạn) · 3 theo khối (bấm = lọc) · 4 báo tiến độ · 5 hạn sắp tới; bấm số → tab 🔎 danh sách thao tác được. Tính tại máy từ `viec_trang`, không thêm Sheet. | app v46 |
| 17/12/2026 | V-261217-09 | **Báo chuông khi người nhận phản hồi việc** (anh chốt "Cả việc QL giao"): Phản hồi 💬 · Nhận việc 👍 · Báo xong ✅ · Xin gia hạn ⏳ · Cập nhật tiến độ 📈 → thông báo cá nhân cho người giao + mọi vai `chu` (`viecBao_` / `viecBaoTT_` ở 25_viec.js; `suaDong_` + `viecCuSua_` bọc ngoài bản gốc `…0_`). Phản hồi hiện trên thẻ việc (`ph`). | máy chủ @53 · app v47 |
| 18/12/2026 | V-261218-01 | **Tổng hợp có chi tiết**: dưới 4 ô "Cần xử lý ngay" liệt kê việc từng nhóm; mục 2 thành "Chi tiết theo người nhận / theo khối" (nút Xem), mỗi nhóm gập / mở, dòng việc bấm mở thẻ đầy đủ. Tách `theViec` + `ganTheViec` dùng chung cho danh sách Việc và Tổng hợp. | app v48 |
| 18/12/2026 | V-261218-03 | **Chữ tối giản cả app**: tải font Inter từ Google Fonts (không chặn trang: media=print → all), khối CSS cuối app.css: chữ gốc 13.5px, tiêu đề 14px, bảng 13px, số tổng 20px, đậm vừa (600); ô nhập giữ 16px. | app.css v37 |
| 18/12/2026 | V-261218-06 | **Bảng việc kẻ ô + tích hàng loạt**: `bangViec` / `ganBang` (cột tick · Việc · Người nhận · Trạng thái · Hạn · Tiến độ · 💬; bấm tên mở thẻ dưới dòng) dùng cho trang Việc + Tổng hợp; thanh dính "Đã chọn n việc" → Xác nhận hoàn thành / Hủy qua lệnh `viec_sua_nhieu` (One ghi 1 lần + hệ cũ qua `viecCuSua0_`); quyền xét từng việc, QL làm hàng loạt được với việc mình giao. Chữ nhỏ hơn: gốc 12.5px, bảng 12px. | máy chủ @54 · app v49 · css v38 |
| 18/12/2026 | V-261218-07 | **Chuông: ✓ Đã đọc** từng mục nhắc cá nhân + "Đánh dấu đã đọc hết": khóa `cn:<băm nội dung + ngày nếu quá hạn>` lưu ở `thong_bao_doc_one`; đã đọc thì không đếm số đỏ; đổi trạng thái (hoặc việc quá hạn sang ngày mới) thì hiện lại. | máy chủ @54 · app v49 |
| 21/12/2026 | V-261221-02 | **Mở "Hóa đơn giao (nhập mới)" cho NV giao vận** (anh: "làm để giao vận nhập hóa đơn vào"): thêm `'moi_nguoi'` vào mục menu giao-van; máy chủ vốn đã cho vai nv ghi `hoa_don_one`. Ghi vào NT3 `hoa_don_one`, không ghi Sheet hóa đơn app cũ. | app v53 |
| 15/12/2026 | V-261215-06 | **Kỷ luật việc giao** (văn bản `09_Drafts/quy-dinh-nhan-hoan-thanh-viec-giao_20261215.md`): `viec_one` thêm cột `nhan_luc` / `xong_luc` (đóng dấu ở `suaDong_` → `klMoc_`); `24_ky_luat.js` tính trừ thưởng 100k NV / 300k QL — không nhận trong 24 giờ, mỗi ngày chậm sau hạn; bỏ Chủ nhật; chỉ việc One từ 16/12; Chủ không tính. Route `ky_luat` (Chủ hết · QL cùng phòng ban · NV của mình), mục "Kỷ luật việc giao" mọi phòng ban, chuông cá nhân thêm câu nhắc hạn / số đang trừ. Máy chỉ tính, anh duyệt mới chuyển kế toán. | API 0.21.0 @47 · app v37 |
| 15/12/2026 | V-261215-05 | Chuông thông báo mở / đổi mục Cá nhân–Công ty / xác nhận **tức thì**: vẽ từ số đã có trên máy (`veTB`), hỏi `tb_ds` ở nền (quá 15 giây mới hỏi) rồi vẽ lại nếu hộp còn mở; trước đây mỗi lần mở / đổi mục chờ `tb_ds` 3–5 giây. | app v36 |
| 15/12/2026 | V-261215-04 | **Sắp xếp menu** mỗi người tự xếp theo từng phòng ban: nút "Sắp xếp menu" (thanh bên) / "⚙ Sắp xếp menu" (trong Thêm ▾ trên điện thoại), kéo thả hoặc ↑ ↓, vạch chia thanh (tối đa 5) / Thêm, "Về mặc định". Lưu Script Properties `ONE_MENU_<nv_id>` (route `menu_luu`, chặn khi xem thay), trả kèm `toi.menu`. Chỉ đổi thứ tự, không đổi quyền. Kèm: chặn bấm 2 lần nút Lưu đổi PIN. | API 0.20.2 @46 · app v35 |
| 15/12/2026 | V-261215-03 | Đăng nhập: phiên giữ **30 ngày** (`ONE.PHIEN_GIO` 720; xem thay vẫn 12 giờ `XEM_THAY_GIO`), token gắn dấu PIN `v` → đổi / đặt lại PIN là phiên cũ hết hiệu lực, `doi_pin` trả token mới; đăng nhập chỉ ghi 1 dòng NT8.nguoi_dung (`ghiDongND_`) thay vì cả bảng (5,8 → ~4 giây); app nhớ danh sách tên trên máy (`one_ds_dn`), tăng v CSS 19 → 34. | API 0.20.1 @45 · app v34 |
| 15/12/2026 | V-261215-02 | Thêm mục **Báo cáo AI** (Điều hành, chỉ Chủ): bảng "Tổng quan bộ máy" đọc thẳng Sheet agent-ceo (`ONE.BO_MAY`, chỉ đọc, đệm 10 phút, nút Đọc lại); route `bo_may` nằm sau chốt vai chu ở `09_web.js` + kiểm lại trong `23_bo_may.js`; lọc phòng / tình trạng / tìm, link bấm được. | API 0.20.0 @44 · app v33 |
| 15/12/2026 | V-261209-01 | Đệm + tính sẵn KPI và số báo cáo tuần / tháng (`demBoc_`, `tinhSanTongQuan_`). | API 0.19.3 @43 |
| 19/12/2026 | V-261219-07 | **Kiểm tồn tại quầy** (Giao vận + Kinh doanh, mở cho mọi vai): cửa hàng + ảnh quầy bắt buộc + mỗi SP tồn (≥ 0) + Ít · lên đơn / Nhiều · kiểm đợt sau → NT3.`kiem_ton_one` (ảnh vào thư mục tệp One). SP "Nhiều" → thêm dòng tab `Khong_len_don` (Từ = ngày kiểm, Đến = +2 ngày, Lý do = tồn + link ảnh + mã KT, Người ghi = "<NV> (One)") để máy lên đơn 5h30 bỏ qua tới đợt kiểm sau; lỗi ghi thì vẫn lưu NT3, cột `khong_len_don` ghi LỖI. Hủy dòng kiểm tồn trên One KHÔNG gỡ dòng Khong_len_don — vận đơn xóa tay trên Sheet. Mới: luật `so0`, cờ GHI `canTep` / `sauMa`, ô `anh` (camera), menu m[4] `moi_nguoi`. Thử: `node test/kiem-ton.test.js` 8/8 | 0.29.0 |
| 19/12/2026 | V-261219-07 | Kiểm tồn: nút **🔎 Check đơn** sau ô Cửa hàng — mỗi mã SP: ngày giao gần nhất (62 ngày, chỉ dòng Giao, cộng SL cùng ngày) + cách mấy ngày + SL lần đó; nút "Đưa các mã này vào danh sách kiểm" (mã ngoài danh mục bỏ qua). Máy chủ: `ld_goi_y` THÊM `ma_gan_nhat` (Lên đơn nhanh không đổi). Thử 9/9 | 0.29.1 |
| 19/12/2026 | V-261219-07 | Kiểm tồn **bỏ mức Ít / Nhiều** (anh: "chỉ cần số lượng, về sheet sẽ tự căn cứ số lượng để lên đơn"): form chỉ còn SP + Tồn. Mọi dòng đổ về tab **`Kiem_ton`** Sheet "Lên đơn máy" (Ngày kiểm · Giờ · Cửa hàng · Sản phẩm · Tồn · Người kiểm · Ảnh quầy · Mã phiếu; tự tạo tab, khớp cột theo tiêu đề). Thôi ghi `Khong_len_don`. NT3 cột `muc`/`khong_len_don` → `day_len_don`. Máy lên đơn đọc `Kiem_ton` = việc chat chủ Lên đơn. Thử 9/9 | 0.30.0 |
