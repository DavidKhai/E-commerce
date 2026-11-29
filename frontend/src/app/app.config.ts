import { ApplicationConfig, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { TitleStrategy, provideRouter, withEnabledBlockingInitialNavigation, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { AuthService } from './core/services/auth.service';
import { I18nService } from './core/services/i18n.service';
import { I18nPaginatorIntl } from './shared/i18n/paginator-intl';
import { I18nTitleStrategy } from './shared/i18n/i18n-title.strategy';

/** Khôi phục session từ HttpOnly cookie ngay khi app khởi động (401 = chưa login, không throw). */
export const appConfig: ApplicationConfig = {
  providers: [
    provideAppInitializer(() => firstValueFrom(inject(AuthService).me())),
    provideAppInitializer(() => inject(I18nService).init()),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withEnabledBlockingInitialNavigation(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    { provide: MatPaginatorIntl, useClass: I18nPaginatorIntl },
    { provide: TitleStrategy, useClass: I18nTitleStrategy },
    // Fetch đã là backend mặc định của HttpClient từ v22 → không cần withFetch().
    // @angular/animations đã deprecated toàn bộ (xóa ở v23) → không provide gì cả;
    // Material vẫn chạy bình thường (chỉ mất hiệu ứng chuyển động).
    // Cần animation thì dùng CSS animate.enter/animate.leave, không cần import.
    provideHttpClient(withInterceptors([loadingInterceptor, authInterceptor, errorInterceptor])),
  ],
};
