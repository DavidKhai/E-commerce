import { Injectable, inject } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { ApiService, Page } from '../../core/services/api.service';

export interface RoleRef {
  id: number;
  name: string;
  description?: string | null;
}

export interface UserWithRole {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface UserRoleRow extends UserWithRole {
  roles: string[];
}

/** Service RIÊNG của module user-roles: ma trận user × role + gán quyền. */
@Injectable()
export class UserRolesApiService {
  private readonly api = inject(ApiService);

  loadMatrix(search?: string) {
    return forkJoin({
      users: this.api.get<Page<UserWithRole>>('/users', { limit: 100, ...(search ? { search } : {}) }),
      roles: this.api.get<RoleRef[]>('/roles'),
    }).pipe(
      map(({ users, roles }) => ({
        rows: users.data.map((u) => ({ ...u, roles: [u.role] })),
        roles,
        total: users.meta.total,
      })),
    );
  }

  setRoles(userId: string, roles: string[]) {
    return this.api.patch<{ user: UserWithRole }>(`/users/${userId}/roles`, { roles });
  }
}
