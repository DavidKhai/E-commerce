# E-Commerce Frontend — Angular 22 Standalone (MASTER PROMPT)

## Khung

- `src/main.ts` bootstrap `AppComponent` với `appConfig` (không NgModule).
- `src/main.server.ts` bootstrap SSR với `BootstrapContext` (bắt buộc từ Angular 20.3+).
- `src/app/app.config.ts`: `provideZoneChangeDetection` + `provideRouter` + `provideHttpClient(withFetch, interceptors)` + `provideAnimationsAsync`.
- `src/app/app.routes.ts`: lazy `loadComponent` toàn bộ; `CustomerLayout` (public) / `AuthLayout` (guest) / `AdminLayout` (adminGuard); guards `authGuard`/`guestGuard`/`adminGuard`/`superAdminGuard`.
- `core/`: `models/` (User, Product, Category, Cart, Order, Address, Page, ApiError),
  `services/` (ApiService base `/api`, AuthService signals cookie-based, Product/Category/Cart/Order/Address/User/Dashboard),
  `guards/`, `interceptors/` (withCredentials + map 401 → /auth/login, trừ probe me/refresh).
- `shared/`: header/footer/loading/empty-state/confirm-dialog/product-card + pipe `vnd`.
- `layouts/`: customer (header + outlet + footer), admin (toolbar + sidenav), auth (outlet).
- `features/`: home, products (list/detail), cart, checkout, orders (list/detail), profile, auth (login/register), not-found, admin (dashboard/products/categories/orders/users).
- API: `environment.apiBaseUrl = 'http://localhost:3000/api'` (gọi thẳng BE, không qua proxy).
- CSR thuần (không SSR). Auth: HttpOnly cookie + `withCredentials`; giỏ vãng lai localStorage, gộp vào server sau login.
- Chạy: `npm install` (Node 22.12+) → `ng serve` (`http://localhost:4200`, backend `:3000`).
