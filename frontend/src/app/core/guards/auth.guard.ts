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
