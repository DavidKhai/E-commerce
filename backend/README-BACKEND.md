# Backend E-Commerce (NestJS + PostgreSQL + Prisma)

Modular Monolith, prefix API `/api`, JWT trong HttpOnly cookie (`withCredentials` ở frontend, không Authorization header).

## 1. Yêu cầu

- Node.js 22 LTS, PostgreSQL 15+ chạy ở `localhost:5432`.
- Tạo database: `CREATE DATABASE ecommerce;`

## 2. Cài đặt

```bash
cd backend
copy .env.example .env   # sửa DATABASE_URL, JWT secrets, SEED_ADMIN_*
npm install
npx prisma generate
npx prisma migrate dev   # migration được quản lý bằng Git, KHÔNG dùng db push
npm run prisma:seed      # tạo roles + ADMIN từ SEED_ADMIN_*
npm run start:dev        # http://localhost:3000/api

npm.cmd run start:dev    # http://localhost:3000/api
npx.cmd prisma studio    # Xem data dạng bảng
```

Frontend (`http://localhost:4200`) proxy `/api` → `http://localhost:3000` qua `proxy.conf.json` ở root.

## 3. API chính

- `POST /api/auth/register | login` → `{ user }` (cookie HttpOnly; Origin = admin console (`ADMIN_FRONTEND_URL`) thì dùng cặp cookie riêng `*_admin`, các client khác dùng cặp mặc định — session hai bên độc lập)
- `GET /api/auth/me` (`401` = chưa login), `GET /api/auth/profile` (alias MASTER)
- `POST /api/auth/refresh | logout`, `POST /api/auth/change-password`
- `GET /api/products`, `GET /api/products/:idOrSlug`, CRUD (STAFF/ADMIN)
- `GET /api/categories`, CRUD (STAFF/ADMIN, ADMIN khi xóa)
- `GET|POST /api/cart[/items]`, `PATCH|DELETE /api/cart/items/:id`
- `POST /api/orders` (header `Idempotency-Key`), `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel`, `PATCH /api/orders/:id/status` (STAFF/ADMIN)
- `CRUD /api/addresses`, `GET /api/users/me`, `PATCH /api/users/me`
- Admin: `GET|PATCH|DELETE /api/users...`, `PATCH /api/users/:id/lock|/roles`
- `GET /api/dashboard/overview`, `GET /api/dashboard/revenue?from=&to=`

Lỗi统一 `{ error: { code, message, details? } }`. Tiền dùng `Decimal(12,2)`.

## 4. Ghi chú nghiệp vụ

- Giá/tổng/kho tính lại ở Backend trong transaction; snapshot tên+giá vào `OrderItem`.
- Hủy đơn chỉ `PENDING/CONFIRMED → CANCELLED` + hoàn kho (idempotent).
- Refresh token rotation + phát hiện tái sử dụng (thu hồi cả chuỗi).
- Thanh toán giai đoạn đầu: `COD` + xác nhận nội bộ (`BANKING` đối soát thủ công).
