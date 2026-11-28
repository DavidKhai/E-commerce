import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { Category } from '../../core/models/category.model';
import { Product, ProductQuery } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { ProductCardComponent } from '../../shared/components/product-card.component';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
    ProductCardComponent,
  ],
  template: `
    <h1 class="page-title">Sản phẩm</h1>
    <div class="toolbar-row">
      <mat-form-field appearance="outline">
        <mat-label>Tìm kiếm</mat-label>
        <input matInput [(ngModel)]="filter.search" (keyup.enter)="apply()" placeholder="Tên sản phẩm..." />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Danh mục</mat-label>
        <mat-select [(ngModel)]="filter.categoryId" (selectionChange)="apply()">
          <mat-option value="">Tất cả</mat-option>
          @for (c of categories(); track c.id) {
            <mat-option [value]="c.id">{{ c.name }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Giá tối thiểu</mat-label>
        <input matInput type="number" [(ngModel)]="filter.minPrice" (change)="apply()" min="0" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Giá tối đa</mat-label>
        <input matInput type="number" [(ngModel)]="filter.maxPrice" (change)="apply()" min="0" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Sắp xếp</mat-label>
        <mat-select [(ngModel)]="filter.sort" (selectionChange)="apply()">
          <mat-option value="newest">Mới nhất</mat-option>
          <mat-option value="bestselling">Bán chạy</mat-option>
          <mat-option value="price_asc">Giá tăng dần</mat-option>
          <mat-option value="price_desc">Giá giảm dần</mat-option>
        </mat-select>
      </mat-form-field>
      <button mat-raised-button color="primary" (click)="apply()">Lọc</button>
    </div>

    @if (loading()) {
      <app-loading message="Đang tải sản phẩm..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!" />
    } @else if (items().length === 0) {
      <app-empty-state message="Không tìm thấy sản phẩm phù hợp." />
    } @else {
      <div class="grid-products">
        @for (p of items(); track p.id) {
          <app-product-card [product]="p" (add)="addToCart($event)" />
        }
      </div>
      <mat-paginator
        [length]="total()"
        [pageSize]="filter.limit"
        [pageIndex]="(filter.page ?? 1) - 1"
        [pageSizeOptions]="[12, 24, 48]"
        (page)="onPage($event)"
      />
    }
  `,
})
export class ProductListComponent {
  private readonly products = inject(ProductService);
  private readonly categoriesApi = inject(CategoryService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<Product[]>([]);
  readonly total = signal(0);
  readonly categories = signal<Category[]>([]);

  filter: ProductQuery & { page?: number; limit?: number } = {
    search: '',
    categoryId: '',
    sort: 'newest',
    page: 1,
    limit: 12,
  };

  constructor() {
    this.categoriesApi.list().subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
    this.route.queryParamMap.subscribe((params) => {
      this.filter.search = params.get('search') ?? '';
      this.filter.categoryId = params.get('categoryId') ?? '';
      this.filter.page = 1;
      this.load();
    });
  }

  apply(): void {
    this.filter.page = 1;
    this.load();
  }

  onPage(e: PageEvent): void {
    this.filter.page = e.pageIndex + 1;
    this.filter.limit = e.pageSize;
    this.load();
  }

  addToCart(p: Product): void {
    const obs = this.cart.add(p.id, 1, this.auth.isLoggedIn());
    if (obs) obs.subscribe({ error: () => undefined });
    else void this.router.navigate(['/cart']);
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.products.list(this.filter).subscribe({
      next: (page) => {
        this.items.set(page.data);
        this.total.set(page.meta.total);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error?.message ?? 'Không tải được sản phẩm.');
        this.loading.set(false);
      },
    });
  }
}
