import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService, Page } from '../../core/services/api.service';

// Interface khai báo riêng trong module (không import từ module carts).
interface CartOwner {
  id: string;
  email: string;
  fullName: string;
}

interface CartProduct {
  id: string;
  name: string;
  price: number | string;
  salePrice?: number | string | null;
}

interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  product?: CartProduct;
}

interface CartWithOwner {
  id: string;
  userId: string;
  user?: CartOwner;
  items: CartItem[];
}

export interface AdminCartItemRow {
  id: string;
  productId: string;
  quantity: number;
  product?: CartProduct;
  cartId: string;
  ownerEmail: string;
  unitPrice: number;
  lineTotal: number;
}

/** Service RIÊNG của module cart-items: đọc món trong giỏ (không tạo/sửa trực tiếp). */
@Injectable()
export class CartItemsApiService {
  private readonly api = inject(ApiService);

  private toRow(cart: CartWithOwner, it: CartItem): AdminCartItemRow {
    const base = Number(it.product?.price ?? 0);
    const sale = it.product?.salePrice;
    const unit = sale == null ? base : Number(sale);
    return {
      id: it.id,
      productId: it.productId,
      quantity: it.quantity,
      product: it.product,
      cartId: cart.id,
      ownerEmail: cart.user?.email ?? cart.userId,
      unitPrice: unit,
      lineTotal: unit * it.quantity,
    };
  }

  list(params?: { page?: number; limit?: number }) {
    return this.api
      .get<Page<CartWithOwner>>('/cart/all', { ...params })
      .pipe(
        map((page) => ({
          ...page,
          data: page.data.flatMap((c) => c.items.map((it) => this.toRow(c, it))),
        })),
      );
  }
}
