import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, map, of, tap } from 'rxjs';
import { ApiService } from './api.service';

export type StaffRole = 'ADMIN' | 'STAFF' | 'CUSTOMER';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
}

/**
 * Auth shell dùng chung cho toàn bộ admin console (cookie HttpOnly,
 * không lưu token ở client). Mỗi module model KHÔNG tự viết auth riêng.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  private readonly userSignal = signal<StaffUser | null>(null);
  readonly currentUser = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.userSignal() !== null);
  readonly role = computed<StaffRole | null>(() => this.userSignal()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly isStaff = computed(() => this.role() === 'ADMIN' || this.role() === 'STAFF');

  login(email: string, password: string) {
    return this.api.post<{ user: StaffUser }>('/auth/login', { email, password }).pipe(
      tap((res) => this.userSignal.set(res.user)),
      map((res) => res.user),
    );
  }

  /** Xoa session cuc bo khi token het han/bi thu hoi (khong goi API). */
  clearSession(): void {
    this.userSignal.set(null);
  }

  me() {
    return this.api.get<{ user: StaffUser } | StaffUser>('/auth/me').pipe(
      map((res) => (res as { user: StaffUser }).user ?? (res as StaffUser)),
      tap((user) => this.userSignal.set(user)),
      catchError(() => {
        this.userSignal.set(null);
        return of(null);
      }),
    );
  }

  logout() {
    return this.api.post<{ message: string }>('/auth/logout', {}).pipe(
      tap(() => this.userSignal.set(null)),
      catchError(() => {
        this.userSignal.set(null);
        return of({ message: 'Logged out.' });
      }),
    );
  }
}
