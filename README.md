# 月詠殿 · Tsukuyomi-den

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

## Ghép mesh trang phục giữa các PMX (v7)
- Mở model nhân vật làm model đích.
- Bấm **＋ Thêm model** để nạp PMX có trang phục cần lấy.
- Chọn lại nhân vật đích → tab **Trang phục** → mục **Ghép trang phục từ PMX khác** → chọn model nguồn → **Ghép mesh vào model đang chọn**.
- Mesh dùng skeleton của model đích; skin weight được ánh xạ theo tên xương. Nếu thiếu hoặc trùng tên xương cần thiết, app từ chối ghép để tránh mesh biến dạng.
- Nhập morph đỉnh (vertex) thành thanh trượt riêng cho từng mesh quần áo; morph xương được ánh xạ theo tên xương và áp dụng lên skeleton đích.
- Rigid body và joint của PMX nguồn được nhập nếu xương gắn kèm tương thích; khi bật **Rigid**, hệ vật lý của model đích dựng lại với các thân/khớp được ghép. Có thể gỡ mesh và dữ liệu vật lý nhập cùng nó.
- Có thể gỡ từng mesh đã ghép trong danh sách **Mesh đã ghép**. Vật liệu và texture được sao chép sang mesh mới.
- Giới hạn: không tạo xương mới; morph nhóm/flip, UV, material morph chưa được chuyển. Physics cần skeleton tương thích về tên xương và tư thế nghỉ; nên kiểm tra trong cảnh thực tế và lưu bản sao trước khi ghép.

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

## Model đầy đủ, kiểm tra cấu trúc và trang phục
- Tab **Model** → **Kiểm tra cấu trúc model**: rà soát các nhóm xương đầu/mặt, thân/hông, tay và chân; đồng thời báo số đỉnh, mặt, xương, vật liệu và tham chiếu texture.
- Đây là kiểm tra heuristic theo tên xương PMX, không phải chứng minh model không lỗi; model dùng tên xương tùy biến có thể hiện cảnh báo dù vẫn hợp lệ.
- Tab **Trang phục**: thay đổi morph quần áo; tab **Vật liệu**: bật/tắt mesh/vật liệu riêng lẻ.
- **＋ Thêm model** nạp thêm PMX để xem song song. Hiện chưa có chức năng tự ghép mesh quần áo từ nhiều PMX thành một skeleton duy nhất.
- Xem trước 3D: kéo một ngón để xoay, thao tác hai ngón để phóng to/thu nhỏ và dời góc nhìn; nút **Tự xoay model** hỗ trợ quan sát liên tục.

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


## Bộ đọc 3DMigoto (v1+)
- Bấm **3DM** → tab **Mod** nạp package body/bikini, tab **Gốc** nạp dump full (có Face/Head).
- Tool tự ghép: **Face từ Gốc**, **Body từ Mod**, Hair ưu tiên Mod.
- **Áp vào PMX đang mở**: body 3DM đè lên model PMX gốc (ẩn body cũ). Face + xương + VMD vẫn chạy từ PMX.
- Hỗ trợ HSR Position/Blend/Texcoord.buf + IB; DDS DXT1/DXT5 và BC7 khi bộ giải mã tải được. File VB/FMT classic hiện được nhận diện và báo rõ nhưng chưa có parser dựng mesh riêng.
- Xuất GLB được. Body overlay chưa skin theo xương (bản tiếp theo sẽ cải thiện).



## v2 – ổn định bộ đọc 3DMigoto
- Chia nhỏ xử lý vertex và index để giảm thời gian khóa luồng giao diện trên Android.
- Giới hạn kích thước giải nén và số vertex theo thiết bị để tránh cạn RAM.
- Chặn thao tác nạp/dựng trùng đồng thời.
- Giải phóng geometry/material cũ khi dựng lại để giảm rò rỉ GPU.
- Giảm antialias và pixel ratio trên điện thoại để hạ tải GPU.
- Ghi rõ khi package chỉ có VB/FMT classic vì parser hiện chỉ dựng HSR BUF/IB.


