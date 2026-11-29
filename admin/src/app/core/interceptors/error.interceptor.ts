import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

let sessionExpiredHandling = false;

/**
 * Token het han/bi thu hoi: bao user, xoa session cuc bo (de guard khong
 * dung tin stale ma day ve dashboard), dua ve login giu returnUrl.
 * Chi chay 1 lan cho ca loat 401 song song.
 */
function handleSessionExpired(router: Router, auth: AuthService, snack: MatSnackBar): void {
  if (sessionExpiredHandling) return;
  sessionExpiredHandling = true;
  auth.clearSession();
  snack.open('Your session has expired. Please sign in again.', 'Close', { duration: 5000 });
  void router
    .navigate(['/auth/login'], { queryParams: { returnUrl: router.url } })
    .finally(() => {
      sessionExpiredHandling = false;
    });
}

/** Map lỗi chung: 401 → thong bao + ve /auth/login (trừ probe me), còn lại ném tiếp cho module xử lý. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const snack = inject(MatSnackBar);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isAuthProbe = req.url.includes('/auth/me') || req.url.includes('/auth/refresh');
      if (err.status === 401 && !isAuthProbe && !router.url.startsWith('/auth')) {
        handleSessionExpired(router, auth, snack);
      }
      return throwError(() => err);
    }),
  );
};
