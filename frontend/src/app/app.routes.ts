import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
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
        title: 'Home',
      },
      {
        path: 'products',
        loadComponent: () => import('./features/products/product-list.component').then((m) => m.ProductListComponent),
        title: 'Products',
      },
      {
        path: 'products/:slug',
        loadComponent: () => import('./features/products/product-detail.component').then((m) => m.ProductDetailComponent),
        title: 'Product details',
      },
      {
        path: 'cart',
        loadComponent: () => import('./features/cart/cart.component').then((m) => m.CartComponent),
        canActivate: [authGuard],
        title: 'Cart',
      },
      {
        path: 'checkout',
        loadComponent: () => import('./features/checkout/checkout.component').then((m) => m.CheckoutComponent),
        canActivate: [authGuard],
        title: 'Checkout',
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/orders/order-list.component').then((m) => m.OrderListComponent),
        canActivate: [authGuard],
        title: 'My orders',
      },
      {
        path: 'orders/:id',
        loadComponent: () => import('./features/orders/order-detail.component').then((m) => m.OrderDetailComponent),
        canActivate: [authGuard],
        title: 'Order details',
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent),
        canActivate: [authGuard],
        title: 'Account',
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
        title: 'Sign in',
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
        title: 'Sign up',
      },
      { path: '', pathMatch: 'full', redirectTo: 'login' },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: 'Not found',
  },
];
