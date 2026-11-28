import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

/**
 * HttpOnly cookie: không gắn Authorization header từ client.
 * Gắn withCredentials cho mọi request tới BE (apiBaseUrl tuyệt đối),
 * giữ fallback '/api' tương đối để không vỡ nếu đổi env về proxy.
 * Cookie SameSite=Lax vẫn gửi được vì 4200→3000 cùng site (localhost).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = environment.apiBaseUrl;
  if (!req.url.startsWith(base) && !req.url.startsWith('/api')) return next(req);
  return next(req.clone({ withCredentials: true }));
};
