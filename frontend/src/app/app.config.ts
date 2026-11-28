import { ApplicationConfig, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withEnabledBlockingInitialNavigation, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthService } from './core/services/auth.service';

/** Khôi phục session từ HttpOnly cookie ngay khi app khởi động (401 = chưa login, không throw). */
export const appConfig: ApplicationConfig = {
  providers: [
    provideAppInitializer(() => firstValueFrom(inject(AuthService).me())),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withEnabledBlockingInitialNavigation(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    // Fetch đã là backend mặc định của HttpClient từ v22 → không cần withFetch().
    // @angular/animations đã deprecated toàn bộ (xóa ở v23) → không provide gì cả;
    // Material vẫn chạy bình thường (chỉ mất hiệu ứng chuyển động).
    // Cần animation thì dùng CSS animate.enter/animate.leave, không cần import.
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
  ],
};
