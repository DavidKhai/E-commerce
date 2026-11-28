import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export interface AdminCartProduct {
  id: string;
  name: string;
  price: number | string;
  salePrice?: number | string | null;
}

export interface AdminCartItem {
  id: string;
  productId: string;
  quantity: number;
  product?: AdminCartProduct;
}

export interface AdminCart {
  id: string;
  userId: string;
  user?: { id: string; email: string; fullName: string };
  items: AdminCartItem[];
  updatedAt: string;
}

/** Service RIÊNG của module carts: xem giỏ hàng của khách (không sửa hộ). */
@Injectable()
export class CartsApiService {
  private readonly api = inject(ApiService);

  all(params?: { page?: number; limit?: number }) {
    return this.api.get<Page<AdminCart>>('/cart/all', { ...params });
  }
}
