import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export type AdminOrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';

export interface AdminOrderItem {
  id: string;
  productId?: string | null;
  productNameSnapshot?: string;
  name?: string;
  unitPrice?: number;
  productPriceSnapshot?: number;
  quantity: number;
  lineTotal?: number;
  subtotal?: number;
}

export interface AdminOrder {
  id: string;
  orderCode?: string;
  userId: string;
  promoCode?: string | null;
  discountAmount?: number | string | null;
  totalAmount?: number;
  total?: number;
  shippingFee: number;
  status: AdminOrderStatus;
  paymentStatus: string;
  items: AdminOrderItem[];
  payment?: { method: string; amount: number; status: string } | null;
  createdAt: string;
}

export interface AdminOrderQuery {
  page?: number;
  limit?: number;
  status?: string;
}

/** Service RIÊNG của module orders: xem/cập nhật/hủy đơn (STAFF+). */
@Injectable()
export class OrdersApiService {
  private readonly api = inject(ApiService);

  all(params?: AdminOrderQuery) {
    return this.api.get<Page<AdminOrder>>('/orders', { scope: 'all', ...params });
  }

  detail(id: string) {
    return this.api.get<AdminOrder>(`/orders/${id}`);
  }

  updateStatus(id: string, status: string) {
    return this.api.patch<AdminOrder>(`/orders/${id}/status`, { status });
  }
}
