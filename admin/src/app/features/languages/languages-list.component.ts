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
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { AdminLanguage, LanguagesApiService, SaveLanguageDto } from './languages.service';

@Component({
  selector: 'app-language-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatSlideToggleModule],
  template: `
    <h2 mat-dialog-title>{{ data.language ? 'Edit language' : 'Add language' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dlg-grid" novalidate>
        <div class="field">
          <label for="dlg-lang-code">Code <span class="required" aria-hidden="true">*</span></label>
          <input id="dlg-lang-code" class="pill-input" formControlName="code" autocomplete="off" placeholder="en" />
          @if (form.controls.code.touched && form.controls.code.invalid) {
            <p class="field-error" role="alert">Code is required (max 10 chars)</p>
          }
        </div>
        <div class="field">
          <label for="dlg-lang-name">Name <span class="required" aria-hidden="true">*</span></label>
          <input id="dlg-lang-name" class="pill-input" formControlName="name" autocomplete="off" />
          @if (form.controls.name.touched && form.controls.name.invalid) {
            <p class="field-error" role="alert">Name is required</p>
          }
        </div>
        <div class="field row">
          <mat-slide-toggle formControlName="isActive">Active</mat-slide-toggle>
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
      .required {
        color: #d92d20;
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
      .pill-input:focus {
        outline: 2px solid var(--admin-accent);
        outline-offset: 2px;
        border-color: var(--admin-accent);
      }
      .field-error {
        margin: 8px 4px 0;
        font-size: 13px;
        color: #b42318;
      }
      .save-btn {
        border-radius: 999px !important;
        padding: 0 32px;
      }
    `,
  ],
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
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Languages</span>
    </nav>
    <div class="page-head products-head">
      <div>
        <h1 class="page-title">All Languages</h1>
        <p class="page-subtitle">At least one language must stay active</p>
      </div>
      <div class="head-actions">
        <button mat-flat-button color="primary" class="add-btn" (click)="openDialog(null)">
          <mat-icon aria-hidden="true">add</mat-icon>
          Add language
        </button>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading languages..." />
    } @else if (items().length === 0) {
      <app-empty-state message="No languages yet." />
    } @else {
      <mat-card class="table-card">
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="code">
              <th mat-header-cell *matHeaderCellDef>Code</th>
              <td mat-cell *matCellDef="let l"><strong>{{ l.code }}</strong></td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let l">{{ l.name }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef class="status-head">Active</th>
              <td mat-cell *matCellDef="let l" class="status-cell">
                <mat-slide-toggle
                  color="primary"
                  [checked]="l.isActive"
                  (change)="toggle(l)"
                  [attr.aria-label]="(l.isActive ? 'Deactivate ' : 'Activate ') + l.code"
                />
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
              <td mat-cell *matCellDef="let l" class="row-actions">
                <button mat-icon-button class="act-edit" (click)="openDialog(l)" [attr.aria-label]="'Edit ' + l.code">
                  <img src="images/edit.svg" alt="" aria-hidden="true" class="act-edit-img" />
                </button>
                <button mat-icon-button class="act-delete" (click)="remove(l)" [attr.aria-label]="'Delete ' + l.code">
                  <img src="images/delete.svg" alt="" aria-hidden="true" class="act-delete-img" />
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
      </mat-card>
    }
  `,
  styles: [
    `
      .products-head {
        align-items: center;
      }
      .status-cell,
      .status-head,
      .row-actions,
      .actions-head {
        text-align: center;
      }
    `,
  ],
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