## v3 – Android Runtime Diagnostics
- Thêm mô-đun chẩn đoán riêng `migoto-runtime.js`, không thay thế hoặc xóa bộ dựng 3DM hiện có.
- Kiểm tra WebGL, WebAssembly, Worker, SharedArrayBuffer, WebGPU và trạng thái native bridge nếu host cung cấp.
- Kiểm kê package: BUF/IB/VB/FMT/DDS/INI/shader, dung lượng và directive INI.
- Báo rõ giới hạn: PWA/WebView Android không thể nạp DLL Windows hoặc hook Direct3D 11 như 3DMigoto gốc.
- Không thực thi shader/INI, không inject vào tiến trình game và không giả lập native runtime.
- `migoto-runtime.js` được thêm vào precache của Service Worker.

## v4 – Preset mod 3DMigoto + BC7 offline
- Mod dùng preset chọn bằng chuột trong game (vd `$demo_preset == 1/2/3`): tool tự nhận và dựng bảng PRESET ngay trong khung xem (dùng chính ảnh UI của mod), bấm là dựng lại đúng nhóm `drawindexed`.
- Đọc đúng `[Constants]` khai báo nhiều lần, điều kiện `DRAW_TYPE`, và tự ghép texture `*Diffuse3.dds`.
- `bc7.js`: giải mã BC7 thuần JS, chạy offline, so khớp từng byte với bộ giải mã chuẩn (`tests/bc7.test.js`).
- Phím chỉ phục vụ UI trong game (ToggleUI, chuột) được ẩn khỏi menu.

## v5 – Menu đầy đủ của mod Comilarex
- Tool đọc logic nút bấm trong `[CommandListCheckMouse]` của .ini rồi dựng bảng menu trong khung xem: lưới nút trang phục (icon từ `Resources`, chấm hiển thị trạng thái, nút xoay vòng nhiều trạng thái), hàng nút chức năng (ngẫu nhiên / mặc đủ / cởi hết / lưu) và credit.
- Mỗi lần bấm, tool chạy đúng các lệnh gán biến trong .ini (`$x = $x + 1`, `if/else`, `run = CommandList...`, `random`) rồi dựng lại mesh.
- Biến `persist` được nhớ theo từng mod (localStorage). Nút chỉ đổi giao diện trong game (ToggleUI, kiểu mở menu) được ẩn.
- Nếu .ini không theo cấu trúc trên, tool vẫn có nút PRESET ở thanh bên cho các biến chọn nhóm.


## v6 – XXMI Android Companion

- Thêm bảng XXMI trong màn hình 3DMigoto, với danh mục GIMI, WWMI, ZZMI, SRMI, HIMI và EFMI lấy theo metadata repository trong mã nguồn XXMI Launcher.
- Phân tích package ZIP trên Android: thống kê file, BUF/IB/VB/FMT, DDS, INI, TextureOverride, ShaderOverride, CommandList, Resource và drawindexed.
- Kiểm tra các `filename` trong Resource section để cảnh báo tài nguyên có thể thiếu.
- Chuyển trực tiếp ZIP đã chọn vào tab Mod của bộ dựng 3DMigoto hiện có.
- Xuất báo cáo JSON; giới hạn ZIP đầu vào 512 MiB, tối đa 20.000 file và 1.5 GiB dung lượng giải nén ước tính.
- Giới hạn được công khai: không cài/chạy importer Windows, DLL, hook Direct3D 11 hoặc khởi chạy game trên Android. Các thao tác đó vẫn cần Windows và XXMI Launcher native.
- Kiểm thử mới: `tests/xxmi-android.test.js` (catalog, ZIP/INI và kiểm tra resource).


## v8 – Menu điều khiển mod Comilarex / AhaSkin

- Sửa bộ phân tích menu `.ini`: duyệt đệ quy các nhánh `cursor_y` / `cursor_x` lồng trong `if $ToggleMaxN`, thay vì chỉ tìm ở cấp đầu.
- Lọc các nút placeholder chỉ điều khiển giao diện và biến tạm; không đưa chúng thành nút trang phục.
- Lấy đúng icon từ `CommandListDrawButton_N` → `ResourceButton_N` → `Resources/*.png`.
- Giữ các thao tác chân menu: ngẫu nhiên, mặc đủ, cởi hết và ba ô lưu; ẩn nút chỉ mở/đóng UI của game.
- Đã kiểm tra trực tiếp `AhaSkin1_Winter_Wonderland_V1_00/AhaSkin1/AhaSkin1.ini`: nhận diện 12 nút trang phục (váy, chân váy, quần short, tay áo, vòng cổ, đai đùi, kính, phụ kiện đầu, giày, trăng, hình xăm, đồ lót) và 6 nút chức năng.
- Menu chạy trong bộ xem trước 3DMigoto của Tsukuyomi-den bằng cách cập nhật biến INI và dựng lại mesh. Đây không phải inject vào game; Android PWA không thể chạy DLL/hook Direct3D 11 của XXMI Windows.

