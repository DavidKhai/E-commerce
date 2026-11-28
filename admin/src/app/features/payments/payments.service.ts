import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export interface AdminPayment {
  id: string;
  orderId: string;
  method: string;
  amount: number | string;
  status: 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED';
  transactionCode?: string | null;
  paidAt?: string | null;
  order?: { id: string; orderCode?: string; totalAmount: number | string; userId: string };
}

/** Service RIÊNG của module payments: xem + xác nhận đã thanh toán (COD/đối soát). */
@Injectable()
export class PaymentsApiService {
  private readonly api = inject(ApiService);

  list(params?: { page?: number; limit?: number; status?: string }) {
    return this.api.get<Page<AdminPayment>>('/payments', { ...params });
  }

  markPaid(orderId: string, transactionCode?: string) {
    return this.api.patch<AdminPayment>(`/payments/${orderId}/paid`, { transactionCode });
  }
}
