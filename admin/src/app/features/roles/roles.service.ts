import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

export interface AdminRole {
  id: number;
  name: string;
  description?: string | null;
  _count?: { users: number };
}

/** Service RIÊNG của module roles: CRUD vai trò. */
@Injectable()
export class RolesApiService {
  private readonly api = inject(ApiService);

  list() {
    return this.api.get<AdminRole[]>('/roles');
  }

  create(dto: { name: string; description?: string }) {
    return this.api.post<AdminRole>('/roles', dto);
  }

  update(id: number, dto: { name?: string; description?: string }) {
    return this.api.patch<AdminRole>(`/roles/${id}`, dto);
  }

  remove(id: number) {
    return this.api.delete<{ message: string }>(`/roles/${id}`);
  }
}