### Thử với AhaSkin1 Winter Wonderland

1. Mở **3DM** → tab **Mod** → chọn ZIP `AhaSkin1_Winter_Wonderland_V1_00.zip`.
2. Khi gói được phân tích, mở phần xem trước; menu Comilarex/AhaSkin sẽ xuất hiện trong khung xem.
3. Chạm các icon để chuyển trạng thái từng phần; hàng dưới có Ngẫu nhiên, Mặc đủ, Cởi hết và Lưu 1–3.
4. Nếu muốn xem đủ đầu/mặt cùng body, nạp dump nhân vật gốc tương ứng ở tab **Gốc**.

Menu trong ứng dụng điều khiển biến lựa chọn của mod để dựng lại bản xem trước. Nó không gửi lệnh vào tiến trình game và không thay thế menu chạy thật trong XXMI trên Windows.


## v13 – R18 nâng cấp + chống giật lag

- Tab 18+: nút cường độ 0/30/70/100% (không rebuild cả list).
- Giới hạn 48 morph/lần + «Hiện thêm» để list dài không đơ UI.
- Mobile: tắt antialias, pixel ratio thấp hơn, `low-power` GPU.
- `adapt()`: hạ chất lượng / tắt bóng / bloom khi FPS thấp.
- Physics & bone dots: giảm tần suất khi lag hoặc nhiều model.
- Apply: 1 model thì không forAll cả danh sách.
- Cache `vnc-v13`.

## v12 – Card PNG → mesh proxy (phá giới hạn FBX)

- `core/kk-mesh.js`: dựng **nhân vật xấp xỉ** từ card PNG — skeleton tên MMD, tỷ lệ height/bust từ `shapeValueBody`, texture mặt từ ảnh card.
- Nút **Dựng mesh từ card** trong hộp card (không bắt buộc FBX).
- Rõ ràng: proxy, không phải mesh gốc Illusion; FBX export vẫn chất lượng cao hơn.
- Cache `vnc-v12`.

## v11 – Hub mobile Linux + hộp menu tính năng

- `core/hub-ui.js`: màn hình Hub kiểu Phosh/Plasma Mobile (ô lớn), dock dưới, sheet menu.
- Hộp **Mở model**: PMX, FBX Koikatsu, Card PNG, ZIP/RAR/7Z, 3DMigoto, Unity.
- Hộp **Unified**: trạng thái nguồn/đỉnh/R18, map xương KK, dẫn ghép trang phục.
- Khi đã có model: ẩn Hub, giữ dock (Mở / Unified / ?).
- Cache `vnc-v11`.

## v10 – Koikatsu bones + card + merge đa nguồn

- `core/kk-bones.js`: map xương Koikatsu (`cf_j_*`) → tên MMD chuẩn (頭, 上半身, 左腕…). Tự chạy khi nạp FBX/Unity có tín hiệu KK.
- `core/kk-card.js`: đọc card PNG Illusion (【KoiKatuChara】sau IEND) — product, version, tên ước lượng, preview ảnh.
- Nạp `.png` card → hộp thoại preview + nút chọn FBX kèm theo.
- Ghép trang phục PMX: ánh xạ xương qua `KKBones.toMMD` (tên KK và MMD khớp nhau).
- UnifiedModel v0.2: `remapSkinToTarget`, fromKoikatsu gắn card meta + remap xương.
- Cache `vnc-v10`.

## v9 – Unified Model System (nền tảng PMX + 3DMigoto + Koikatsu)

- Thêm `core/unified-model.js`: lớp `UnifiedModel` thống nhất cho mọi nguồn model.
  - `fromPMX(P)` – chuyển kết quả `parsePMX` sang cấu trúc thống nhất (bones, meshes, materials, morphs, physics, meta).
  - `from3DMigoto(group)` – chuyển mesh 3DMigoto đã dựng sang UnifiedModel.
  - `fromKoikatsu(data)` – stub nhận FBX/Group export từ KKBP / SB3U (card PNG thuần chưa dựng mesh được vì thiếu asset gốc game).
  - `optimizeR18(um)` – quét lại morph + material, gắn category (`face`/`body`/`cloth`), cờ `isAdult`, thống kê R18.
  - `getR18Presets(um)` – chuẩn bị preset Nude / Đồ lót / Mặc đủ dựa trên category.
