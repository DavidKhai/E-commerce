import { Injectable, inject } from '@angular/core';
import { Page } from '../models/api.model';
import { CreateOrderDto, Order } from '../models/order.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = inject(ApiService);

  /** Đặt hàng; gửi Idempotency-Key để retry an toàn không tạo trùng đơn. */
  create(dto: CreateOrderDto) {
    const key = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}`;
    return this.api.post<Order>('/orders', dto, { 'Idempotency-Key': key });
  }

  mine(params?: { page?: number; limit?: number; status?: string }) {
    return this.api.get<Page<Order>>('/orders', { ...params });
  }

  detail(id: string) {
    return this.api.get<Order>(`/orders/${id}`);
  }

  cancel(id: string) {
    return this.api.post<Order>(`/orders/${id}/cancel`, {});
  }

  /** Admin: liệt kê toàn bộ đơn (BE kiểm tra quyền, scope=all). */
  all(params?: { page?: number; limit?: number; status?: string }) {
    return this.api.get<Page<Order>>('/orders', { scope: 'all', ...params });
  }

  updateStatus(id: string, status: string) {
    return this.api.patch<Order>(`/orders/${id}/status`, { status });
  }
}
