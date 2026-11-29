import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { I18nService } from '../../core/services/i18n.service';
import { Address } from '../../core/models/order.model';
import { AddressService } from '../../core/services/address.service';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    TranslatePipe,
  ],
  template: `
    <h1 class="page-title">{{ 'Account' | t }}</h1>
    <div class="checkout-grid">
      <div>
        <mat-card>
          <mat-card-title>{{ 'Personal info' | t }}</mat-card-title>
          <mat-card-content>
            <form [formGroup]="infoForm" (ngSubmit)="saveInfo()" class="form-stack">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Full name' | t }}</mat-label>
                <input matInput formControlName="name" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Email' | t }}</mat-label>
                <input matInput formControlName="email" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Phone' | t }}</mat-label>
                <input matInput formControlName="phone" />
              </mat-form-field>
              <div>
                <button mat-raised-button color="primary" type="submit" [disabled]="infoForm.invalid || savingInfo()">
                  {{ 'Update' | t }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-title>{{ 'Change password' | t }}</mat-card-title>
          <mat-card-content>
            <form [formGroup]="passForm" (ngSubmit)="changePass()" class="form-stack">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Old password' | t }}</mat-label>
                <input matInput type="password" formControlName="oldPassword" autocomplete="current-password" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'New password' | t }}</mat-label>
                <input matInput type="password" formControlName="newPassword" autocomplete="new-password" />
                @if (passForm.controls.newPassword.hasError('minlength')) {
                  <mat-error>{{ 'Minimum 6 characters' | t }}</mat-error>
                }
              </mat-form-field>
              <div>
                <button mat-raised-button color="warn" type="submit" [disabled]="passForm.invalid || savingPass()">
                  {{ 'Change password' | t }}
                </button>
              </div>
            </form>
            <p class="muted">{{ 'Changing your password will sign you out on all devices.' | t }}</p>
          </mat-card-content>
        </mat-card>
      </div>

      <mat-card>
        <mat-card-title>{{ 'Address book' | t }}</mat-card-title>
        <mat-card-content>
          @for (a of addresses(); track a.id) {
            <div class="toolbar-row">
              <div>
                <strong>{{ a.receiverName }}</strong> — {{ a.phone }}
                <br />
                <span class="muted">{{ a.address }}</span>
                @if (a.isDefault) {
                  <span class="badge-sale">{{ 'Default' | t }}</span>
                }
              </div>
              <span class="spacer"></span>
              <button mat-button color="warn" (click)="removeAddress(a.id)">{{ 'Delete' | t }}</button>
            </div>
          } @empty {
            <p class="muted">{{ 'No addresses yet.' | t }}</p>
          }
          <form [formGroup]="addrForm" (ngSubmit)="addAddress()" class="form-stack">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'Recipient' | t }}</mat-label>
              <input matInput formControlName="receiverName" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'Phone' | t }}</mat-label>
              <input matInput formControlName="phone" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'Address' | t }}</mat-label>
              <input matInput formControlName="address" />
            </mat-form-field>
            <div>
              <button mat-raised-button color="primary" type="submit" [disabled]="addrForm.invalid">
                {{ 'Add address' | t }}
              </button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .checkout-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--gap-lg);
      }
      mat-card {
        margin-bottom: 16px;
        padding: 24px;
      }
      mat-card-title {
        display: block;
        line-height: 1.35;
        margin-bottom: 20px;
      }
      @media (max-width: 900px) {
        .checkout-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ProfileComponent {
  private readonly users = inject(UserService);
  private readonly addressesApi = inject(AddressService);
  private readonly snack = inject(MatSnackBar);
  private readonly i18n = inject(I18nService);
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);

  readonly savingInfo = signal(false);
  readonly savingPass = signal(false);
  readonly addresses = signal<Address[]>([]);

  readonly infoForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: [{ value: '', disabled: true }],
    phone: [''],
  });

  readonly passForm = this.fb.nonNullable.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
  });

  readonly addrForm = this.fb.nonNullable.group({
    receiverName: ['', Validators.required],
    phone: ['', Validators.required],
    address: ['', Validators.required],
  });

  constructor() {
    const u = this.auth.currentUser();
    if (u) this.infoForm.patchValue({ name: u.name, email: u.email, phone: u.phone ?? '' });
    else this.auth.me().subscribe((user) => user && this.infoForm.patchValue({ name: user.name, email: user.email, phone: user.phone ?? '' }));
    this.reloadAddresses();
  }

  saveInfo(): void {
    if (this.infoForm.invalid) return;
    this.savingInfo.set(true);
    const { name, phone } = this.infoForm.getRawValue();
    this.users.updateMe({ name, phone }).subscribe({
      next: () => {
        this.savingInfo.set(false);
        this.snack.open(this.i18n.t('Profile updated.'), this.i18n.t('Close'), { duration: 3000 });
        this.auth.me().subscribe();
      },
      error: (err) => {
        this.savingInfo.set(false);
        this.snack.open(this.i18n.t(err?.error?.error?.message ?? 'Update failed.'), this.i18n.t('Close'), { duration: 3000 });
      },
    });
  }

  changePass(): void {
    if (this.passForm.invalid) return;
    this.savingPass.set(true);
    const { oldPassword, newPassword } = this.passForm.getRawValue();
    this.auth.changePassword(oldPassword, newPassword).subscribe({
      next: () => {
        this.savingPass.set(false);
        this.passForm.reset();
        this.snack.open(this.i18n.t('Password changed. Please sign in again.'), this.i18n.t('Close'), { duration: 4000 });
      },
      error: (err) => {
        this.savingPass.set(false);
        this.snack.open(this.i18n.t(err?.error?.error?.message ?? 'Failed to change password.'), this.i18n.t('Close'), {
          duration: 3000,
        });
      },
    });
  }

  addAddress(): void {
    if (this.addrForm.invalid) return;
    this.addressesApi.create(this.addrForm.getRawValue()).subscribe({
      next: () => {
        this.addrForm.reset();
        this.reloadAddresses();
      },
      error: (err) =>
        this.snack.open(this.i18n.t(err?.error?.error?.message ?? 'Failed to add address.'), this.i18n.t('Close'), { duration: 3000 }),
    });
  }

  removeAddress(id: string): void {
    this.addressesApi.remove(id).subscribe({
      next: () => this.reloadAddresses(),
      error: (err) =>
        this.snack.open(this.i18n.t(err?.error?.error?.message ?? 'Failed to delete address.'), this.i18n.t('Close'), { duration: 3000 }),
    });
  }

  private reloadAddresses(): void {
    this.addressesApi.list().subscribe({ next: (a) => this.addresses.set(a), error: () => undefined });
  }
}
