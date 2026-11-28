import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { VndPipe } from '../../shared/vnd.pipe';
import { AdminProduct, ProductCategoryOption, ProductsApiService, SaveProductDto } from './products.service';

@Component({
  selector: 'app-product-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>{{ data.product ? 'Edit product' : 'Add product' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dlg-grid" novalidate>
        <div class="field">
          <label for="dlg-sku">Code</label>
          <input id="dlg-sku" class="pill-input" formControlName="sku" autocomplete="off" />
        </div>
        <div class="field">
          <label for="dlg-name">Product name <span class="required" aria-hidden="true">*</span></label>
          <input id="dlg-name" class="pill-input" formControlName="name" required autocomplete="off" />
          @if (form.controls.name.touched && form.controls.name.invalid) {
            <p class="field-error" role="alert">Product name is required</p>
          }
        </div>
        <div class="field">
          <label for="dlg-category">Product group <span class="required" aria-hidden="true">*</span></label>
          <div class="select-wrap">
            <select id="dlg-category" class="pill-input pill-select" formControlName="categoryId" required>
              <option value="" disabled>Select a group...</option>
              @for (c of data.categories; track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
            <mat-icon aria-hidden="true">expand_more</mat-icon>
          </div>
          @if (form.controls.categoryId.touched && form.controls.categoryId.invalid) {
            <p class="field-error" role="alert">Product group is required</p>
          }
        </div>
        <div class="field">
          <label for="dlg-price">Base price</label>
          <input id="dlg-price" class="pill-input" type="number" formControlName="price" min="0" inputmode="decimal" />
          @if (form.controls.price.touched && form.controls.price.invalid) {
            <p class="field-error" role="alert">Price must be 0 or more</p>
          }
        </div>
        <div class="field">
          <label for="dlg-sale">Sale price</label>
          <input
            id="dlg-sale"
            class="pill-input"
            type="number"
            formControlName="salePrice"
            min="0"
            inputmode="decimal"
            placeholder="Empty for no discount"
          />
        </div>
        <div class="field">
          <label id="stock-label">Stock</label>
          <div class="stepper" role="group" aria-labelledby="stock-label">
            <button type="button" class="step-btn" (click)="adjustStock(-1)" aria-label="Decrease stock">
              <mat-icon aria-hidden="true">remove</mat-icon>
            </button>
            <output class="step-value" aria-live="polite">{{ form.controls.stock.value }}</output>
            <button type="button" class="step-btn step-plus" (click)="adjustStock(1)" aria-label="Increase stock">
              <mat-icon aria-hidden="true">add</mat-icon>
            </button>
          </div>
          @if (form.controls.stock.touched && form.controls.stock.invalid) {
            <p class="field-error" role="alert">Stock must be 0 or more</p>
          }
        </div>
        <div class="field span-2">
          <label for="dlg-image">Image URL</label>
          <input
            id="dlg-image"
            class="pill-input"
            formControlName="image"
            inputmode="url"
            placeholder="https://..."
            autocomplete="off"
          />
        </div>
        <div class="field span-2">
          <label for="dlg-desc">Description</label>
          <textarea id="dlg-desc" class="pill-area" formControlName="description" rows="3"></textarea>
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
        grid-template-columns: 1fr 1fr;
        gap: 16px 20px;
        padding-top: 4px;
      }
      .span-2 {
        grid-column: span 2;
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
      .select-wrap {
        position: relative;
      }
      .pill-select {
        appearance: none;
        padding-right: 48px;
        cursor: pointer;
      }
      .select-wrap mat-icon {
        position: absolute;
        right: 16px;
        top: 50%;
        transform: translateY(-50%);
        pointer-events: none;
        color: var(--admin-muted);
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
      .pill-area:focus {
        outline: 2px solid var(--admin-accent);
        outline-offset: 2px;
        border-color: var(--admin-accent);
      }
      .field-error {
        margin: 8px 4px 0;
        font-size: 13px;
        color: #b42318;
      }
      .stepper {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 52px;
        border: 1px solid var(--admin-border);
        border-radius: 999px;
        background: var(--admin-surface);
        padding: 0 8px;
      }
      .step-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: var(--admin-faint);
        cursor: pointer;
      }
      .step-btn:hover {
        background: var(--admin-surface-2);
      }
      .step-plus {
        color: #1d4ed8;
      }
      .step-value {
        font-size: 15px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .save-btn {
        border-radius: 999px !important;
        padding: 0 32px;
      }
      @media (max-width: 560px) {
        .dlg-grid {
          grid-template-columns: 1fr;
        }
        .span-2 {
          grid-column: span 1;
        }
      }
    `,
  ],
})
export class ProductDialogComponent {
  readonly ref = inject<MatDialogRef<ProductDialogComponent, SaveProductDto & { id?: string }>>(MatDialogRef);
  readonly data = inject<{ product: AdminProduct | null; categories: ProductCategoryOption[] }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.group({
    name: [this.data.product?.name ?? '', Validators.required],
    categoryId: [this.data.product?.categoryId ?? '', Validators.required],
    description: [this.data.product?.description ?? ''],
    price: [this.data.product?.compareAtPrice ?? this.data.product?.price ?? 0, [Validators.required, Validators.min(0)]],
    salePrice: [this.data.product?.compareAtPrice != null ? this.data.product?.price ?? null : null],
    sku: [this.data.product?.sku ?? ''],
    image: [this.data.product?.image ?? ''],
    stock: [this.data.product?.stock ?? 0, [Validators.required, Validators.min(0)]],
  });

  adjustStock(delta: number): void {
    const current = this.form.controls.stock.value ?? 0;
    this.form.controls.stock.setValue(Math.max(0, current + delta));
    this.form.controls.stock.markAsTouched();
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const price = v.price ?? 0;
    const rawSale = v.salePrice ?? undefined;
    const salePrice = rawSale && rawSale > 0 && rawSale < price ? rawSale : undefined;
    this.ref.close({
      id: this.data.product?.id,
      name: v.name ?? '',
      categoryId: v.categoryId ?? '',
      description: v.description || undefined,
      price,
      salePrice,
      sku: v.sku || undefined,
      image: v.image || undefined,
      stock: v.stock ?? 0,
    });
  }
}

@Component({
  selector: 'app-products-list',
  standalone: true,
  providers: [ProductsApiService],
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSlideToggleModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Products</span>
    </nav>
    <div class="page-head products-head">
      <h1 class="page-title">All Products</h1>
      <span class="spacer"></span>
      <button mat-flat-button color="primary" class="add-btn" (click)="openDialog(null)">
        <mat-icon aria-hidden="true">add</mat-icon>
        Add product
      </button>
    </div>
    @if (loading()) {
      <app-loading message="Loading products..." />
    } @else if (items().length === 0) {
      <app-empty-state [message]="hasFilter() ? 'No products match the current filters.' : 'No products yet.'" />
    } @else {
      <mat-card class="table-card">
        <div class="filter-bar">
          <div class="fselect-wrap">
            <select
              class="fselect"
              aria-label="Filter by category"
              [value]="categoryId()"
              (change)="onCategory($any($event.target).value)"
            >
              <option value="">All categories</option>
              @for (c of categories(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
            <mat-icon aria-hidden="true">expand_more</mat-icon>
          </div>
          <div class="search-pill">
            <mat-icon aria-hidden="true">search</mat-icon>
            <input
              type="search"
              placeholder="Search for a product..."
              aria-label="Search products"
              [value]="search()"
              (input)="onSearch($any($event.target).value)"
              (keyup.enter)="load()"
            />
          </div>
          <span class="muted result-count">{{ total() }} items</span>
          <span class="spacer"></span>
          @if (hasFilter()) {
            <button mat-button class="clear-btn" (click)="clearFilters()">
              Clear
              <mat-icon aria-hidden="true">cancel</mat-icon>
            </button>
          }
        </div>
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="code">
              <th mat-header-cell *matHeaderCellDef>Code</th>
              <td mat-cell *matCellDef="let p">{{ p.sku || '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="group">
              <th mat-header-cell *matHeaderCellDef>Product group</th>
              <td mat-cell *matCellDef="let p">{{ p.category?.name || '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Product name</th>
              <td mat-cell *matCellDef="let p">
                <span class="product-cell">
                  <img
                    class="thumb"
                    [src]="p.image || fallbackImg"
                    (error)="onImgError($event)"
                    [alt]="p.name"
                    loading="lazy"
                  />
                  <strong class="row-title">{{ p.name }}</strong>
                </span>
              </td>
            </ng-container>
            <ng-container matColumnDef="price">
              <th mat-header-cell *matHeaderCellDef>Price</th>
              <td mat-cell *matCellDef="let p" class="price">{{ p.price | vnd }}</td>
            </ng-container>
            <ng-container matColumnDef="stock">
              <th mat-header-cell *matHeaderCellDef>Stock</th>
              <td mat-cell *matCellDef="let p">{{ p.stock }}</td>
            </ng-container>
            <ng-container matColumnDef="updated">
              <th mat-header-cell *matHeaderCellDef>Last update</th>
              <td mat-cell *matCellDef="let p">{{ p.updatedAt | date: 'dd/MM/yyyy' }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let p">
                <mat-slide-toggle
                  color="primary"
                  [checked]="p.isActive"
                  (change)="toggle(p)"
                  [attr.aria-label]="(p.isActive ? 'Hide ' : 'Show ') + p.name"
                />
              </td>
            </ng-container>
            <ng-container matColumnDef="sale">
              <th mat-header-cell *matHeaderCellDef>Sale day</th>
              <td mat-cell *matCellDef="let p">
                <mat-slide-toggle
                  color="primary"
                  [checked]="p.isSaleDay"
                  (change)="toggleSale(p)"
                  [attr.aria-label]="(p.isSaleDay ? 'Remove sale day for ' : 'Mark sale day for ') + p.name"
                />
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
              <td mat-cell *matCellDef="let p" class="row-actions">
                <button mat-icon-button class="act-edit" (click)="openDialog(p)" [attr.aria-label]="'Edit ' + p.name">
                  <img src="images/edit.svg" alt="" aria-hidden="true" class="act-edit-img" />
                </button>
                <button mat-icon-button class="act-delete" (click)="remove(p)" [attr.aria-label]="'Delete ' + p.name">
                  <img src="images/delete.svg" alt="" aria-hidden="true" class="act-delete-img" />
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageSize]="10" (page)="onPage($event)" />
      </mat-card>
    }
  `,
  styles: [
    `
      .products-head {
        align-items: center;
      }
      .row-title {
        font-weight: 600;
      }
      @media (max-width: 600px) {
        .search-pill {
          width: 100%;
        }
      }
    `,
  ],
})
export class ProductsListComponent {
  private readonly products = inject(ProductsApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminProduct[]>([]);
  readonly total = signal(0);
  readonly columns = ['code', 'group', 'name', 'price', 'stock', 'updated', 'status', 'sale', 'actions'];
  readonly fallbackImg = 'images/no-image.svg';
  readonly categories = signal<ProductCategoryOption[]>([]);
  readonly search = signal('');
  readonly categoryId = signal('');
  readonly hasFilter = computed(() => this.search().trim() !== '' || this.categoryId() !== '');
  page = 1;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
    this.products.listCategories().subscribe({
      next: (cats) => this.categories.set(cats),
      error: () => this.categories.set([]),
    });
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page = 1;
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(), 350);
  }

  onCategory(value: string): void {
    this.categoryId.set(value ?? '');
    this.page = 1;
    this.load();
  }

  clearFilters(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.search.set('');
    this.categoryId.set('');
    this.page = 1;
    this.load();
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img && !img.src.endsWith(this.fallbackImg)) img.src = this.fallbackImg;
  }

  openDialog(p: AdminProduct | null): void {
    this.dialog
      .open(ProductDialogComponent, { data: { product: p, categories: this.categories() }, width: '680px' })
      .afterClosed()
      .subscribe((dto: (SaveProductDto & { id?: string }) | undefined) => {
        if (!dto) return;
        const { id, ...body } = dto;
        const req = id ? this.products.update(id, body) : this.products.create(body);
        req.subscribe({
          next: () => {
            this.snack.open('Product saved.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Save failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  toggle(p: AdminProduct): void {
    this.products.update(p.id, { isActive: !p.isActive }).subscribe({
      next: () => this.load(),
      error: (err) => this.snack.open(err?.error?.error?.message ?? 'Update failed.', 'Close', { duration: 3000 }),
    });
  }

  toggleSale(p: AdminProduct): void {
    this.products.update(p.id, { isSaleDay: !p.isSaleDay }).subscribe({
      next: () => this.load(),
      error: (err) => this.snack.open(err?.error?.error?.message ?? 'Update failed.', 'Close', { duration: 3000 }),
    });
  }

  remove(p: AdminProduct): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete product', message: `Delete ${p.name}? This cannot be undone.`, confirmText: 'Delete' },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.products.remove(p.id).subscribe({
          next: () => {
            this.snack.open('Product deleted.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Delete failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  load(): void {
    this.loading.set(true);
    this.products
      .list({
        page: this.page,
        limit: 10,
        search: this.search().trim() || undefined,
        categoryId: this.categoryId() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.data);
          this.total.set(res.meta.total);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
