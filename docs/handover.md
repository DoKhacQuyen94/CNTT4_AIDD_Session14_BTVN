# Tài liệu bàn giao: Giặt Là Cô Ba

Người bàn giao: Sinh viên tiếp nhận dự án                     Ngày: 31/12/2026

## App làm gì

Ứng dụng web quản lý phiếu giặt cho Tiệm Giặt Là Cô Ba, gồm giao diện React (build bằng Vite vào thư mục `dist/`) và máy chủ Node.js thuần (`server.js`) dùng `node:http` và `node:sqlite`. Nhân viên quầy dùng ứng dụng để:

- Tạo phiếu giặt mới (tên khách, SĐT 10 số bắt đầu bằng `0`, dịch vụ Giặt / Giặt sấy / Giặt ủi, số kg, tuỳ chọn Giặt gấp) với số tiền tạm tính trực tiếp trên màn hình.
- Theo dõi, tìm kiếm theo tên/SĐT, lọc theo trạng thái và cập nhật tiến độ phiếu giặt.
- Xem nhanh số phiếu đã trả và doanh thu trong ngày hiện tại.

## Cách chạy và kiểm

Yêu cầu: Node.js `>= 22.13.0`.

```bash
npm install
npm run build
npm start
```

Mở trình duyệt tại `http://localhost:4310` (có thể đổi cổng bằng `PORT` và đường dẫn SQLite bằng `DB_PATH`).

Chạy kiểm thử tự động (dùng `node:test`, tự tạo DB tạm nên không đụng `shop.db`):

```bash
npm test
```

## Sơ đồ

### Kiến trúc giao diện, máy chủ và cơ sở dữ liệu

```mermaid
flowchart LR
    UI["Giao diện React (src/App.jsx -> dist/)"] -->|"GET/POST /api/orders, /api/orders/:id/status, /api/report"| SRV["Máy chủ Node.js (server.js, cổng 4310)"]
    UI -.->|"Dùng chung hàm tính tiền"| PRC["Module tính giá (src/pricing.js)"]
    SRV -->|"Dùng chung hàm tính tiền"| PRC
    SRV -->|"node:sqlite (DatabaseSync)"| DB[("SQLite (shop.db / DB_PATH)\nBảng orders")]
    SRV -->|"Phục vụ tệp tĩnh"| DIST["Thư mục dist/"]
```

### Vòng đời một phiếu giặt

```mermaid
stateDiagram-v2
    [*] --> received: Tạo phiếu (POST /api/orders)
    received --> washing: Chuyển sang Đang giặt
    received --> cancelled: Huỷ phiếu (có xác nhận)
    washing --> ready: Chuyển sang Chờ trả
    ready --> delivered: Chuyển sang Đã trả (ghi delivered_date)
    delivered --> [*]
    cancelled --> [*]
```

Ba điều agent giải thích mà tôi đã tự đối chiếu:

