import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

/** Gắn withCredentials cho mọi request tới BE (cookie HttpOnly). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = environment.apiBaseUrl;
  if (!req.url.startsWith(base) && !req.url.startsWith('/api')) return next(req);
  return next(req.clone({ withCredentials: true }));
};
