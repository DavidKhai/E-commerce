import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { I18nService } from '../services/i18n.service';

/** Map lỗi chung: 401 → /{lang}/auth/login (trừ probe me/refresh và chính login/register để popup tự báo lỗi). */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const i18n = inject(I18nService);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isAuthProbe = req.url.includes('/auth/me') || req.url.includes('/auth/refresh');
      const isAuthAction = req.url.includes('/auth/login') || req.url.includes('/auth/register');
      const segs = router.url.split('?')[0].split('/').filter(Boolean);
      const isAuthPage = segs[0] === 'auth' || segs[1] === 'auth';
      if (err.status === 401 && !isAuthProbe && !isAuthAction && !isAuthPage) {
        void router.navigate(i18n.route(['auth', 'login']), { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => err);
    }),
  );
};
