import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

/** Map lỗi chung: 401 → /auth/login (trừ probe me/refresh và chính login/register để popup tự báo lỗi). */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isAuthProbe = req.url.includes('/auth/me') || req.url.includes('/auth/refresh');
      const isAuthAction = req.url.includes('/auth/login') || req.url.includes('/auth/register');
      if (err.status === 401 && !isAuthProbe && !isAuthAction && !router.url.startsWith('/auth')) {
        void router.navigate(['/auth/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => err);
    }),
  );
};
