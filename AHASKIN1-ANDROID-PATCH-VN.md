# Bản vá AhaSkin1 cho Tsukuyomi-den v16

## Những gì đã sửa

- Không còn loại bỏ `LightMap*.dds` khi giải nén ZIP.
- Đọc texture map theo từng `TextureOverride` trong INI: Diffuse, NormalMap, LightMap và GlowMap.
- Gán Diffuse/Glow theo sRGB; Normal/Light theo Linear để tránh sai gamma màu.
- Gán UV0 sang UV2 khi cần để Three.js có thể hiển thị LightMap.
- Giữ GlitterMap, CircleMap và ShineMap dưới dạng metadata; không gán nhầm chúng vào kênh PBR không tương thích.
- Không thay đổi định dạng ZIP mod gốc hoặc xóa texture khỏi package.

## Cách dùng

1. Sao lưu thư mục Tsukuyomi-den v16 đang chạy.
2. Giải nén bản vá này.
3. Thay các file trong thư mục ứng dụng bằng các file cùng tên trong bản vá (hoặc cập nhật các file trong repository GitHub Pages đang host Tsukuyomi-den).
4. Xóa dữ liệu trang web/cache cũ hoặc mở trang bằng tab ẩn danh để tránh Service Worker giữ JavaScript cũ.
5. Mở ứng dụng, tải PMX có đủ đầu/mặt trước.
6. Mở 3DM → tab Mod (Body) → nạp ZIP AhaSkin1 → Dựng → Áp vào PMX đang mở.

## Giới hạn cần biết

- AhaSkin1 là mod XXMI/GIMI, không phải model PMX hoàn chỉnh. Trong ZIP không có mesh Face/Head độc lập. Khuôn mặt phải đến từ PMX đang mở.
- Bản vá này cải thiện hiển thị vật liệu trong trình xem WebGL; nó không tái tạo đầy đủ shader HLSL/Direct3D của XXMI. Glitter/Circle/Shine đặc thù vẫn chưa được mô phỏng chính xác.
- Bộ dựng hiện chưa chuyển đổi đầy đủ BlendBuffer/bone weights của 3DMigoto sang skeleton PMX. Vì vậy overlay có thể không biến dạng chuẩn khi tạo dáng/đổi pose. Muốn xử lý chính xác phần này cần PMX cụ thể và kiểm tra tương thích skeleton.
- Trên Android, DDS BC7 8192×4096 vẫn được thu nhỏ để bảo vệ RAM; bản vá giữ giới hạn an toàn hiện tại.

## Kiểm thử

Chạy `node tests/run-all.js`. Một số test tích hợp tùy chọn có thể bị skip nếu môi trường thiếu JSZip.
