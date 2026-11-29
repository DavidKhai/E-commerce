import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { langGuard, langMatcher, legacyLangRedirectGuard } from './core/guards/lang.guard';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { CustomerLayoutComponent } from './layouts/customer-layout/customer-layout.component';

/**
 * Moi URL deu mang prefix :lang (vd /en/home, /vi/cart):
 * - Paste link /vi/home -> langGuard dong bo tieng Viet truoc khi render.
 * - Path cu khong prefix (/home) -> legacyLangRedirectGuard gan prefix roi di tiep.
 */
const customerChildren: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'home',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
    title: 'Home',
  },
  {
    path: 'products',
    loadComponent: () => import('./features/products/product-list/product-list.component').then((m) => m.ProductListComponent),
    title: 'Products',
  },
  {
    path: 'products/:slug',
    loadComponent: () => import('./features/products/product-detail/product-detail.component').then((m) => m.ProductDetailComponent),
    title: 'Product details',
  },
  {
    path: 'showroom',
    loadComponent: () => import('./features/showroom/showroom.component').then((m) => m.ShowroomComponent),
    title: '3D Showroom',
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
    loadComponent: () => import('./features/orders/order-list/order-list.component').then((m) => m.OrderListComponent),
    canActivate: [authGuard],
    title: 'My orders',
  },
  {
    path: 'orders/:id',
    loadComponent: () => import('./features/orders/order-detail/order-detail.component').then((m) => m.OrderDetailComponent),
    canActivate: [authGuard],
    title: 'Order details',
  },
  {
    path: 'profile',
    loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent),
    canActivate: [authGuard],
    title: 'Account',
  },
];

const authChildren: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
    title: 'Sign in',
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
    title: 'Sign up',
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
];

export const routes: Routes = [
  {
    matcher: langMatcher,
    canActivate: [langGuard],
    children: [
      { path: '', component: CustomerLayoutComponent, children: customerChildren },
      {
        path: 'auth',
        component: AuthLayoutComponent,
        canActivate: [guestGuard],
        children: authChildren,
      },
      {
        path: '**',
        loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
        title: 'Not found',
      },
    ],
  },
  {
    path: '**',
    canActivate: [legacyLangRedirectGuard],
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: 'Not found',
  },
];
