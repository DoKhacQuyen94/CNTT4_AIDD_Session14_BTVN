# Quản lý Tiệm Giặt Là Cô Ba

Ứng dụng web nhỏ dùng để ghi nhận, theo dõi trạng thái phiếu giặt và xem báo cáo doanh thu trong ngày cho Tiệm Giặt Là Cô Ba.

## Yêu cầu môi trường

- Node.js `>= 22.13.0` (sử dụng `node:sqlite` tích hợp sẵn).

## Cách chạy

```bash
npm install
npm run build
npm start
```

Mở trình duyệt tại `http://localhost:4310`.

### Biến môi trường

| Biến | Mặc định | Mô tả |
|---|---|---|
| `PORT` | `4310` | Cổng HTTP của máy chủ |
| `DB_PATH` | `./shop.db` | Đường dẫn tệp cơ sở dữ liệu SQLite |

### Chạy kiểm thử và phát triển

- Chạy toàn bộ test tự động: `npm test`
- Chạy Vite dev server (cổng `4311`, proxy `/api` sang `http://localhost:4310`): `npm run dev`

## Chức năng hiện có

- Nhập phiếu mới: tên khách, số điện thoại (10 chữ số, bắt đầu bằng `0`), loại dịch vụ (`Giặt` 15.000 đ/kg, `Giặt sấy` 20.000 đ/kg, `Giặt ủi` 30.000 đ/kg), số kg (`0 < kg <= 100`), tuỳ chọn **Giặt gấp**.
- Giảm **10%** cho đơn từ **5 kg** trở lên.
- **Giặt gấp**: cộng thêm **30%** sau khi đã giảm giá (nếu đủ điều kiện giảm), hẹn trả **trong ngày** (phiếu thường hẹn trả sau **2 ngày**), gắn nhãn **GẤP** trên danh sách phiếu.
- Tìm kiếm theo tên/số điện thoại và lọc theo trạng thái.
- Vòng đời trạng thái phiếu:
  - `received` (Mới nhận) -> `washing` (Đang giặt) -> `ready` (Chờ trả) -> `delivered` (Đã trả)
  - `received` (Mới nhận) -> `cancelled` (Đã huỷ)
- Báo cáo tổng số phiếu đã trả và doanh thu trong ngày hiện tại (`GET /api/report`).

## API chính

- `GET /api/orders?q=&status=` — Lấy danh sách phiếu (sắp xếp theo `id DESC`).
- `POST /api/orders` — Tạo phiếu mới (`customer`, `phone`, `service`, `weight`, `express?: boolean`).
- `POST /api/orders/:id/status` — Chuyển trạng thái phiếu (`status`).
- `GET /api/report?date=YYYY-MM-DD` — Thống kê số phiếu đã trả và doanh thu theo ngày (mặc định hôm nay).

## Dữ liệu

Dữ liệu được lưu trong cơ sở dữ liệu SQLite tại `shop.db` (hoặc theo biến môi trường `DB_PATH`). Khi khởi chạy lần đầu trên cơ sở dữ liệu trống, ứng dụng tự tạo bảng `orders` và chèn 4 phiếu mẫu. Trước khi nâng cấp hoặc thao tác trên dữ liệu đang dùng, nên sao lưu tệp `shop.db`.

## Tài liệu liên quan

- Tài liệu bàn giao: `docs/handover.md`
- Nhật ký giao việc: `docs/delegation-log.md`
- Phiếu báo lỗi và yêu cầu đổi: `docs/bug-ticket.md`, `docs/change-request.md`