| Điều agent nói | Tôi kiểm bằng cách | Đúng hay sai |
|---|---|---|
| Máy chủ chạy ở cổng `4310` và lưu dữ liệu bằng SQLite trong `shop.db`, không phải `data.json` | Chạy `npm start`, thấy log `Dang chay o http://localhost:4310`, mở trình duyệt và kiểm tra tệp `shop.db` được tạo trong thư mục dự án (`server.js:9-10`) | Đúng |
| Trạng thái phiếu có 5 mức (`received`, `washing`, `ready`, `delivered`, `cancelled`) và chỉ cho huỷ khi đang ở `received` | Đọc `server.js:96-98` và kiểm tra trực tiếp trên giao diện `http://localhost:4310` (nút `Huỷ` chỉ xuất hiện trên phiếu `Mới nhận` #4 Chị Hạnh) | Đúng |
| Lỗi #7 do `server.js:59` viết `weight > 5` còn `src/App.jsx:28` viết `w >= 5` | Mở web nhập 5 kg Giặt sấy: màn hình báo `Tạm tính: 90.000 đ`, bấm lưu ra `100.000 đ`; chạy `test/bug7.test.js` thấy trượt `100000 !== 90000` | Đúng |

## README cũ sai ở đâu

Đối chiếu `README.md` gốc (commit `450ca41`) với mã nguồn tại commit `e4b4927`:

1. **Sai lệnh khởi chạy (`README.md:8`):** Ghi `npm run server`, nhưng `package.json:6-9` chỉ có `"start": "node server.js"` và cần chạy `npm run build` trước (`server.js:126`).
2. **Sai địa chỉ truy cập (`README.md:10`):** Ghi `http://localhost:3000`, thực tế `server.js:9` chạy mặc định ở cổng `4310` (`http://localhost:4310`).
3. **Sai mốc giảm giá (`README.md:15`):** Ghi giảm 10% cho đơn từ **10 kg**, thực tế bảng giá quầy (`docs/bug-ticket.md:15`) và giao diện (`src/App.jsx:28`) giảm 10% từ **5 kg**.
4. **Thiếu trạng thái phiếu (`README.md:16`):** Chỉ ghi 3 trạng thái `dang nhan -> dang giat -> da tra`, thiếu `ready` (Chờ trả) và `cancelled` (Đã huỷ) ở `server.js:96-98` và `src/App.jsx:4-5`.
5. **Ghi tính năng đã bị xoá (`README.md:17`):** Ghi `Xuat file CSV doanh thu cuoi thang`, nhưng endpoint `/api/export` đã bị comment bỏ ở `server.js:114-116` (commit `e4b4927`). Thực tế app chỉ có báo cáo doanh thu theo ngày (`GET /api/report`, `server.js:106-112`).
6. **Sai nơi lưu dữ liệu (`README.md:21`):** Ghi lưu trong tệp `data.json`, thực tế `server.js:10` dùng cơ sở dữ liệu SQLite `shop.db` (tuỳ biến qua `DB_PATH`).

## Phiếu lỗi #7

- **Cách tái hiện:** Mở `http://localhost:4310`, nhập tên khách, SĐT hợp lệ, chọn dịch vụ **Giặt sấy**, nhập **5** kg. Màn hình hiện `Tạm tính: 90.000 đ` (ảnh `docs/evidence/01-bug7-repro-preview.png`). Bấm **Lưu phiếu**, hệ thống lưu và báo `thành tiền 100.000 đ` (ảnh `docs/evidence/02-bug7-repro-saved.png`).
- **Nguyên nhân (lời của tôi):** Công thức tính tiền bị viết lặp ở hai nơi và lệch dấu so sánh biên. Phía giao diện (`src/App.jsx:28`) giảm 10% khi `w >= 5`, còn phía máy chủ (`server.js:59`) lại viết `weight > 5`, khiến các đơn đúng tròn `5 kg` không được giảm 10% ở máy chủ (bị ảnh hưởng ở cả 3 loại dịch vụ: Giặt, Giặt sấy, Giặt ủi).
- **Đã sửa gì:** Sửa `if (weight > 5)` thành `if (weight >= 5)` tại `server.js:59` (commit `ab0d331`). Sau đó ở bước yêu cầu đổi, tách công thức tính tiền thành một module dùng chung `src/pricing.js` cho cả `server.js` và `src/App.jsx` để tránh lệch giá lần nữa. Ảnh kiểm chứng sau khi sửa: `docs/evidence/03-bug7-fixed.png`.
- **Test đỏ trước, xanh sau (dán kết quả):**

Trước khi sửa (`node --test test/bug7.test.js`):
```text
not ok 1 - applies 10% discount for exactly 5 kg wash_dry (90,000 instead of 100,000)
  error: Expected values to be strictly equal: 100000 !== 90000
not ok 2 - applies 10% discount for exactly 5 kg wash (67,500) and wash_iron (135,000)
  error: Failed for wash 5kg: 75000 !== 67500
# tests 2 | # pass 0 | # fail 2
```

Sau khi sửa (`node --test test/bug7.test.js`, giữ nguyên file test):
```text
ok 1 - applies 10% discount for exactly 5 kg wash_dry (90,000 instead of 100,000)
ok 2 - applies 10% discount for exactly 5 kg wash (67,500) and wash_iron (135,000)
# tests 2 | # pass 2 | # fail 0
```

- **Phiếu đã lưu sai trước đó: xử lý thế nào, ai quyết:** Không tự động sửa đè cột `total` của phiếu cũ `#4` (Chị Hạnh, 5 kg Giặt sấy, `100.000 đ`) trong cơ sở dữ liệu nhằm giữ nguyên lịch sử ghi nhận và tuân thủ yêu cầu không làm thay đổi giá phiếu cũ. Việc hoàn/giảm trực tiếp 10.000 đ cho chị Hạnh khi giao đồ do **cô Ba (chủ tiệm)** quyết định và hướng dẫn nhân viên quầy thực hiện (ghi chú sổ thu chi nếu hoàn tiền).

## Yêu cầu đổi: giặt gấp

- **Đã đổi gì (commit `68be6f3`):**
  - Tạo module dùng chung `src/pricing.js` (`calculateOrderTotal(service, weight, express)`): tính tiền cơ bản, giảm 10% khi `weight >= 5`, sau đó cộng thêm 30% nếu `express === true` và làm tròn (`Math.round`). Cả `server.js` và `src/App.jsx` cùng gọi hàm này nên số tạm tính luôn bằng số lưu vào phiếu.
  - Cập nhật `server.js`: thêm cột `express INTEGER NOT NULL DEFAULT 0` cho bảng `orders`, nhận trường `express` (`true`/`false`, bỏ trống là `false`) ở `POST /api/orders`, đặt `pickup_date` là `day(0)` (trong ngày) cho phiếu gấp và `day(2)` cho phiếu thường, trả về trường boolean `express` trong mọi response đơn hàng.
  - Cập nhật giao diện `src/App.jsx` và `src/style.css`: thêm ô đánh dấu **Giặt gấp (+30%)** trong form tạo phiếu, hiển thị huy hiệu **GẤP** màu đỏ và viền nổi bật trên thẻ phiếu gấp trong danh sách (ảnh `docs/evidence/04-express-laundry.png`).
  - Viết bộ test tích hợp `test/express.test.js` kiểm tra giá 3 kg gấp (`78.000`), 5 kg gấp (`117.000`), mặc định `express: false` hẹn sau 2 ngày, và kịch bản nâng cấp DB cũ.
- **Dữ liệu cũ được giữ bằng cách nào, tôi đã thử ra sao:**
  - Trước khi chạy bản mới trên `shop.db`, đã sao lưu `shop.db` sang `shop-backup.db` (được `.gitignore` bỏ qua qua rule `*.db`).
  - Khi `server.js` khởi động, kiểm tra `PRAGMA table_info(orders)`. Nếu bảng cũ chưa có cột `express`, chạy `ALTER TABLE orders ADD COLUMN express INTEGER NOT NULL DEFAULT 0`. SQLite giữ nguyên toàn bộ bản ghi cũ, không đổi `total` hay `pickup_date`, và gán `express = 0` (`false`).
  - Đã kiểm thử bằng hai cách: (1) tự động trong `test/express.test.js` tạo một file SQLite schema cũ có phiếu Chị Hạnh (`100000`), khởi chạy `server.js` và xác nhận dữ liệu còn nguyên với `express: false`; (2) chạy trực tiếp `server.js` bản mới trên `shop.db` cũ có sẵn 5 phiếu, xác nhận cả 5 phiếu cũ hiển thị đủ giá cũ và không có nhãn `GẤP`, đồng thời tạo mới được phiếu gấp `#7` (`117.000 đ`, hẹn trả trong ngày).
- **Cách quay lại bản trước:**
  1. Dừng máy chủ đang chạy (`Ctrl + C`).
  2. Khôi phục tệp cơ sở dữ liệu dự phòng: chép đè `shop-backup.db` về `shop.db`.
  3. Chuyển mã nguồn về commit trước yêu cầu đổi (`git checkout ab0d331` hoặc `git revert 68be6f3`), sau đó chạy lại `npm run build` và `npm start`.

## Rủi ro và nợ kỹ thuật (chưa làm)

Từ phiên review độc lập sau khi hoàn tất hai thay đổi:

1. **Chưa kiểm tra kiểu chặt chẽ cho trường `express` ở API (`server.js:88`):** Hiện dùng `b.express === true`, nên nếu client gửi sai kiểu như `"true"` hoặc `1` sẽ âm thầm thành `false` thay vì báo lỗi `400`.
2. **Danh sách phiếu chưa ưu tiên sắp xếp phiếu gấp lên đầu (`server.js:68`):** Hiện `GET /api/orders` vẫn sắp xếp theo `id DESC` và chỉ đánh dấu nổi bật bằng nhãn **GẤP**. Nên hỏi thêm cô Ba xem thợ có cần nút lọc riêng phiếu gấp hoặc đẩy phiếu gấp chưa trả lên đầu không.
3. **Seed data mẫu vẫn giữ mức giá cũ của Chị Hạnh (`server.js:35`):** Dòng seed `Chị Hạnh` trên DB mới hoàn toàn vẫn chèn `100000` để tái hiện đúng bối cảnh phiếu báo lỗi #7; nếu triển khai mới tinh cho chi nhánh khác cần sửa lại seed hoặc bỏ dữ liệu mẫu.
4. **Cơ chế migration đơn giản (`server.js:20-23`):** Mới dùng `PRAGMA table_info` + `ALTER TABLE` trực tiếp trong `server.js`, chưa có bảng quản lý phiên bản migration nếu sau này thêm nhiều cột/bảng.
5. **Chưa có test giao diện tự động (UI/E2E) trong `npm test`:** Hiện `npm test` kiểm tra API và `calculateOrderTotal`, còn UI React mới kiểm tra thủ công/chụp ảnh; ngoài ra `test/*.test.js` vẫn dùng cổng cố định (`4391`, `4392`) nên có thể đụng cổng nếu máy đang mở sẵn dịch vụ ở hai cổng này.
6. **Phụ thuộc bước `npm run build` thủ công:** `server.js` phục vụ tệp tĩnh từ `dist/`, nếu người sau sửa `src/` mà quên chạy `npm run build` thì giao diện chạy ở cổng `4310` sẽ là bản cũ.
7. **Nợ kỹ thuật có sẵn từ bản gốc của anh Tuấn:**
   - `node:sqlite` vẫn ở trạng thái thử nghiệm (`ExperimentalWarning`), phụ thuộc Node `>= 22.13`.
   - Hàm `body(req)` (`server.js:50-58`) không giới hạn dung lượng payload và tự nuốt lỗi JSON sai định dạng thành `{}`.
   - Phục vụ tệp tĩnh (`server.js:125-133`) chưa kiểm tra đường dẫn thư mục trước khi `readFileSync`, có thể gây lỗi nếu truy cập đường dẫn trỏ vào thư mục trong `dist/`.
   - Frontend (`src/App.jsx:18-41`) gửi `fetch` thiếu header `Content-Type: application/json` và `load()` chưa có `.catch()` khi mất kết nối máy chủ.
   - `GET /api/orders` đọc toàn bộ bảng lên RAM rồi mới lọc bằng JS, chưa có phân trang, chưa có đăng nhập/phân quyền, và chưa có chức năng in phiếu như ghi chú cũ.
