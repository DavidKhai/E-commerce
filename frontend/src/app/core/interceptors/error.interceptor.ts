import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { I18nService } from '../services/i18n.service';

let sessionExpiredHandling = false;

/**
 * Token het han/bi thu hoi: bao user, xoa session cuc bo (de guard khong
 * dung tin stale ma day ve home), dua ve login giu returnUrl.
 * Chi chay 1 lan cho ca loat 401 song song.
 */
function handleSessionExpired(router: Router, auth: AuthService, snack: MatSnackBar, i18n: I18nService): void {
  if (sessionExpiredHandling) return;
  sessionExpiredHandling = true;
  auth.clearSession();
  snack.open(i18n.t('Your session has expired. Please sign in again.'), i18n.t('Close'), { duration: 5000 });
  void router.navigate(i18n.route(['home'])).finally(() => {
    sessionExpiredHandling = false;
  });
}

/** Map lỗi chung: 401 → toast + ve /{lang}/home (trừ probe me/refresh và chính login/register để popup tự báo lỗi). */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const i18n = inject(I18nService);
  const auth = inject(AuthService);
  const snack = inject(MatSnackBar);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isAuthProbe = req.url.includes('/auth/me') || req.url.includes('/auth/refresh');
      const isAuthAction = req.url.includes('/auth/login') || req.url.includes('/auth/register');
      const segs = router.url.split('?')[0].split('/').filter(Boolean);
      const isAuthPage = segs[0] === 'auth' || segs[1] === 'auth';
      if (err.status === 401 && !isAuthProbe && !isAuthAction && !isAuthPage) {
        handleSessionExpired(router, auth, snack, i18n);
      }
      return throwError(() => err);
    }),
  );
};
