import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, map, of, tap } from 'rxjs';
import { AuthUserResponse, User, UserRole } from '../models/user.model';
import { ApiService } from './api.service';

/**
 * Auth tập trung cho HttpOnly cookie (MASTER §7):
 * không lưu token ở client; Backend quyết định quyền thực tế.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  private readonly userSignal = signal<User | null>(null);
  readonly currentUser = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.userSignal() !== null);
  readonly role = computed<UserRole | null>(() => this.userSignal()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN' || this.role() === 'STAFF');

  login(email: string, password: string) {
    return this.api.post<AuthUserResponse>('/auth/login', { email, password }).pipe(
      tap((res) => this.userSignal.set(res.user)),
      map((res) => res.user),
    );
  }

  register(name: string, email: string, password: string, phone?: string) {
    return this.api
      .post<AuthUserResponse>('/auth/register', { fullName: name, email, password, phone })
      .pipe(
        tap((res) => this.userSignal.set(res.user)),
        map((res) => res.user),
      );
  }

  /** Xoa session cuc bo khi token het han/bi thu hoi (khong goi API). */
  clearSession(): void {
    this.userSignal.set(null);
  }

  /** Lấy user hiện tại (401 = chưa đăng nhập, không throw). */
  me() {
    return this.api.get<AuthUserResponse | User>('/auth/me').pipe(
      map((res) => (res as AuthUserResponse).user ?? (res as User)),
      tap((user) => this.userSignal.set(user)),
      catchError(() => {
        this.userSignal.set(null);
        return of(null);
      }),
    );
  }

  refresh() {
    return this.api.post<AuthUserResponse>('/auth/refresh', {}).pipe(
      tap((res) => this.userSignal.set(res.user)),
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
        return of({ message: 'Đã đăng xuất.' });
      }),
    );
  }

  changePassword(oldPassword: string, newPassword: string) {
    return this.api.post<{ message: string }>('/auth/change-password', { oldPassword, newPassword });
  }
}
