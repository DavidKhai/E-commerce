import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

export interface DashboardOverview {
  revenue: number;
  ordersCount: number;
  usersCount: number;
  productsCount: number;
  lowStockCount: number;
  ordersByStatus: { status: string; count: number }[];
  topProducts: { productId: string | null; name: string; quantity: number; revenue: number }[];
}

/** Service riêng của module dashboard (không share với module khác). */
@Injectable()
export class DashboardApiService {
  private readonly api = inject(ApiService);

  overview() {
    return this.api.get<DashboardOverview>('/dashboard/overview');
  }
}
