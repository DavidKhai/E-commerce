# Quy trình nghiệp vụ — E-Commerce (Clothing Store)

> Tổng hợp từ mã nguồn hiện tại (`backend/src/modules`, `frontend/src/app`, `admin/src/app`).
> Cập nhật: 29/11/2026.

## Kết luận

Khách xem hàng không cần đăng nhập; thêm vào giỏ thì đăng nhập (popup, giỏ vãng lai gộp sau login).
Checkout chạy trong transaction backend: chốt giá/tồn kho theo dữ liệu DB, tạo đơn `PENDING` +
thanh toán `UNPAID`, xóa giỏ. Shop vận hành đơn xuôi `PENDING → CONFIRMED → SHIPPING → COMPLETED`;
hủy đơn hoàn kho và idempotent. Thanh toán `COD`/`BANKING` là mô phỏng nội bộ, `BANKING` đối soát thủ công.

## 1. Vai trò và quyền

| Vai trò | Quyền |
|---|---|
| `CUSTOMER` | Mua hàng, quản lý địa chỉ/tài khoản, xem và hủy đơn của mình (`PENDING`/`CONFIRMED`) |
| `STAFF` | Tác nghiệp shop: xem/sửa sản phẩm–danh mục, xử lý đơn (`PATCH /api/orders/:id/status`), đánh dấu `PAID` |
| `ADMIN` | Toàn quyền, thêm: khóa user, gán role, xóa danh mục, quản lý refresh-token, ngôn ngữ và bản dịch |

Nguồn: `backend/prisma/seed.ts` (3 role), `backend/src/modules/orders/orders.controller.ts`
(`@Roles('ADMIN', 'STAFF')` cho đổi trạng thái), `admin/src/app/core/guards/auth.guard.ts`
(`requireStaff` chặn CUSTOMER khỏi khu admin, `requireAdmin` cho users/roles/tokens).

## 2. Hành trình mua hàng (storefront)

1. Duyệt hàng không cần đăng nhập: trang chủ (bán chạy, khuyến mãi, hàng mới), lọc/tìm/sắp xếp/phân trang ở `/products`, chi tiết `/products/:slug`.
2. Mọi URL mang prefix ngôn ngữ (`/en/...`, `/vi/...`); paste link `/vi/cart` tự dịch tiếng Việt trước khi render; link cũ không prefix tự gắn prefix.
3. Bấm “Thêm vào giỏ” khi chưa login → popup đăng nhập/đăng ký; giỏ vãng lai (`localStorage`) gộp vào server sau login.
4. Giỏ hàng kiểm tra tồn kho theo từng dòng (`available`); vượt kho thì báo và chặn checkout.
5. Checkout: chọn địa chỉ đã lưu hoặc tạo mới, chọn `COD` hoặc chuyển khoản, xác nhận.
6. Backend tạo đơn trong transaction rồi xóa giỏ; frontend chuyển tới chi tiết đơn.
7. Khách theo dõi ở `/orders`, xem chi tiết, hủy khi đơn còn `PENDING`/`CONFIRMED` (xác nhận qua dialog, hoàn kho).
8. Shop (admin): xác nhận → giao → hoàn thành; đánh dấu `PAID` khi thu tiền/đối soát xong.

## 3. Vòng đời đơn hàng

```
PENDING → CONFIRMED → SHIPPING → COMPLETED
   ↓          ↓
CANCELLED  CANCELLED   (hủy hoàn trả tồn kho, gọi lại nhiều lần vẫn một kết quả)
```

- Chỉ đi xuôi theo bảng trên; sai thứ tự backend từ chối (`Khong the chuyen tu ...`).
  Nguồn: `backend/src/modules/orders/orders.service.ts` (`updateStatus`, bảng `flow`).
- Khách chỉ hủy đơn của chính mình qua `POST /api/orders/:id/cancel` (`cancelMine`).
- Thanh toán tách khỏi trạng thái đơn: `UNPAID → PAID` do `ADMIN`/`STAFF` đánh dấu
  (`markPaid`), `transactionCode` không trùng giữa các đơn.

