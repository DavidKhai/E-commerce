import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Yêu cầu đăng nhập (mọi trang admin). */
export const requireLogin: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return true;
  return auth.me().pipe(map((user) => (user ? true : router.createUrlTree(['/auth/login']))));
};

/** Khu quản trị: ADMIN toàn quyền, STAFF tác nghiệp (BE kiểm tra lại từng API). */
export const requireStaff: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isStaff()) return true;
  if (auth.isLoggedIn()) return router.createUrlTree(['/auth/login']);
  return auth.me().pipe(
    map((user) => {
      if (!user) return router.createUrlTree(['/auth/login']);
      return user.role === 'ADMIN' || user.role === 'STAFF' ? true : router.createUrlTree(['/auth/login']);
    }),
  );
};

/** Riêng quản trị users/roles/tokens: chỉ ADMIN. */
export const requireAdmin: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAdmin()) return true;
  return router.createUrlTree(['/dashboard']);
};

/** Đã login thì không vào lại trang login. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return router.createUrlTree(['/dashboard']);
  return auth.me().pipe(map((user) => (user ? router.createUrlTree(['/dashboard']) : true)));
};
