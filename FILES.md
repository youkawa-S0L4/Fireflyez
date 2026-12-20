# Bản đồ file dự án

## Trang và logic chính
| File | Vai trò |
|---|---|
| `index.html` | Toàn bộ app: giao diện, PMX/VMD, IK, physics, thư viện, hoàn tác. Hầu hết logic ở đây. |
| `sw.js` | Service worker: cache offline. Danh sách `SHELL` phải có mọi file cục bộ. Đổi `V` khi sửa file. |
| `manifest.webmanifest` | Thông tin cài app (tên, icon, màu). |
| `icon-*.png`, `loading.webp` | Icon và ảnh chờ. |

## Script phụ (load theo thứ tự này)
| File | Vai trò |
|---|---|
| `mods/mod-core.js` | Kiểm tra mod (manifest, đường dẫn, kích thước, màu, tư thế, camera). Không đụng DOM. |
| `mods/mod-store.js` | Lưu mod trong IndexedDB, nhập/xuất, sao lưu, áp dụng theme/tư thế/camera, thứ tự ưu tiên. |
| `mods/mod-ui.js` | Màn hình Quản lý Mod (🧩), xem trước, mục tư thế/camera từ mod. |
| `extras.js` | Bảng ⓘ: thông tin cảnh, FOV, chế độ thao tác, camera, Rigid, chia sẻ, tải .vpd. |
| `mobile.js` | Trên màn hình hẹp hoặc ngang: gom ba nút công cụ (ⓘ, 🧩, ?) vào menu Cài đặt có sẵn (`#menu`), chỉnh bố cục điện thoại và chế độ ngang. Không tạo menu thứ hai. Chạy cuối cùng. |

## Mod mẫu và tài liệu
| File | Vai trò |
|---|---|
| `mods/sample-*.vnmod` | Mod mẫu: đổi màu, tư thế, góc nhìn. |
| `mods/README-VNMOD.md` | Định dạng `.vnmod` cho người tạo mod. |
| `README.md` | Hướng dẫn đưa lên GitHub Pages và tổng quan tính năng. |

## Kiểm thử và công cụ (không cần cho người dùng cuối)
| File | Vai trò |
|---|---|
| `tests/xxmi-android.test.js` | Kiểm tra catalog XXMI, ZIP/INI và resource references. |\n| `tests/run-all.js` | Chạy toàn bộ bộ kiểm thử một lệnh: `node tests/run-all.js`. |
| `tests/wiring.test.js` | Kiểm tra file tham chiếu có tồn tại, có trong cache offline, đúng thứ tự. |
| `tests/gate18.test.js` | Kiểm tra khóa 18+: băm đúng, không lộ khóa, không có đường vòng. |
| `tests/mod-*.test.js`, `tests/mod-ui.smoke.js`, `tests/mobile.smoke.js`, `tests/extras.test.js` | Bộ kiểm thử từng phần. |
| `tests/ANDROID-CHECKLIST.md` | Checklist thử tay trên Android. |
| `tools/bump-version.js` | Tăng phiên bản cache: `node tools/bump-version.js`. |

## Quy trình sửa một lần
1. Sửa file.
2. `node tests/run-all.js` (cần JSZip; xem `JSZIP_PATH`).
3. `node tools/bump-version.js`.
4. Đóng gói và đưa lên GitHub (giữ nguyên cấu trúc thư mục).

- `migoto-runtime.js` — Android runtime capability and dump-package diagnostics.
- `session.js` — nhớ motion, camera, nhạc, góc máy của phiên trước.
- `core/unified-model.js` — Unified Model System (v9): fromPMX / from3DMigoto / fromKoikatsu, optimizeR18, getR18Presets.

- `core/kk-bones.js` — map xương Koikatsu → MMD.
- `core/kk-card.js` — đọc card PNG Koikatsu/Illusion.

- `core/hub-ui.js` — Hub mobile Linux (ô Mở model / Unified / Koikatsu / 3DM).

- `core/kk-mesh.js` — dựng mesh proxy từ card Koikatsu (không asset game).
- `core/kkbp-pipeline.js` — nhận diện FBX KKBP, chuẩn hóa mesh/material, thống kê skeleton/morph và hỗ trợ dò texture theo tên.
