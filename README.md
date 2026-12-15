# 雲月閣 · Vân Nguyệt Các

Trình xem model PMX và chuyển động VMD chạy ngay trên trình duyệt (cài được như app).

## Đưa lên GitHub Pages
1. Tạo repo, tải **tất cả** file trong thư mục này lên, giữ nguyên cấu trúc thư mục:
   `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `loading.webp`, và thư mục `mods/` (gồm `mod-core.js`, `mod-store.js`, `mod-ui.js`, `README-VNMOD.md`, `sample-ocean.vnmod`).
   Thư mục `tests/` không cần để trên web, nhưng có thể giữ để kiểm thử.
2. Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
3. Mở `https://<tên>.github.io/<repo>/`.

## Cài như app
- Android/Chrome: menu ⚙️ → **Cài app** (hoặc menu trình duyệt → Cài đặt ứng dụng).
- iPhone/Safari: nút Chia sẻ → **Thêm vào Màn hình chính**.

## Offline
Lần đầu phải mở khi có mạng để trình duyệt lưu thư viện. Sau đó mở lại không cần mạng.
Thư viện vật lý Rigid body (Ammo.js, MMDPhysics) được tải sẵn ngay lần đầu mở app, nên dùng offline không cần bật "Rigid" trước. Dịch tên mục luôn cần mạng.

## Cập nhật bản mới
Sau khi sửa bất kỳ file nào, tăng số trong `const V = 'vnc-vNN'` ở `sw.js` (ví dụ `vnc-v15`) để máy người dùng lấy bản mới. Khi có bản mới, app báo "Đã có bản mới... Tải lại trang" thay vì tự tải lại (để không mất model đang mở).

## Lưu ý
Model chứa nội dung 18+ cần người dùng tự mở từ máy của họ; app có cổng xác nhận 18+.

## Quản lý Mod và đọc gói nén
- Bấm nút 🧩 trên thanh công cụ để mở Quản lý Mod.
- Có thể đọc danh sách tệp trong `.zip`, `.rar` (RAR5) và `.7z`; lần đầu đọc RAR/7Z cần mạng để tải 7z-wasm.
- Chọn **Đọc gói ZIP / RAR5 / 7Z** để xem cấu trúc, dung lượng, đường dẫn đáng ngờ và các tài nguyên model/texture/chuyển động.
- Chọn **Nhập gói mod** để thử cài gói có `manifest.json` đúng chuẩn VNMOD; gói mod game/MMD thông thường không tự biến thành VNMOD.
- Gói MMD có PMX/PMD/VMD có thể thử mở bằng nút **Mở file** ở thanh công cụ.
- Bật/tắt từng mod, tìm kiếm, lọc, xuất, xoá, sao lưu và khôi phục.
- Định dạng và cách tạo mod: xem `mods/README-VNMOD.md`.
- Mod không chứa mã chạy. Quyền hiện có: `theme` (đổi màu giao diện), `pose` (thêm tư thế), `camera` (thêm góc nhìn) và `light` (đổi độ sáng).

## Kiểm thử
```
node tests/mod-core.test.js
JSZIP_PATH=<đường dẫn thư mục jszip> node tests/mod-store.test.js
JSZIP_PATH=<đường dẫn thư mục jszip> node tests/mod-ui.smoke.js
```

## Thông tin & công cụ (nút ⓘ)
- Thông tin cảnh: tên model, số đỉnh, mặt, vật liệu, xương, morph, texture, số key chuyển động.
- Chế độ thao tác: Camera (kéo để xoay góc nhìn), Xoay xương, hoặc IK.
- Hiệu năng: bật/tắt số FPS ở góc trên bên trái (lưu lại cho lần mở sau).
- Vật lý: xem trạng thái Rigid và bật/tắt. Trọng lực và độ cứng chưa chỉnh được (cần kiểm tra thư viện vật lý trước).
- Camera chuyển động: chọn camera có trong gói của model đang mở, hoặc tắt camera.
- Góc nhìn (FOV): chỉnh độ rộng camera.
- Chia sẻ ảnh: chụp rồi mở bảng chia sẻ của Android (hoặc tải về nếu không hỗ trợ).
- Tải tư thế `.vpd`: đặt góc xoay của các xương trùng tên trong model.

## Mod từ cảnh
- Quản lý Mod → Tạo mod từ cảnh: lưu màu, tư thế và góc nhìn hiện tại thành mod dữ liệu, xem trước rồi cài.

## Màn hình chào
- Khi chưa có model, hiện thẻ chào với các nút Mở file, Quản lý Mod, Hướng dẫn. Có số gói trong thư viện nếu có. Tự ẩn khi đã nạp model.

