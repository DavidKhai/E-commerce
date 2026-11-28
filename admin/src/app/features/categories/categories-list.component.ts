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
import { AdminCategory, CategoriesApiService } from './categories.service';

@Component({
  selector: 'app-category-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.category ? 'Edit category' : 'Add category' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dlg-grid" novalidate>
        <div class="field">
          <label for="dlg-cat-name">Category name <span class="required" aria-hidden="true">*</span></label>
          <input id="dlg-cat-name" class="pill-input" formControlName="name" autocomplete="off" />
          @if (form.controls.name.touched && form.controls.name.invalid) {
            <p class="field-error" role="alert">Category name is required</p>
          }
        </div>
        <div class="field">
          <label for="dlg-cat-desc">Description</label>
          <input id="dlg-cat-desc" class="pill-input" formControlName="description" autocomplete="off" />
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
export class CategoryDialogComponent {
  readonly ref = inject<MatDialogRef<CategoryDialogComponent, { id?: string; name: string; description?: string }>>(
    MatDialogRef,
  );
  readonly data = inject<{ category: AdminCategory | null }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    name: [this.data.category?.name ?? '', Validators.required],
    description: [this.data.category?.description ?? ''],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({
      id: this.data.category?.id,
      name: v.name,
      description: v.description || undefined,
    });
  }
}

@Component({
  selector: 'app-categories-list',
  standalone: true,
  providers: [CategoriesApiService],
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
      <span aria-current="page">Categories</span>
    </nav>
    <div class="page-head products-head">
      <div>
        <h1 class="page-title">All Categories</h1>
        <p class="page-subtitle">{{ items().length }} categories</p>
      </div>
      <div class="head-actions">
        <button mat-flat-button color="primary" class="add-btn" (click)="openDialog(null)">
          <mat-icon aria-hidden="true">add</mat-icon>
          Add category
        </button>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading categories..." />
    } @else if (items().length === 0) {
      <app-empty-state message="No categories yet." />
    } @else {
      <mat-card class="table-card">
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let c">{{ c.name }}</td>
            </ng-container>
            <ng-container matColumnDef="slug">
              <th mat-header-cell *matHeaderCellDef>Slug</th>
              <td mat-cell *matCellDef="let c">{{ c.slug }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef class="status-head">Status</th>
              <td mat-cell *matCellDef="let c" class="status-cell">
                <mat-slide-toggle
                  color="primary"
                  [checked]="!!c.status"
                  (change)="toggle(c)"
                  [attr.aria-label]="(c.status ? 'Hide category ' : 'Show category ') + c.name"
                />
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
              <td mat-cell *matCellDef="let c" class="row-actions">
                <button mat-icon-button class="act-edit" (click)="openDialog(c)" [attr.aria-label]="'Edit ' + c.name">
                  <img src="images/edit.svg" alt="" aria-hidden="true" class="act-edit-img" />
                </button>
                <button mat-icon-button class="act-delete" (click)="remove(c)" [attr.aria-label]="'Delete ' + c.name">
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
      .row-actions,
      .actions-head {
        text-align: center;
      }
    `,
  ],
})
export class CategoriesListComponent {
  private readonly categories = inject(CategoriesApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminCategory[]>([]);
  readonly columns = ['name', 'slug', 'status', 'actions'];

  constructor() {
    this.load();
  }

  openDialog(c: AdminCategory | null): void {
    this.dialog
      .open(CategoryDialogComponent, { data: { category: c }, width: '480px' })
      .afterClosed()
      .subscribe((dto: { id?: string; name: string; description?: string } | undefined) => {
        if (!dto) return;
        const { id, ...body } = dto;
        const req = id ? this.categories.update(id, body) : this.categories.create(body);
        req.subscribe({
          next: () => {
            this.snack.open('Category saved.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Save failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  toggle(c: AdminCategory): void {
    this.categories.update(c.id, { status: !c.status }).subscribe({ next: () => this.load(), error: () => this.load() });
  }

  remove(c: AdminCategory): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete category', message: `Delete "${c.name}"? Only empty categories can be deleted.` },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.categories.remove(c.id).subscribe({
          next: () => this.load(),
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Delete failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    this.categories.list().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
