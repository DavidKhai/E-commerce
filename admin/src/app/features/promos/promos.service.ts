import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export interface Promo {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED';
  percent?: number | null;
  amount?: number | string | null;
  maxDiscount?: number | string | null;
  minOrderAmount?: number | string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  active: boolean;
  totalLimit?: number | null;
  perUserLimit?: number | null;
  productIds?: string[];
  _count?: { usages: number };
  createdAt: string;
  updatedAt: string;
}

export interface SavePromoDto {
  code: string;
  type: 'PERCENT' | 'FIXED';
  percent?: number;
  amount?: number;
  maxDiscount?: number;
  minOrderAmount?: number;
  startsAt?: string;
  endsAt?: string;
  active?: boolean;
  totalLimit?: number;
  perUserLimit?: number;
  productIds?: string[];
}

/** Service RIÊNG của module promos: CRUD mã giảm giá (không share với module khác). */
@Injectable()
export class PromosApiService {
  private readonly api = inject(ApiService);

  list(params: { search?: string; page?: number; limit?: number } = {}) {
    return this.api.get<Page<Promo>>('/promos', { ...params });
  }

  get(id: string) {
    return this.api.get<Promo>(`/promos/${id}`);
  }

  create(dto: SavePromoDto) {
    return this.api.post<Promo>('/promos', dto);
  }

  update(id: string, dto: Partial<SavePromoDto>) {
    return this.api.patch<Promo>(`/promos/${id}`, dto);
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/promos/${id}`);
  }

  /** Danh sách sản phẩm cho dropdown chọn phạm vi áp dụng (tự gọi API, không share service). */
  listProducts(params: { search?: string; limit?: number } = {}) {
    return this.api.get<Page<{ id: string; name: string }>>('/products', {
      limit: params.limit ?? 100,
      ...(params.search ? { search: params.search } : {}),
    });
  }
}
