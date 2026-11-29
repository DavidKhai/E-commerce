import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/loading/loading.component';
import { AdminLanguage, LanguagesApiService, TranslationRow } from '../languages/languages.service';

@Component({
  selector: 'app-translation-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule],
  templateUrl: './translation-dialog.component.html',
  styleUrl: './translation-dialog.component.scss',
})
export class TranslationDialogComponent {
  readonly ref = inject<MatDialogRef<TranslationDialogComponent, { key: string; value: string } | undefined>>(
    MatDialogRef,
  );
  readonly data = inject<{ key: string; value: string; languageCode: string; isNew: boolean }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    key: [{ value: this.data.key, disabled: !this.data.isNew }, [Validators.required]],
    value: [this.data.value, Validators.required],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({ key: v.key.trim(), value: v.value });
  }
}

@Component({
  selector: 'app-translations',
  standalone: true,
  providers: [LanguagesApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDialogModule,
    MatIconModule,
    MatTableModule,
    LoadingComponent,
    EmptyStateComponent,
  ],
  templateUrl: './translations.component.html',
  styleUrl: './translations.component.scss',
})
export class TranslationsComponent {
  private readonly langs = inject(LanguagesApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly languages = signal<AdminLanguage[]>([]);
  readonly languageCode = signal('');
  readonly rows = signal<TranslationRow[]>([]);
  readonly keys = computed(() => this.rows().map((r) => r.key));
  readonly columns = ['key', 'value', 'actions'];

  constructor() {
    this.langs
      .list()
      .then((langs) => {
        const active = langs.filter((l) => l.isActive);
        this.languages.set(active);
        const first = active[0];
        if (first) {
          this.languageCode.set(first.code);
          void this.load();
        } else {
          this.loading.set(false);
        }
      })
      .catch(() => this.loading.set(false));
  }

  onLanguage(code: string): void {
    this.languageCode.set(code);
    void this.load();
  }

  openDialog(r: TranslationRow | null): void {
    this.dialog
      .open(TranslationDialogComponent, {
        data: { key: r?.key ?? '', value: r?.value ?? '', languageCode: this.languageCode(), isNew: !r },
        width: '520px',
      })
      .afterClosed()
      .subscribe((dto: { key: string; value: string } | undefined) => {
        if (!dto) return;
        this.langs.setValue(dto.key, this.languageCode(), dto.value).subscribe({
          next: () => {
            this.snack.open('Translation saved.', 'Close', { duration: 3000 });
            void this.load();
          },
          error: (err) => this.snack.open(err?.error?.message ?? 'Save failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  remove(r: TranslationRow): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: 'Delete translation key',
          message: `Delete key "${r.key}" in ALL languages?`,
          confirmText: 'Delete',
        },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.langs.removeKey(r.key).subscribe({
          next: () => void this.load(),
          error: (err) => this.snack.open(err?.error?.message ?? 'Delete failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  private seq = 0;

  private async load(): Promise<void> {
    const id = ++this.seq;
    const code = this.languageCode();
    this.loading.set(true);
    try {
      const rows = await this.langs.values(code);
      if (id !== this.seq) return; // da co request moi hon, bo ket qua cu
      this.rows.set(rows);
    } catch {
      if (id !== this.seq) return;
      this.rows.set([]);
    } finally {
      if (id === this.seq) this.loading.set(false);
    }
  }
}
