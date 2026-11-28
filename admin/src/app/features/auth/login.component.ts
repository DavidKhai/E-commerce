import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

/** Đồng bộ với "version" trong admin/package.json. */
const APP_VERSION = 'v0.1.0';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <section class="signin-card" aria-labelledby="signin-title">
      <div class="signin-head">
        <h1 id="signin-title">Sign in to your account</h1>
        <span class="signin-logo" aria-hidden="true"><span class="logo-mark">A</span></span>
      </div>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label for="email">Email <span class="required" aria-hidden="true">*</span></label>
          <input
            id="email"
            class="pill-input"
            type="email"
            formControlName="email"
            autocomplete="username"
            required
            [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched"
            aria-describedby="email-error"
          />
          @if (form.controls.email.touched && form.controls.email.hasError('required')) {
            <p id="email-error" class="field-error" role="alert">Email is required</p>
          } @else if (form.controls.email.touched && form.controls.email.hasError('email')) {
            <p id="email-error" class="field-error" role="alert">Invalid email</p>
          }
        </div>
        <div class="field">
          <label for="password">Password <span class="required" aria-hidden="true">*</span></label>
          <div class="password-wrap">
            <input
              id="password"
              class="pill-input"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="password"
              autocomplete="current-password"
              required
              [attr.aria-invalid]="form.controls.password.invalid && form.controls.password.touched"
              aria-describedby="password-error"
            />
            <button
              type="button"
              class="eye-btn"
              (click)="showPassword.set(!showPassword())"
              [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
              [attr.aria-pressed]="showPassword()"
            >
              <mat-icon aria-hidden="true">{{ showPassword() ? 'visibility' : 'visibility_off' }}</mat-icon>
            </button>
          </div>
          @if (form.controls.password.touched && form.controls.password.hasError('required')) {
            <p id="password-error" class="field-error" role="alert">Password is required</p>
          }
        </div>
        <p class="access-hint">
          <mat-icon aria-hidden="true">shield</mat-icon>
          ADMIN or STAFF accounts only
        </p>
        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }
        <button class="signin-btn" type="submit" [disabled]="form.invalid || loading()">
          @if (loading()) {
            <mat-spinner diameter="20" />
          } @else {
            Sign in
          }
        </button>
      </form>
      <p class="signin-version">{{ version }}</p>
    </section>
  `,
  styles: [
    `
      :host {
        display: flex;
        justify-content: center;
        width: 100%;
      }
      .signin-card {
        width: min(480px, 100%);
        background: #fff;
        border-radius: 24px;
        box-shadow: 0 24px 64px rgba(27, 42, 107, 0.22);
        padding: 36px 36px 24px;
      }
      .signin-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 28px;
      }
      .signin-head h1 {
        margin: 0;
        font-size: 26px;
        font-weight: 750;
        letter-spacing: -0.02em;
        color: #101c33;
      }
      .signin-logo {
        display: inline-flex;
        align-items: center;
        flex: none;
      }
      .logo-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: #2ebd85;
        color: #fff;
        font-weight: 800;
        font-size: 19px;
      }
      form {
        display: flex;
        flex-direction: column;
      }
      .field {
        margin-bottom: 20px;
      }
      .field label {
        display: block;
        font-size: 15px;
        font-weight: 600;
        color: #101c33;
        margin-bottom: 8px;
      }
      .required {
        color: #d92d20;
      }
      .pill-input {
        width: 100%;
        box-sizing: border-box;
        height: 52px;
        border: 1px solid transparent;
        border-radius: 999px;
        background: #eef1f6;
        padding: 0 20px;
        font: inherit;
        font-size: 15px;
        color: #101c33;
      }
      .pill-input:focus {
        outline: 2px solid var(--admin-accent);
        outline-offset: 2px;
        border-color: var(--admin-accent);
        background: #fff;
      }
      .password-wrap {
        position: relative;
      }
      .password-wrap .pill-input {
        padding-right: 52px;
      }
      .eye-btn {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: #5b6b7c;
        cursor: pointer;
      }
      .eye-btn:hover {
        background: rgba(16, 28, 51, 0.06);
      }
      .field-error {
        margin: 8px 4px 0;
        font-size: 13px;
        color: #b42318;
      }
      .access-hint {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 16px;
        color: var(--admin-muted);
        font-size: 13px;
      }
      .access-hint mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
      .error-text {
        margin: 0 0 16px;
        color: #b42318;
        font-size: 14px;
      }
      .signin-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        min-height: 52px;
        border: none;
        border-radius: 999px;
        background: var(--admin-accent-strong);
        color: #fff;
        font: inherit;
        font-size: 16px;
        font-weight: 650;
        cursor: pointer;
      }
      .signin-btn:hover:not(:disabled) {
        filter: brightness(1.08);
      }
      .signin-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .signin-version {
        margin: 20px 0 0;
        text-align: right;
        font-size: 13px;
        color: var(--admin-faint);
      }
      @media (max-width: 560px) {
        .signin-card {
          padding: 28px 22px 20px;
        }
        .signin-head h1 {
          font-size: 22px;
        }
      }
    `,
  ],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly version = APP_VERSION;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(email, password).subscribe({
      next: (user) => {
        this.loading.set(false);
        if (user.role !== 'ADMIN' && user.role !== 'STAFF') {
          this.error.set('Account has no admin access.');
          this.auth.logout().subscribe();
          return;
        }
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        void this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error?.message ?? 'Login failed.');
      },
    });
  }
}
