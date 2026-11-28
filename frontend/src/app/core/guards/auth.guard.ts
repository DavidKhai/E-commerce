import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Chặn trang cần đăng nhập; thử me() một lần khi reload trang. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return true;
  return auth.me().pipe(map((user) => (user ? true : router.createUrlTree(['/auth/login']))));
};

/** Chặn trang login/register khi đã đăng nhập. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return router.createUrlTree(['/']);
  return auth.me().pipe(map((user) => (user ? router.createUrlTree(['/']) : true)));
};

/** Khu admin: ADMIN toàn quyền, STAFF theo nghiệp vụ (BE kiểm tra lại từng API). */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAdmin()) return true;
  if (auth.isLoggedIn()) return router.createUrlTree(['/']);
  return auth.me().pipe(
    map((user) => {
      if (!user) return router.createUrlTree(['/auth/login']);
      return user.role === 'ADMIN' || user.role === 'STAFF' ? true : router.createUrlTree(['/']);
    }),
  );
};

/** Riêng quản lý người dùng: chỉ ADMIN (UI ẩn nút; BE vẫn chặn bằng RolesGuard). */
export const superAdminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.role() === 'ADMIN') return true;
  return router.createUrlTree(['/admin']);
};
