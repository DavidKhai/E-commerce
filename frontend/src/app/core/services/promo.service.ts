import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';

export interface PromoPreview {
  code: string;
  type: 'PERCENT' | 'FIXED';
  subtotal: number;
  eligibleSubtotal: number;
  discount: number;
  total: number;
  minOrderAmount: number;
}

/** Preview mã giảm giá ở checkout (backend tính từ giỏ + giá DB, chưa trừ tiền). */
@Injectable({ providedIn: 'root' })
export class PromoService {
  private readonly api = inject(ApiService);

  preview(code: string) {
    return this.api.post<PromoPreview>('/promos/preview', { code: code.trim() });
  }

  /** Co bat/tat promo (admin chinh trong Settings > promo_enabled). */
  enabled() {
    return this.api.get<{ promoEnabled: boolean }>('/settings/public');
  }
}