## Cảnh báo 18+ và khóa mở
- App mở ở chế độ an toàn. Muốn hiện nội dung 18+ (nút 18+ hoặc nút "Hiện nội dung 18+" ở cảnh báo model), phải tick đủ 18 tuổi và nhập **khóa số**. Không có khóa thì mọi mục 18+ vẫn ẩn.
- Khóa mở chỉ có hiệu lực trong phiên đang mở, mở lại app phải nhập lại. Bấm nút 18+ lần nữa để quay về chế độ an toàn.
- Trong tab 18+ có thêm: **🔒 Khóa lại** (khóa ngay), **Tự khóa** (tắt, 5, 10 hoặc 30 phút không thao tác), **Chỉ ★** (chỉ hiện mục đã đánh dấu sao), **Đổi khóa** (cần nhập khóa hiện tại, khóa mới 4 đến 12 chữ số, chỉ lưu dạng băm trên máy) và **🔍 Soi** (chế độ soi chi tiết đầy đủ).
- Chất lượng: thêm mức **Cực cao** (pixel ratio tới 3, texture tới 4096). Texture dùng mipmap + anisotropy (sắc nét khi nghiêng / zoom sát). Camera mượt hơn, cho phép zoom sát hơn.
- Tab **Trang phục**: tự quét morph (type 8 + từ khóa Trung/Nhật/Anh), nhóm động, preset Mặc đủ / Đồ lót / Nude. Hỗ trợ wildcard `*`.
- **Chế độ Soi** (🔍): ép Cực cao, FOV hẹp, zoom sát, camera mượt hơn, ẩn UI. Bật/tắt từ tab 18+ hoặc Trang phục; thoát sẽ khôi phục góc máy và chất lượng cũ.
- **Mobile UX**: nút trang phục / 18+ to hơn (min 42–48px), feedback toast khi đổi.
- **Tự nhận 18+**: heuristic mềm + material; hiện thống kê khi mở tab 18+; dùng `isAdMat` thống nhất.
- **Lịch sử**: ↶/↷ morph + trang phục (MHIST), Ctrl+Z / Ctrl+Shift+Z.
- **Mobile UX**: nút/checkbox to hơn, preset Cởi ngoài / Đồ lót / Nude, toast phản hồi mỗi lần chạm.
- **Nhận diện 18+**: mở rộng từ khóa + heuristic mềm (chỉ bật khi model đã có tín hiệu cứng); quét morph + vật liệu khi nạp model.

- Quên khóa đã đổi: xóa dữ liệu trang trong trình duyệt để về khóa mặc định trong mã.
- Nhập sai 5 lần sẽ bị tạm khóa 30 giây, các lần sau lâu hơn.
- Trong mã chỉ lưu mã băm SHA-256 của khóa, không lưu khóa dạng chữ. Đổi khóa: sửa hằng `K18` trong `index.html` bằng SHA-256 của `vnc18:<khóa mới>`, rồi chạy `node tests/gate18.test.js` (sửa số khóa trong test cho khớp).
- Lưu ý: app chạy hoàn toàn trên máy người dùng nên khóa này là rào chắn mềm, ngăn mở nhầm hoặc trẻ em bấm bừa, không chống được người biết sửa mã.
- Các hộp xác nhận (xóa combo, xóa thư viện...) giờ là hộp thoại trong app, không còn dùng confirm()/alert() của trình duyệt vốn hay bị chặn trên PWA.

## Tiến độ nạp và đặt lại
- Khi nạp model, thanh tiến độ hiện phần trăm thật: giải nén zip (số file), đọc PMX (phần trăm giải nén), và tải texture (số texture).
- Nút "Reset toàn bộ về lúc mở file" (trong ⓘ, mục Đặt lại) đưa morph, tư thế, IK, ẩn/hiện vật liệu, camera và vật lý về trạng thái lúc mở file. Cài đặt chung không đổi.


## Bộ đọc 3DMigoto (v42+)
- Bấm **3DM** → tab **Mod** nạp package body/bikini, tab **Gốc** nạp dump full (có Face/Head).
- Tool tự ghép: **Face từ Gốc**, **Body từ Mod**, Hair ưu tiên Mod.
- **Áp vào PMX đang mở**: body 3DM đè lên model PMX gốc (ẩn body cũ). Face + xương + VMD vẫn chạy từ PMX.
- Hỗ trợ HSR Position/Blend/Texcoord.buf + IB; DDS DXT1/DXT5 và BC7 khi bộ giải mã tải được. File VB/FMT classic hiện được nhận diện và báo rõ nhưng chưa có parser dựng mesh riêng.
- Xuất GLB được. Body overlay chưa skin theo xương (bản tiếp theo sẽ cải thiện).



## v58 – ổn định bộ đọc 3DMigoto
- Chia nhỏ xử lý vertex và index để giảm thời gian khóa luồng giao diện trên Android.
- Giới hạn kích thước giải nén và số vertex theo thiết bị để tránh cạn RAM.
- Chặn thao tác nạp/dựng trùng đồng thời.
- Giải phóng geometry/material cũ khi dựng lại để giảm rò rỉ GPU.
- Giảm antialias và pixel ratio trên điện thoại để hạ tải GPU.
- Ghi rõ khi package chỉ có VB/FMT classic vì parser hiện chỉ dựng HSR BUF/IB.
