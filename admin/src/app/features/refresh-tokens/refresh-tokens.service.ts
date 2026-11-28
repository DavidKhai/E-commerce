import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export interface AdminRefreshToken {
  id: string;
  userId: string;
  user?: { id: string; email: string; fullName: string };
  createdAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  replacedById?: string | null;
}

/** Service RIÊNG của module refresh-tokens: giám sát + thu hồi phiên đăng nhập. */
@Injectable()
export class RefreshTokensApiService {
  private readonly api = inject(ApiService);

  list(params?: { page?: number; limit?: number }) {
    return this.api.get<Page<AdminRefreshToken>>('/auth/refresh-tokens', { ...params });
  }

  revoke(id: string) {
    return this.api.delete<{ message: string }>(`/auth/refresh-tokens/${id}`);
  }
}
