import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AdminSetting, SaveSettingDto, SettingsApiService } from '../settings.service';

@Component({
  selector: 'app-setting-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatSlideToggleModule],
  templateUrl: './setting-dialog.component.html',
  styleUrl: './setting-dialog.component.scss',
})
export class SettingDialogComponent {
  readonly ref = inject<MatDialogRef<SettingDialogComponent, SaveSettingDto | undefined>>(MatDialogRef);
  readonly data = inject<{ setting: AdminSetting }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  /** Setting timelogin khong duoc tat: khoa toggle active. */
  readonly isLoginTime = this.data.setting.key === 'timelogin';

  readonly form = this.fb.nonNullable.group({
    key: [{ value: this.data.setting.key, disabled: true }],
    name: [this.data.setting.name, Validators.required],
    value: [this.data.setting.value, Validators.required],
    active: [{ value: this.data.setting.active, disabled: this.isLoginTime }],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({
      name: v.name.trim(),
      value: String(v.value).trim(),
      active: v.active,
    });
  }
}

@Component({
  selector: 'app-settings-list',
  standalone: true,
  providers: [SettingsApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDialogModule,
    MatIconModule,
    MatTableModule,
    MatSlideToggleModule,
    LoadingComponent,
    EmptyStateComponent,
  ],
  templateUrl: './settings-list.component.html',
  styleUrl: './settings-list.component.scss',
})
export class SettingsListComponent {
  private readonly settings = inject(SettingsApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminSetting[]>([]);
  readonly columns = ['key', 'name', 'value', 'status', 'actions'];

  /** Setting timelogin khong duoc tat, khong duoc xoa (cung khong co nut xoa). */
  isLoginTime(s: AdminSetting): boolean {
    return s.key === 'timelogin';
  }

  constructor() {
    this.load();
  }

  openDialog(s: AdminSetting): void {
    this.dialog
      .open(SettingDialogComponent, { data: { setting: s }, width: '480px' })
      .afterClosed()
      .subscribe((dto: SaveSettingDto | undefined) => {
        if (!dto) return;
        this.settings.update(s.id, dto).subscribe({
          next: () => {
            this.snack.open('Setting saved.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) =>
            this.snack.open(err?.error?.message ?? err?.error?.error?.message ?? 'Save failed.', 'Close', {
              duration: 5000,
            }),
        });
      });
  }

  toggle(s: AdminSetting): void {
    if (this.isLoginTime(s)) return;
    this.settings.update(s.id, { active: !s.active }).subscribe({
      next: () => this.load(),
      error: (err) => {
        this.snack.open(err?.error?.message ?? err?.error?.error?.message ?? 'Update failed.', 'Close', {
          duration: 5000,
        });
        this.load();
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.settings
      .list()
      .then((items) => {
        this.items.set(items);
        this.loading.set(false);
      })
      .catch(() => this.loading.set(false));
  }
}
