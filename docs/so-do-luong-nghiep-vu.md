# Sơ đồ luồng nghiệp vụ — E-Commerce (Clothing Store)

> Nguồn: mã nguồn hiện tại (`backend/src/modules`, `frontend/src/app`, `admin/src/app`).
> Cách xem: mở file này bằng VS Code (cài extension Mermaid Preview) hoặc dán từng khối
> `mermaid` vào https://mermaid.live. Nội dung chữ khớp với
> [quy-trinh-nghiep-vu.md](quy-trinh-nghiep-vu.md).

## 1. Hành trình mua hàng (toàn hệ thống)

```mermaid
flowchart TD
    A["Khách mở storefront (/en/... hoặc /vi/...)"] --> B["Duyệt hàng, tìm kiếm, lọc, sắp xếp"]
    B --> C["Bấm Thêm vào giỏ"]
    C --> D{Đã đăng nhập?}
    D -- Chưa --> E["Popup đăng nhập / đăng ký"]
    E --> F["Gộp giỏ vãng lai vào server"]
    D -- Rồi --> F
    F --> G["Giỏ hàng (kiểm tra tồn kho từng dòng)"]
    G --> H{Đủ kho?}
    H -- Không --> G
    H -- Có --> I["Checkout: chọn/tạo địa chỉ + COD/BANKING"]
    I --> J["Backend chạy transaction, tạo đơn PENDING"]
    J --> K["Khách theo dõi ở /orders"]
    K --> L{Muốn hủy?}
    L -- "Đơn PENDING/CONFIRMED" --> M["Hủy qua dialog, hoàn đủ kho"]
    L -- Không --> N["Shop: CONFIRMED → SHIPPING → COMPLETED, thu tiền/đối soát"]
```

## 2. Transaction tạo đơn (storefront → backend → DB)

```mermaid
sequenceDiagram
    participant FE as Storefront
    participant BE as Backend API
    participant DB as PostgreSQL
    FE->>BE: POST /api/orders + Idempotency-Key
    BE->>DB: Mở transaction
    BE->>DB: Đọc giỏ, kiểm tra tồn kho và trạng thái SP
    alt Hết hàng hoặc SP ngừng bán
        BE-->>FE: 400 (lỗi, rollback toàn bộ)
    else Đủ hàng
        BE->>DB: Trừ kho, snapshot tên và giá vào OrderItem
        BE->>DB: Tạo Order PENDING + Items + Payment UNPAID
        BE->>DB: Xóa dòng giỏ, commit
        BE-->>FE: 201 Order
    end
```

## 3. Vòng đời đơn hàng

```mermaid
stateDiagram-v2
    [*] --> PENDING: đặt hàng thành công
    PENDING --> CONFIRMED: shop xác nhận
    PENDING --> CANCELLED: hủy (khách hoặc shop)
    CONFIRMED --> SHIPPING: shop giao hàng
    CONFIRMED --> CANCELLED: hủy (khách hoặc shop)
    SHIPPING --> COMPLETED: giao xong
    COMPLETED --> [*]
    CANCELLED --> [*]
    note right of CANCELLED: Hoàn đủ tồn kho, gọi lại nhiều lần vẫn một kết quả
```

Thanh toán đi đường riêng: `UNPAID → PAID` do `ADMIN`/`STAFF` đánh dấu
(`Payments`), mã giao dịch không trùng giữa các đơn.

## 4. Định tuyến theo ngôn ngữ (frontend)

```mermaid
flowchart TD
    A["Mở URL"] --> B{Segment đầu 2-3 chữ cái?}
    B -- "Không (/home, /products/abc)" --> C["Gắn prefix ngôn ngữ hiện tại"]
    B -- "Có (/vi/cart)" --> D{Mã hợp lệ (en, vi...)?}
    D -- "Không (/xx/home)" --> E["Đổi về ngôn ngữ hiện tại, giữ phần còn lại"]
    D -- Có --> F["Guard tải bundle dịch xong mới render"]
    C --> F
    E --> F
    F --> G["Trang + tiêu đề tab + paginator theo đúng ngôn ngữ"]
```

## 5. Vận hành đơn của shop (admin)

```mermaid
flowchart TD
    A["Admin mở Orders, lọc theo trạng thái"] --> B["Chọn đơn PENDING"]
    B --> C["CONFIRMED: chuẩn bị hàng"]
    C --> D["SHIPPING: bàn giao vận chuyển"]
    D --> E["COMPLETED: khách đã nhận"]
    E --> F["Payments: đánh dấu PAID (COD thu tiền, BANKING đối soát)"]
    B --> H["CANCELLED: hoàn kho"]
    C --> H
```
