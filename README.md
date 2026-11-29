# E-Commerce (Angular + NestJS)

Monorepo 3 project độc lập:

- `frontend/` — Angular 22 storefront cho khách (chạy `http://localhost:4200`).
- `admin/` — Angular 22 Admin Console: 12 module model độc lập (chạy `http://localhost:4201`).
- `backend/` — NestJS Modular Monolith + PostgreSQL + Prisma (chạy `http://localhost:3000/api`).

Cả hai FE gọi thẳng `http://localhost:3000/api` qua `environment.apiBaseUrl` (không proxy).
Chi tiết xem `frontend/ARCHITECTURE.md`, `backend/README-BACKEND.md`.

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