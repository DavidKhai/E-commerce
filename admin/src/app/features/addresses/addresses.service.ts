import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export interface AdminAddress {
  id: string;
  userId: string;
  receiverName: string;
  phone: string;
  address: string;
  province?: string | null;
  district?: string | null;
  ward?: string | null;
  isDefault: boolean;
  user?: { id: string; email: string; fullName: string };
}

/** Service RIÊNG của module addresses: xem địa chỉ của khách (không sửa hộ). */
@Injectable()
export class AddressesApiService {
  private readonly api = inject(ApiService);

  all(params?: { page?: number; limit?: number; search?: string }) {
    return this.api.get<Page<AdminAddress>>('/addresses/all', { ...params });
  }
}
