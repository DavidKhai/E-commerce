import { Injectable, inject } from '@angular/core';
import { Page } from '../models/api.model';
import { User } from '../models/user.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly api = inject(ApiService);

  updateMe(dto: { name?: string; phone?: string; avatarUrl?: string }) {
    const { name, ...rest } = dto;
    return this.api.patch<{ user: User }>('/users/me', { ...rest, ...(name ? { fullName: name } : {}) });
  }

  all(params?: { page?: number; limit?: number; search?: string }) {
    return this.api.get<Page<User>>('/users', { ...params });
  }

  detail(id: string) {
    return this.api.get<User>(`/users/${id}`);
  }

  setLocked(id: string, locked: boolean) {
    return this.api.patch<{ user: User }>(`/users/${id}/lock`, { locked });
  }

  setRoles(id: string, roles: string[]) {
    return this.api.patch<{ user: User }>(`/users/${id}/roles`, { roles });
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/users/${id}`);
  }
}
