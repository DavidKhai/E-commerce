import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { AdminLanguage, LanguagesApiService, TranslationRow } from '../languages/languages.service';

@Component({
  selector: 'app-translation-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.isNew ? 'Add translation key' : 'Edit translation' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dlg-grid" novalidate>
        <div class="field">
          <label for="dlg-t-key">Key (English text)</label>
          <input
            id="dlg-t-key"
            class="pill-input"
            formControlName="key"
            [readonly]="!data.isNew"
            autocomplete="off"
            placeholder="Add to cart"
          />
          <p class="field-hint">Key chính là text tiếng Anh gốc trong frontend, vd: Add to cart.</p>
        </div>
        <div class="field">
          <label for="dlg-t-value">Value ({{ data.languageCode }})</label>
          <textarea id="dlg-t-value" class="pill-area" formControlName="value" rows="3"></textarea>
          @if (form.controls.value.touched && form.controls.value.invalid) {
            <p class="field-error" role="alert">Value is required</p>
          }
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Cancel</button>
      <button mat-flat-button color="primary" class="save-btn" [disabled]="form.invalid" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dlg-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 16px;
        padding-top: 4px;
      }
      .field label {
        display: block;
        font-size: 14px;
        font-weight: 600;
        color: var(--admin-text);
        margin-bottom: 8px;
      }
      .pill-input {
        width: 100%;
        box-sizing: border-box;
        height: 52px;
        border: 1px solid var(--admin-border);
        border-radius: 999px;
        background: var(--admin-surface);
        padding: 0 20px;
        font: inherit;
        font-size: 14px;
        color: var(--admin-text);
      }
      .pill-input:read-only {
        background: var(--admin-surface-2);
        color: var(--admin-muted);
      }
      .pill-input:focus,
      .pill-area:focus {
        outline: 2px solid var(--admin-accent);
        outline-offset: 2px;
        border-color: var(--admin-accent);
      }
      .pill-area {
        width: 100%;
        box-sizing: border-box;
        border: 1px solid var(--admin-border);
        border-radius: 16px;
        background: var(--admin-surface);
        padding: 14px 20px;
        font: inherit;
        font-size: 14px;
        color: var(--admin-text);
        resize: vertical;
        min-height: 88px;
      }
      .field-error {
        margin: 8px 4px 0;
        font-size: 13px;
        color: #b42318;
      }
      .field-hint {
        margin: 8px 4px 0;
        font-size: 13px;
        color: var(--admin-muted);
      }
      .save-btn {
        border-radius: 999px !important;
        padding: 0 32px;
      }
    `,
  ],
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
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Translations</span>
    </nav>
    <div class="page-head products-head">
      <div>
        <h1 class="page-title">Translations</h1>
        <p class="page-subtitle">{{ keys().length }} keys · {{ languageCode() }}</p>
      </div>
      <div class="head-actions">
        <button mat-flat-button color="primary" class="add-btn" (click)="openDialog(null)">
          <mat-icon aria-hidden="true">add</mat-icon>
          Add key
        </button>
      </div>
    </div>
    <mat-card class="table-card">
      <div class="filter-bar">
        <span class="fselect-wrap">
          <select
            class="fselect"
            aria-label="Choose language"
            [value]="languageCode()"
            (change)="onLanguage($any($event.target).value)"
          >
            @for (l of languages(); track l.id) {
              <option [value]="l.code" [selected]="l.code === languageCode()">
                {{ l.name }} ({{ l.code }})
              </option>
            }
          </select>
          <mat-icon aria-hidden="true">expand_more</mat-icon>
        </span>
        @if (!loading() && languages().length === 0) {
          <span class="muted">Create a language first.</span>
        }
      </div>
      @if (loading()) {
        <app-loading message="Loading translations..." />
      } @else if (rows().length === 0) {
        <app-empty-state message="No translation keys yet." />
      } @else {
          <div class="table-scroll">
            <table mat-table [dataSource]="rows()">
              <ng-container matColumnDef="key">
                <th mat-header-cell *matHeaderCellDef>Key</th>
                <td mat-cell *matCellDef="let r" class="mono">{{ r.key }}</td>
              </ng-container>
              <ng-container matColumnDef="value">
                <th mat-header-cell *matHeaderCellDef>Value</th>
                <td mat-cell *matCellDef="let r">{{ r.value }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
                <td mat-cell *matCellDef="let r" class="row-actions">
                  <button mat-icon-button class="act-edit" (click)="openDialog(r)" [attr.aria-label]="'Edit ' + r.key">
                    <img src="images/edit.svg" alt="" aria-hidden="true" class="act-edit-img" />
                  </button>
                  <button mat-icon-button class="act-delete" (click)="remove(r)" [attr.aria-label]="'Delete ' + r.key">
                    <img src="images/delete.svg" alt="" aria-hidden="true" class="act-delete-img" />
                  </button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
          </div>
      }
    </mat-card>
  `,
  styles: [
    `
      .products-head {
        align-items: center;
      }
      .mono {
        font-family: ui-monospace, monospace;
        font-size: 13px;
      }
      .row-actions,
      .actions-head {
        text-align: center;
      }
    `,
  ],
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
        this.languages.set(langs);
        const first = langs.find((l) => l.isActive) ?? langs[0];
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
