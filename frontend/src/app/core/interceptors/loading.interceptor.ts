import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

/** Bat spinner overlay cho moi API call; tat khi response (thanh cong hay loi) di qua. */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.startRequest();
  return next(req).pipe(finalize(() => loading.endRequest()));
};
