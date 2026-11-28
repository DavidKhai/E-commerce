# E-Commerce (Angular + NestJS)

Monorepo 3 project độc lập:

- `frontend/` — Angular 22 storefront cho khách (chạy `http://localhost:4200`).
- `admin/` — Angular 22 Admin Console: 12 module model độc lập (chạy `http://localhost:4201`).
- `backend/` — NestJS Modular Monolith + PostgreSQL + Prisma (chạy `http://localhost:3000/api`).

Cả hai FE gọi thẳng `http://localhost:3000/api` qua `environment.apiBaseUrl` (không proxy).
Chi tiết xem `frontend/ARCHITECTURE.md`, `backend/README-BACKEND.md`.
