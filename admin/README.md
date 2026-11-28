# Admin Console — E-Commerce

Angular 22 + Angular Material. 12 module độc lập, mỗi model 1 module tự chứa
(service + list/dialog riêng, không import lẫn nhau):

`users`, `roles`, `products`, `categories`, `orders`, `order-items`,
`payments`, `addresses`, `carts`, `cart-items`, `refresh-tokens`, `user-roles`
(+ `dashboard` tổng quan ở shell dùng chung).

## Tài khoản đăng nhập

Tài khoản ADMIN được seed sẵn từ backend:

- Email: `admin@example.com`
- Mật khẩu: `Admin123!`

(Tài khoản `STAFF` cũng đăng nhập được, nhưng 4 mục `Người dùng`,
`Vai trò`, `Phiên đăng nhập`, `Phân quyền` chỉ ADMIN mới thấy và gọi được API.
**Đổi mật khẩu ngay sau lần đầu đăng nhập.**)

Nếu báo sai mật khẩu: chạy lại seed trong `backend/`:

```powershell
npm.cmd run prisma:seed
```

## Chạy project (3 terminal, thứ tự quan trọng)

Yêu cầu: Node.js 22.12+, PostgreSQL đang chạy, database `ecommerce` đã tạo.

**Terminal 1 — Backend (`http://localhost:3000/api`):**

```powershell
cd D:\my-code\backend
npm.cmd install        # lần đầu
npx.cmd prisma migrate dev   # lần đầu (đặt tên migration, vd: init)
npm.cmd run prisma:seed      # lần đầu (tạo roles + admin)
npm.cmd run start:dev
```

**Terminal 2 — Admin Console (`http://localhost:4201`):**

```powershell
cd D:\my-code\admin
npm.cmd install        # lần đầu
npm.cmd start
```

**Terminal 3 — Storefront (`http://localhost:4200`, nếu cần test phía khách):**

```powershell
cd D:\my-code\frontend
npm.cmd install        # lần đầu
npm.cmd start
```

Mở `http://localhost:4201/auth/login` và đăng nhập bằng tài khoản ở trên.

## Lưu ý vận hành

- `backend/.env` chứa `FRONTEND_URL` (danh sách origin cách nhau dấu phẩy).
  Thêm web client mới thì nối vào đây rồi **restart backend** (Ctrl+C → chạy lại),
  vì `.env` chỉ đọc lúc khởi động.
- Auth dùng cookie HttpOnly: không lưu token ở FE. Reload trang vẫn giữ
  phiên (tự gọi `GET /auth/me`); hết hạn thì tự refresh, refresh hết hạn thì
  đá về trang login và xóa state.
- Không commit `backend/.env`, `node_modules/`, `dist/` (đã có `.gitignore`).
- Lỗi thường gặp:
  - `401` khi login: sai password (chạy lại seed) hoặc backend chưa chạy.
  - Lỗi CORS `Access-Control-Allow-Origin`: thiếu origin trong `FRONTEND_URL`
    của `backend/.env` → bổ sung rồi restart backend.
  - `Port 4201 already in use`: terminal `ng serve` cũ chưa tắt.
