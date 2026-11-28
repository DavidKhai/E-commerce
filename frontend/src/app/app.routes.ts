import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, superAdminGuard } from './core/guards/auth.guard';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { CustomerLayoutComponent } from './layouts/customer-layout/customer-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: CustomerLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
        title: 'Trang chủ',
      },
      {
        path: 'products',
        loadComponent: () => import('./features/products/product-list.component').then((m) => m.ProductListComponent),
        title: 'Sản phẩm',
      },
      {
        path: 'products/:slug',
        loadComponent: () => import('./features/products/product-detail.component').then((m) => m.ProductDetailComponent),
        title: 'Chi tiết sản phẩm',
      },
      {
        path: 'cart',
        loadComponent: () => import('./features/cart/cart.component').then((m) => m.CartComponent),
        canActivate: [authGuard],
        title: 'Giỏ hàng',
      },
      {
        path: 'checkout',
        loadComponent: () => import('./features/checkout/checkout.component').then((m) => m.CheckoutComponent),
        canActivate: [authGuard],
        title: 'Thanh toán',
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/orders/order-list.component').then((m) => m.OrderListComponent),
        canActivate: [authGuard],
        title: 'Đơn hàng của tôi',
      },
      {
        path: 'orders/:id',
        loadComponent: () => import('./features/orders/order-detail.component').then((m) => m.OrderDetailComponent),
        canActivate: [authGuard],
        title: 'Chi tiết đơn hàng',
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent),
        canActivate: [authGuard],
        title: 'Tài khoản',
      },
    ],
  },
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: [guestGuard],
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
        title: 'Đăng nhập',
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
        title: 'Đăng ký',
      },
      { path: '', pathMatch: 'full', redirectTo: 'login' },
    ],
  },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin/dashboard.component').then((m) => m.AdminDashboardComponent),
        title: 'Tổng quan',
      },
      {
        path: 'products',
        loadComponent: () => import('./features/admin/admin-products.component').then((m) => m.AdminProductsComponent),
        title: 'Quản lý sản phẩm',
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/admin/admin-categories.component').then((m) => m.AdminCategoriesComponent),
        title: 'Quản lý danh mục',
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/admin/admin-orders.component').then((m) => m.AdminOrdersComponent),
        title: 'Quản lý đơn hàng',
      },
      {
        path: 'users',
        loadComponent: () => import('./features/admin/admin-users.component').then((m) => m.AdminUsersComponent),
        canActivate: [superAdminGuard],
        title: 'Quản lý người dùng',
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: 'Không tìm thấy',
  },
];
