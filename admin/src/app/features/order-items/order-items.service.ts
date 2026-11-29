import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService, Page } from '../../core/services/api.service';

export interface AdminOrderRef {
  id: string;
  orderCode?: string;
  status: string;
}

export interface AdminOrderItemRow {
  id: string;
  orderId: string;
  orderCode?: string;
  orderStatus: string;
  promoCode?: string | null;
  productId?: string | null;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

interface RawItem {
  id: string;
  productId?: string | null;
  productNameSnapshot?: string;
  name?: string;
  unitPrice?: number;
  productPriceSnapshot?: number;
  price?: number;
  quantity: number;
  lineTotal?: number;
  subtotal?: number;
}

interface RawOrder {
  id: string;
  orderCode?: string;
  status: string;
  promoCode?: string | null;
  items: RawItem[];
}

/** Service RIÊNG của module order-items: đọc dòng hàng (không tạo/sửa trực tiếp). */
@Injectable()
export class OrderItemsApiService {
  private readonly api = inject(ApiService);

  private toRow(o: RawOrder, it: RawItem): AdminOrderItemRow {
    const unit = Number(it.unitPrice ?? it.productPriceSnapshot ?? it.price ?? 0);
    return {
      id: it.id,
      orderId: o.id,
      orderCode: o.orderCode,
      orderStatus: o.status,
      promoCode: o.promoCode ?? null,
      productId: it.productId,
      name: it.productNameSnapshot ?? it.name ?? 'Product',
      unitPrice: unit,
      quantity: it.quantity,
      lineTotal: Number(it.lineTotal ?? it.subtotal ?? unit * it.quantity),
    };
  }

  list(params?: { page?: number; limit?: number; status?: string }) {
    return this.api
      .get<Page<RawOrder>>('/orders', { scope: 'all', ...params })
      .pipe(
        map((page) => ({
          ...page,
          data: page.data.flatMap((o) => o.items.map((it) => this.toRow(o, it))),
        })),
      );
  }
}
