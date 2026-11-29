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
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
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
