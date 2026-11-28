import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { Category } from '../../core/models/category.model';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { ProductCardComponent } from '../../shared/components/product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    LoadingComponent,
    EmptyStateComponent,
    ProductCardComponent,
  ],
  template: `
    <section class="banner">
      <div>
        <h1>Chào mừng đến với E-Commerce</h1>
        <p class="muted">Sản phẩm chất lượng — giá tốt mỗi ngày.</p>
        <a mat-raised-button color="primary" routerLink="/products">Mua sắm ngay</a>
      </div>
      <mat-form-field appearance="outline" class="search">
        <mat-label>Tìm kiếm sản phẩm</mat-label>
        <input matInput [(ngModel)]="keyword" (keyup.enter)="search()" placeholder="Nhập tên sản phẩm..." />
      </mat-form-field>
    </section>

    @if (loading()) {
      <app-loading message="Đang tải trang chủ..." />
    } @else {
      <section>
        <h2>Danh mục</h2>
        @if (categories().length === 0) {
          <app-empty-state message="Chưa có danh mục." />
        } @else {
          <div class="toolbar-row">
            @for (c of categories(); track c.id) {
              <a mat-stroked-button [routerLink]="['/products']" [queryParams]="{ categoryId: c.id }">
                {{ c.name }}
              </a>
            }
          </div>
        }
      </section>

      <section>
        <h2>Sản phẩm bán chạy</h2>
        @if (featured().length === 0) {
          <app-empty-state message="Chưa có sản phẩm nổi bật." />
        } @else {
          <div class="grid-products">
            @for (p of featured(); track p.id) {
              <app-product-card [product]="p" (add)="addToCart($event)" />
            }
          </div>
        }
      </section>

      <section>
        <h2>Sản phẩm mới</h2>
        <div class="grid-products">
          @for (p of newest(); track p.id) {
            <app-product-card [product]="p" (add)="addToCart($event)" />
          } @empty {
            <app-empty-state message="Chưa có sản phẩm mới." />
          }
        </div>
      </section>
    }
  `,
  styles: [
    `
      .banner {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
        padding: 24px;
        background: #fff;
        border-radius: var(--radius-lg);
        margin: 16px 0 24px;
      }
      .search {
        min-width: 280px;
      }
      section {
        margin-bottom: 32px;
      }
    `,
  ],
})
export class HomeComponent {
  private readonly products = inject(ProductService);
  private readonly categoriesApi = inject(CategoryService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly categories = signal<Category[]>([]);
  readonly featured = signal<Product[]>([]);
  readonly newest = signal<Product[]>([]);
  keyword = '';

  constructor() {
    this.load();
  }

  search(): void {
    void this.router.navigate(['/products'], { queryParams: { search: this.keyword || undefined } });
  }

  addToCart(p: Product): void {
    const obs = this.cart.add(p.id, 1, this.auth.isLoggedIn());
    if (obs) obs.subscribe({ error: () => undefined });
    else void this.router.navigate(['/cart']);
  }

  private load(): void {
    this.loading.set(true);
    this.categoriesApi.list().subscribe({
      next: (cats) => this.categories.set(cats),
      error: () => this.categories.set([]),
    });
    this.products.featured(8).subscribe({
      next: (page) => this.featured.set(page.data),
      error: () => this.featured.set([]),
    });
    this.products.newest(8).subscribe({
      next: (page) => {
        this.newest.set(page.data);
        this.loading.set(false);
      },
      error: () => {
        this.newest.set([]);
        this.loading.set(false);
      },
    });
  }
}
