import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'STAFF' | 'CUSTOMER';
  phone?: string | null;
  avatarUrl?: string | null;
  status?: 'ACTIVE' | 'LOCKED';
  createdAt: string;
  updatedAt: string;
}

export interface UsersQuery {
  page?: number;
  limit?: number;
  search?: string;
}

/** Service RIÊNG của module users: CRUD + khóa/mở + phân quyền user. */
@Injectable()
export class UsersApiService {
  private readonly api = inject(ApiService);

  list(params?: UsersQuery) {
    return this.api.get<Page<AdminUser>>('/users', { ...params });
  }

  setLocked(id: string, locked: boolean) {
    return this.api.patch<{ user: AdminUser }>(`/users/${id}/lock`, { locked });
  }

  setRoles(id: string, roles: string[]) {
    return this.api.patch<{ user: AdminUser }>(`/users/${id}/roles`, { roles });
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/users/${id}`);
  }
}
