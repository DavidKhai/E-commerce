import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

export type AuthDialogResult = boolean | 'login' | 'register';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <mat-card class="card-narrow">
      <mat-card-title>Sign in</mat-card-title>
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
            @if (form.controls.email.hasError('required')) {
              <mat-error>Email is required</mat-error>
            } @else if (form.controls.email.hasError('email')) {
              <mat-error>Invalid email</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Mật khẩu</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="current-password" />
            @if (form.controls.password.hasError('required')) {
              <mat-error>Password is required</mat-error>
            } @else if (form.controls.password.hasError('minlength')) {
              <mat-error>Minimum 6 characters</mat-error>
            }
          </mat-form-field>
          @if (error()) {
            <p class="error-text" role="alert">{{ error() }}</p>
          }
          <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || loading()">
            @if (loading()) {
              <mat-spinner diameter="18" />
            } @else {
              Sign in
            }
          </button>
        </form>
        <p>
          No account yet?
          @if (inDialog) {
            <button type="button" class="switch-link" (click)="switchAuth('register')">Sign up</button>
          } @else {
            <a routerLink="/auth/register">Sign up</a>
          }
        </p>
      </mat-card-content>
    </mat-card>
  `,
  styles: [
    `
      mat-card-title {
        display: block;
        line-height: 1.3;
        margin-bottom: 20px;
        text-align: center;
        font-weight: 600;
      }
      .switch-link {
        background: none;
        border: none;
        padding: 0;
        font: inherit;
        color: #1565c0;
        text-decoration: underline;
        cursor: pointer;
      }
    `,
  ],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<LoginComponent, AuthDialogResult>, { optional: true });

  readonly inDialog = this.dialogRef !== null;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(email, password).subscribe({
      next: () => {
        this.cart.mergeGuest().subscribe({
          next: () => this.done(),
          error: () => this.done(),
        });
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error?.message ?? 'Sign in failed.');
      },
    });
  }

  switchAuth(target: 'login' | 'register'): void {
    this.dialogRef?.close(target);
  }

  private done(): void {
    this.loading.set(false);
    if (this.dialogRef) {
      this.dialogRef.close(true);
      return;
    }
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
    void this.router.navigateByUrl(returnUrl);
  }
}