## 4. Đảm bảo khi tạo đơn (backend transaction)

1. `Idempotency-Key` chống tạo trùng đơn khi retry (trùng key của người khác → `403`).
2. Giỏ trống → từ chối; địa chỉ phải thuộc về đúng user.
3. Từng dòng hàng: sản phẩm phải `ACTIVE`, tồn kho đủ số lượng; đơn giá lấy từ DB
   (`salePrice` nếu có, ngược lại `price`) — giá client gửi lên không được tin.
4. Trừ kho, snapshot tên + đơn giá vào từng `OrderItem` (sửa giá sau không ảnh hưởng đơn cũ).
5. Phí ship hiện tại `0`; tạo đơn `PENDING`/`UNPAID` + bản ghi `payment`; snapshot địa chỉ giao hàng.
6. Xóa các dòng giỏ đã checkout. Lỗi bất kỳ → rollback toàn bộ.

## 5. Danh mục, sản phẩm, tồn kho

- Danh mục dạng cây (cha–con), định danh bằng `slug`; xóa danh mục cần quyền `ADMIN`,
  danh mục còn sản phẩm không được xóa (`onDelete: Restrict`).
- Sản phẩm có `ACTIVE`/`INACTIVE` (ngừng kinh doanh thì checkout từ chối), `salePrice`,
  cờ `isSaleDay` cho khung khuyến mãi, `stock` trừ/cộng trong transaction của đơn hàng.

## 6. Frontend — module và đa ngôn ngữ

| Vùng | Trang |
|---|---|
| Mua sắm | `home`, `products`, `products/:slug`, `cart`, `checkout`, `orders`, `orders/:id` |
| Tài khoản | `profile` (thông tin, đổi mật khẩu, sổ địa chỉ), `auth/login`, `auth/register`, `not-found` |

- Key dịch chính là text tiếng Anh (`{{ 'Add to cart' | t }}`); thiếu bản dịch hiển thị đúng key.
- Mọi link/nút dùng pipe `lang` để giữ prefix (`['/products', slug] | lang`); chuyển ngôn ngữ
  giữ nguyên trang, đổi URL, tab trình duyệt và paginator cũng dịch theo.
- Bundle dịch lấy runtime từ `GET /api/i18n/:lang`; admin thêm/sửa/xóa key ở Translations
  cho từng ngôn ngữ, không cần rebuild frontend.

## 7. Admin vận hành

Theo sidebar `admin/src/app/layouts/shell-layout.component.ts`:

- Tổng quan: `Dashboard` (báo cáo `overview`, doanh thu theo khoảng `revenue?from=&to=`).
- Hàng hóa: `Products`, `Categories`.
- Bán hàng: `Orders` (đổi trạng thái), `Order items`, `Payments` (đánh dấu `PAID`),
  `Carts`, `Cart items`, `Addresses`.
- Hệ thống (`ADMIN`): `Users` (khóa/mở), `Roles`, `User roles`, `Sessions` (refresh-token),
  `Languages`, `Translations`.
- Thu hồi session có hiệu lực ngay: access token gắn với refresh token bị thu hồi
  sẽ bị từ chối (401) ở request kế tiếp — F5 hay thao tác tiếp đều tự đăng xuất về trang login.

## 8. Tự kiểm tra sau mỗi thay đổi nghiệp vụ

- [ ] Chuyển EN/VI trên storefront: toàn trang, URL, tab, paginator đổi theo.
- [ ] Paste link `/vi/<trang>` vào tab mới: hiển thị tiếng Việt ngay, không chớp tiếng Anh.
- [ ] Đặt đơn `COD` khi tồn kho vừa đủ → kho giảm đúng số lượng, đơn `PENDING`/`UNPAID`.
- [ ] Admin đi hết luồng `CONFIRMED → SHIPPING → COMPLETED`, đánh dấu `PAID`.
- [ ] Hủy đơn ở `PENDING` và `CONFIRMED` → tồn kho hoàn đủ; đơn `CANCELLED` hủy lại không đổi kho.
- [ ] Đặt trùng `Idempotency-Key` → trả về đúng 1 đơn.
