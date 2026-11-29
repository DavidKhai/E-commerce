import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { I18nService } from '../services/i18n.service';

/** Chặn trang cần đăng nhập; thử me() một lần khi reload trang. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const i18n = inject(I18nService);
  if (auth.isLoggedIn()) return true;
  return auth
    .me()
    .pipe(
      map((user) =>
        user ? true : router.createUrlTree(i18n.route(['auth', 'login']), { queryParams: { returnUrl: state.url } }),
      ),
    );
};

/** Chặn trang login/register khi đã đăng nhập. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const i18n = inject(I18nService);
  if (auth.isLoggedIn()) return router.createUrlTree(i18n.route(['home']));
  return auth.me().pipe(map((user) => (user ? router.createUrlTree(i18n.route(['home'])) : true)));
};
