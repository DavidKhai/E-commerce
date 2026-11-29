import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AdminLanguage, LanguagesApiService, SaveLanguageDto } from '../languages.service';

@Component({
  selector: 'app-language-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatSlideToggleModule],
  templateUrl: './language-dialog.component.html',
  styleUrl: './language-dialog.component.scss',
})
export class LanguageDialogComponent {
  readonly ref = inject<MatDialogRef<LanguageDialogComponent, SaveLanguageDto & { id?: string }>>(MatDialogRef);
  readonly data = inject<{ language: AdminLanguage | null }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    code: [this.data.language?.code ?? '', [Validators.required, Validators.maxLength(10)]],
    name: [this.data.language?.name ?? '', Validators.required],
    isActive: [this.data.language?.isActive ?? true],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({ id: this.data.language?.id, code: v.code.trim().toLowerCase(), name: v.name, isActive: v.isActive });
  }
}

@Component({
  selector: 'app-languages-list',
  standalone: true,
  providers: [LanguagesApiService],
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
  templateUrl: './languages-list.component.html',
  styleUrl: './languages-list.component.scss',
})
export class LanguagesListComponent {
  private readonly langs = inject(LanguagesApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminLanguage[]>([]);
  readonly columns = ['code', 'name', 'status', 'actions'];

  constructor() {
    this.load();
  }

  openDialog(l: AdminLanguage | null): void {
    this.dialog
      .open(LanguageDialogComponent, { data: { language: l }, width: '480px' })
      .afterClosed()
      .subscribe((dto: (SaveLanguageDto & { id?: string }) | undefined) => {
        if (!dto) return;
        const { id, ...body } = dto;
        const req = id ? this.langs.update(id, body) : this.langs.create(body);
        req.subscribe({
          next: () => {
            this.snack.open('Language saved.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.message ?? err?.error?.error?.message ?? 'Save failed.', 'Close', { duration: 5000 }),
        });
      });
  }

  toggle(l: AdminLanguage): void {
    this.langs.update(l.id, { isActive: !l.isActive }).subscribe({
      next: () => this.load(),
      error: (err) => {
        this.snack.open(err?.error?.message ?? err?.error?.error?.message ?? 'Update failed.', 'Close', { duration: 5000 });
        this.load();
      },
    });
  }

  remove(l: AdminLanguage): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete language', message: `Delete "${l.code}" and all its translations?`, confirmText: 'Delete' },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.langs.remove(l.id).subscribe({
          next: () => this.load(),
          error: (err) => this.snack.open(err?.error?.message ?? err?.error?.error?.message ?? 'Delete failed.', 'Close', { duration: 5000 }),
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    this.langs
      .list()
      .then((items) => {
        this.items.set(items);
        this.loading.set(false);
      })
      .catch(() => this.loading.set(false));
  }
}
