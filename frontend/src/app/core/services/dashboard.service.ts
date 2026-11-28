import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';

export interface DashboardOverview {
  revenue: number;
  ordersCount: number;
  usersCount: number;
  productsCount: number;
  lowStockCount: number;
  ordersByStatus: { status: string; count: number }[];
  topProducts: { productId: string | null; name: string; quantity: number; revenue: number }[];
  recentOrders: unknown[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);

  overview() {
    return this.api.get<DashboardOverview>('/dashboard/overview');
  }

  revenue(from?: string, to?: string) {
    return this.api.get<{ points: { date: string; revenue: number; orders: number }[] }>('/dashboard/revenue', {
      from,
      to,
    });
  }
}
