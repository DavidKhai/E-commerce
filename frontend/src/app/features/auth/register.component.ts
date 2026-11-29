import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';
import { I18nService } from '../../core/services/i18n.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { AuthDialogResult } from './login.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    TranslatePipe,
    LangLinkPipe,
  ],
  template: `
    <mat-card class="card-narrow">
      <mat-card-title>{{ 'Sign up' | t }}</mat-card-title>
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
          <mat-form-field appearance="outline">
            <mat-label>{{ 'Full name' | t }}</mat-label>
            <input matInput formControlName="name" autocomplete="name" />
            @if (form.controls.name.hasError('required')) {
              <mat-error>{{ 'Full name is required' | t }}</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'Email' | t }}</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
            @if (form.controls.email.hasError('required')) {
              <mat-error>{{ 'Email is required' | t }}</mat-error>
            } @else if (form.controls.email.hasError('email')) {
              <mat-error>{{ 'Invalid email' | t }}</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'Password' | t }}</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="new-password" />
            @if (form.controls.password.hasError('required')) {
              <mat-error>{{ 'Password is required' | t }}</mat-error>
            } @else if (form.controls.password.hasError('minlength')) {
              <mat-error>{{ 'Minimum 6 characters' | t }}</mat-error>
            }
          </mat-form-field>
          @if (error()) {
            <p class="error-text">{{ (error() ?? '') | t }}</p>
          }
          <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || loading()">
            @if (loading()) {
              <mat-spinner diameter="18" />
            } @else {
              {{ 'Sign up' | t }}
            }
          </button>
        </form>
        <p>
          {{ 'Already have an account?' | t }}
          @if (inDialog) {
            <button type="button" class="switch-link" (click)="switchAuth('login')">{{ 'Sign in' | t }}</button>
          } @else {
            <a [routerLink]="'/auth/login' | lang">{{ 'Sign in' | t }}</a>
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
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<RegisterComponent, AuthDialogResult>, { optional: true });

  readonly inDialog = this.dialogRef !== null;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private readonly i18n = inject(I18nService);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    const { name, email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.auth.register(name, email, password).subscribe({
      next: () => {
        this.cart.mergeGuest().subscribe({
          next: () => this.done(),
          error: () => this.done(),
        });
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error?.message ?? 'Sign up failed.');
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
    void this.router.navigate(this.i18n.route(['home']));
  }
}
