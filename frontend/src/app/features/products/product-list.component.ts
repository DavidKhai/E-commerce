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
import { LoginPromptService } from '../../shared/services/login-prompt.service';
import { I18nService } from '../../core/services/i18n.service';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { ProductCardComponent } from '../../shared/components/product-card.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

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
    TranslatePipe,
  ],
  template: `
    <h1 class="page-title">{{ 'Products' | t }}</h1>
    <div class="toolbar-row">
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ 'Search' | t }}</mat-label>
        <input
          matInput
          [(ngModel)]="filter.search"
          (keyup.enter)="apply()"
          [placeholder]="'Product name...' | t"
        />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ 'Category' | t }}</mat-label>
        <mat-select [(ngModel)]="filter.categoryId" (selectionChange)="apply()">
          <mat-option value="">{{ 'All' | t }}</mat-option>
          @for (c of categories(); track c.id) {
            <mat-option [value]="c.id">{{ c.name }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ 'Min price' | t }}</mat-label>
        <input matInput type="number" [(ngModel)]="filter.minPrice" (change)="apply()" min="0" />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ 'Max price' | t }}</mat-label>
        <input matInput type="number" [(ngModel)]="filter.maxPrice" (change)="apply()" min="0" />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ 'Sort by' | t }}</mat-label>
        <mat-select [(ngModel)]="filter.sort" (selectionChange)="apply()">
          <mat-option value="newest">{{ 'Newest' | t }}</mat-option>
          <mat-option value="bestselling">{{ 'Best selling' | t }}</mat-option>
          <mat-option value="price_asc">{{ 'Price: low to high' | t }}</mat-option>
          <mat-option value="price_desc">{{ 'Price: high to low' | t }}</mat-option>
        </mat-select>
      </mat-form-field>
      <button mat-raised-button color="primary" (click)="apply()">{{ 'Filter' | t }}</button>
      @if (hasActiveFilter()) {
        <button mat-button (click)="resetFilters()">{{ 'Clear filters' | t }}</button>
      }
      <span class="muted">{{ total() }} {{ 'products' | t }}</span>
    </div>

    @if (loading()) {
      <app-loading message="Loading products..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!" />
    } @else if (items().length === 0) {
      <app-empty-state message="No matching products found." />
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
        [pageSizeOptions]="[4]"
        [hidePageSize]="true"
        (page)="onPage($event)"
      />
    }
  `,
  styles: [
    `
      .grid-products {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      @media (max-width: 1100px) {
        .grid-products {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 560px) {
        .grid-products {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ProductListComponent {
  private readonly products = inject(ProductService);
  private readonly categoriesApi = inject(CategoryService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly loginPrompt = inject(LoginPromptService);
  private readonly i18n = inject(I18nService);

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
    limit: 4,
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

  hasActiveFilter(): boolean {
    return !!(this.filter.search || this.filter.categoryId || this.filter.minPrice != null || this.filter.maxPrice != null);
  }

  resetFilters(): void {
    this.filter.search = '';
    this.filter.categoryId = '';
    this.filter.minPrice = undefined;
    this.filter.maxPrice = undefined;
    this.filter.page = 1;
    this.load();
  }

  onPage(e: PageEvent): void {
    this.filter.page = e.pageIndex + 1;
    this.filter.limit = e.pageSize;
    this.load();
  }

  async addToCart(p: Product): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      if (!(await this.loginPrompt.ensureLogin())) return;
      this.cart.add(p.id, 1, true)?.subscribe({
        next: () => void this.router.navigate(this.i18n.route(['cart'])),
        error: () => undefined,
      });
      return;
    }
    const obs = this.cart.add(p.id, 1, true);
    if (obs) obs.subscribe({ error: () => undefined });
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
        this.error.set(err?.error?.error?.message ?? 'Could not load products.');
        this.loading.set(false);
      },
    });
  }
}
