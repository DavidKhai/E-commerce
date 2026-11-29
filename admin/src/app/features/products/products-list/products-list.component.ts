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
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { VndPipe } from '../../../shared/vnd.pipe';
import { AdminProduct, ProductCategoryOption, ProductsApiService, SaveProductDto } from '../products.service';

@Component({
  selector: 'app-product-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './product-dialog.component.html',
  styleUrl: './product-dialog.component.scss',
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
  templateUrl: './products-list.component.html',
  styleUrl: './products-list.component.scss',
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
