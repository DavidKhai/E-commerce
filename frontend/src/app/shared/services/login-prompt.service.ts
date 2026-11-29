import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { lastValueFrom } from 'rxjs';
import type { AuthDialogResult } from '../../features/auth/login/login.component';

const DIALOG_CONFIG = {
  width: '500px',
  maxWidth: 'calc(100vw - 32px)',
  autoFocus: 'dialog' as const,
  panelClass: 'auth-dialog',
} as const;

/**
 * Mo popup dang nhap/dang ky khi khach can quyen.
 * Tra ve true khi user da xac thuc (login hoac register thanh cong).
 */
@Injectable({ providedIn: 'root' })
export class LoginPromptService {
  private readonly dialog = inject(MatDialog);

  async ensureLogin(): Promise<boolean> {
    let mode: 'login' | 'register' = 'login';
    for (let i = 0; i < 6; i++) {
      let result: AuthDialogResult | undefined;
      if (mode === 'login') {
        const { LoginComponent } = await import('../../features/auth/login/login.component');
        result = await lastValueFrom(this.dialog.open(LoginComponent, DIALOG_CONFIG).afterClosed());
      } else {
        const { RegisterComponent } = await import('../../features/auth/register/register.component');
        result = await lastValueFrom(this.dialog.open(RegisterComponent, DIALOG_CONFIG).afterClosed());
      }
      if (result === true) return true;
      if (result === 'login' || result === 'register') {
        mode = result;
        continue;
      }
      return false;
    }
    return false;
  }
}