- PMX load path: sau `parsePMX` tự tạo `P._um` + chạy `optimizeR18`.
- 3DMigoto build path: sau khi dựng `modelRoot` gắn `userData.um` và `window.__vncLast3dmUM`.
- R18 scan (`scanAdultSignals`) bổ sung thống kê từ UnifiedModel khi có.
- Service Worker cache `core/unified-model.js`, version `vnc-v9`.

### Đã hoàn thành trong v9
- Nạp standalone `.fbx` (export từ KKBP / SB3U / community tools) và FBX trong ZIP.
- Unity package + FBX đều gắn UnifiedModel; tên file có `koi`/`kkbp`/`charamaker` → source `koikatsu`.
- Tab 18+: hiện thống kê UM (adultMorphs, adultMats, cloth/body, clothingGroups).
- Preset trang phục (Mặc đủ / Cởi ngoài / Đồ lót / Nude) dùng thêm `clothingGroup` từ UnifiedModel.
- Test `tests/unified-model.test.cjs` (21 assert) trong `run-all.js`.

### Hướng tiếp theo (v9.x / v10)
- Skinning + morph + physics chạy hoàn toàn trên UnifiedModel (giảm phụ thuộc P.fx / raw).
- Map xương Koikatsu → xương chuẩn MMD để dùng chung VMD.
- Merge clothes giữa PMX ↔ 3DMigoto ↔ Koikatsu trên cùng skeleton.
- Card PNG Koikatsu: đọc metadata + preview (mesh vẫn cần FBX kèm theo).


## v29 – KKBP Import Pipeline
- Thêm `core/kkbp-pipeline.js`: nhận diện FBX từ Koikatsu/KKBP qua tên bone/mesh/material, thống kê mesh, skinned mesh, bones, morphs và textures.
- Chuẩn hóa vật liệu FBX (two-sided, sRGB, alpha hair/eyelash), bảo đảm mesh không bị frustum culling sai.
- Tự map xương Koikatsu sang tên MMD khi phát hiện skeleton KKBP, kể cả file có tên không chứa “KKBP”.
- Mở rộng dò texture theo tên material khi import FBX trong ZIP.
- Giữ nguyên luồng card PNG: card chỉ là metadata/preview, cần FBX export để có mesh thật.

## Nhập model 3D trên Android (v31)

Dùng nút **＋ 3D** để nhập model độc lập vào scene: `.fbx`, `.glb`, `.gltf` hoặc `.obj`. Với OBJ, có thể chọn kèm `.mtl` và các texture cùng thư mục trong một lần chọn nhiều file. Với glTF dạng `.gltf`, chọn kèm các file `.bin`/texture tham chiếu; `.glb` tự chứa tài nguyên sẽ thuận tiện hơn trên điện thoại. Tài nguyên được đọc cục bộ trong trình duyệt.

Sau khi nạp, viewer tự căn camera và hiển thị thống kê mesh, skinned mesh, bone, morph, material, texture và số tam giác. Animation clip đi kèm FBX/glTF được tự phát. Đây là importer định dạng 3D phổ thông; card Koikatsu PNG chỉ là dữ liệu card/preview, không chứa mesh 3D hoàn chỉnh.

### Ghép ảnh card với model 3D (v32)

- Mở nút **▣ Card** trên thanh công cụ.
- Chọn PNG/JPG làm ảnh tham chiếu, chọn model FBX/GLB/glTF/OBJ cùng các file phụ trợ (MTL/texture/bin), đặt tên rồi lưu cặp.
- Các cặp được lưu cục bộ trong IndexedDB của trình duyệt trên thiết bị. Chọn **Mở model** để nạp model vào viewer; **Xóa** để bỏ cặp đã lưu.
- Ảnh card chỉ là ảnh tham chiếu/preview. Chức năng này không giải mã ảnh thành mesh và không trích xuất tài nguyên từ game. Muốn hiển thị model 3D phải cung cấp file model đã xuất riêng.
