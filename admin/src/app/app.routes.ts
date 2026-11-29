import { Routes } from '@angular/router';
import { guestGuard, requireAdmin, requireLogin, requireStaff } from './core/guards/auth.guard';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { ShellLayoutComponent } from './layouts/shell-layout/shell-layout.component';

export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: [guestGuard],
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
        title: 'Admin login',
      },
      { path: '', pathMatch: 'full', redirectTo: 'login' },
    ],
  },
  {
    path: '',
    component: ShellLayoutComponent,
    canActivate: [requireLogin, requireStaff],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        title: 'Dashboard',
      },
      {
        path: 'users',
        loadComponent: () => import('./features/users/users-list/users-list.component').then((m) => m.UsersListComponent),
        canActivate: [requireAdmin],
        title: 'User',
      },
      {
        path: 'roles',
        loadComponent: () => import('./features/roles/roles-list/roles-list.component').then((m) => m.RolesListComponent),
        canActivate: [requireAdmin],
        title: 'Role',
      },
      {
        path: 'products',
        loadComponent: () => import('./features/products/products-list/products-list.component').then((m) => m.ProductsListComponent),
        title: 'Product',
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/categories/categories-list/categories-list.component').then((m) => m.CategoriesListComponent),
        title: 'Category',
      },
      {
        path: 'promos',
        loadComponent: () =>
          import('./features/promos/promos-list/promos-list.component').then((m) => m.PromosListComponent),
        title: 'Promo',
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/orders/orders-list/orders-list.component').then((m) => m.OrdersListComponent),
        title: 'Order',
      },
      {
        path: 'order-items',
        loadComponent: () =>
          import('./features/order-items/order-items-list/order-items-list.component').then((m) => m.OrderItemsListComponent),
        title: 'OrderItem',
      },
      {
        path: 'payments',
        loadComponent: () =>
          import('./features/payments/payments-list/payments-list.component').then((m) => m.PaymentsListComponent),
        title: 'Payment',
      },
      {
        path: 'addresses',
        loadComponent: () =>
          import('./features/addresses/addresses-list/addresses-list.component').then((m) => m.AddressesListComponent),
        title: 'Address',
      },
      {
        path: 'carts',
        loadComponent: () => import('./features/carts/carts-list/carts-list.component').then((m) => m.CartsListComponent),
        title: 'Cart',
      },
      {
        path: 'cart-items',
        loadComponent: () =>
          import('./features/cart-items/cart-items-list/cart-items-list.component').then((m) => m.CartItemsListComponent),
        title: 'CartItem',
      },
      {
        path: 'refresh-tokens',
        loadComponent: () =>
          import('./features/refresh-tokens/refresh-tokens-list/refresh-tokens-list.component').then((m) => m.RefreshTokensListComponent),
        canActivate: [requireAdmin],
        title: 'RefreshToken',
      },
      {
        path: 'user-roles',
        loadComponent: () =>
          import('./features/user-roles/user-roles-list/user-roles-list.component').then((m) => m.UserRolesListComponent),
        canActivate: [requireAdmin],
        title: 'UserRole',
      },
      {
        path: 'languages',
        loadComponent: () =>
          import('./features/languages/languages-list/languages-list.component').then((m) => m.LanguagesListComponent),
        canActivate: [requireAdmin],
        title: 'Language',
      },
      {
        path: 'translations',
        loadComponent: () =>
          import('./features/translations/translations.component').then((m) => m.TranslationsComponent),
        canActivate: [requireAdmin],
        title: 'Translations',
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings-list/settings-list.component').then((m) => m.SettingsListComponent),
        canActivate: [requireAdmin],
        title: 'Settings',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
