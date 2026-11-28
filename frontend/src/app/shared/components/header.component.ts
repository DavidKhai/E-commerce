import { Component, effect, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { Category } from '../../core/models/category.model';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { VndPipe } from '../../shared/pipes/vnd.pipe';
import type { AuthDialogResult } from '../../features/auth/login.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatToolbarModule, MatButtonModule, MatIconModule, MatBadgeModule, MatMenuModule, MatDialogModule, MatAutocompleteModule, ReactiveFormsModule, RouterLink, VndPipe],
  template: `
    <mat-toolbar color="primary" class="site-header">
      <a mat-button routerLink="/home" class="brand">E-Commerce</a>
      <button mat-flat-button class="cat-btn" [matMenuTriggerFor]="catMenu">
        Categories
        <mat-icon aria-hidden="true">arrow_drop_down</mat-icon>
      </button>
      <mat-menu #catMenu="matMenu" class="cat-menu">
        @for (c of categories(); track c.id) {
          <button mat-menu-item [routerLink]="['/products']" [queryParams]="{ categoryId: c.id }">
            <mat-icon aria-hidden="true">category</mat-icon>
            <span>{{ c.name }}</span>
          </button>
        } @empty {
          <button mat-menu-item disabled>No categories yet</button>
        }
      </mat-menu>
      <span class="spacer"></span>
      <div class="hdr-search hdr-search--right">
        <mat-icon aria-hidden="true">search</mat-icon>
        <input
          type="search"
          placeholder="Search products..."
          aria-label="Search products"
          [formControl]="searchControl"
          [matAutocomplete]="auto"
          (keyup.enter)="submitSearch()"
        />
        <mat-autocomplete
          #auto="matAutocomplete"
          autoActiveFirstOption
          panelClass="hdr-search-panel"
          (optionSelected)="goToProduct($event.option.value)"
          aria-label="Product suggestions"
        >
          @for (p of searchResults(); track p.id) {
            <mat-option [value]="p.slug">
              <span class="opt-row">
                <img
                  [src]="p.image || p.images[0] || 'https://via.placeholder.com/80x60?text=No+Image'"
                  alt=""
                  aria-hidden="true"
                />
                <span class="opt-name">{{ p.name }}</span>
                <span class="price">{{ p.price | vnd }}</span>
              </span>
            </mat-option>
          }
        </mat-autocomplete>
      </div>
      <button mat-icon-button routerLink="/cart" aria-label="Cart">
        <mat-icon [matBadge]="cart.itemCount()" matBadgeColor="accent">shopping_cart</mat-icon>
      </button>
      @if (auth.isLoggedIn()) {
        <button mat-button [matMenuTriggerFor]="menu" class="account-btn">
          <mat-icon aria-hidden="true">account_circle</mat-icon>
          {{ auth.currentUser()?.name }}
        </button>
        <mat-menu #menu="matMenu">
          <button mat-menu-item routerLink="/profile">
            <mat-icon aria-hidden="true">person</mat-icon>
            <span>Account</span>
          </button>
          <button mat-menu-item routerLink="/orders">
            <mat-icon aria-hidden="true">receipt_long</mat-icon>
            <span>Orders</span>
          </button>
          <button mat-menu-item (click)="logout()">
            <mat-icon aria-hidden="true">logout</mat-icon>
            <span>Sign out</span>
          </button>
        </mat-menu>
      } @else {
        <button mat-button (click)="openAuth('login')">Sign in</button>
      }
    </mat-toolbar>
  `,
  styles: [
    `
      .site-header {
        position: sticky;
        top: 0;
        z-index: 100;
        box-shadow: 0 2px 12px rgba(11, 27, 56, 0.22);
      }
      .brand {
        font-size: 20px;
        font-weight: 800;
        letter-spacing: -0.01em;
      }
      .active-link {
        background: rgba(255, 255, 255, 0.16);
      }
      .account-btn mat-icon {
        margin-right: 4px;
      }
      .cat-btn {
        background: #ffffff;
        color: #0b1b38;
        border-radius: 999px;
        font-weight: 700;
        padding: 0 16px;
        min-height: 40px;
        box-shadow: 0 2px 8px rgba(11, 27, 56, 0.3);
      }
      .cat-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .cat-btn mat-icon {
        order: 2;
        margin: 0;
      }
      .hdr-search--right {
        flex: 0 1 420px;
        margin-left: 0;
      }
      .hdr-search {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1 1 auto;
        max-width: 420px;
        min-width: 0;
        height: 44px;
        margin: 0 8px;
        padding: 0 16px;
        border-radius: 999px;
        background: #fff;
        box-shadow: 0 2px 8px rgba(11, 27, 56, 0.25);
        transition: box-shadow 0.2s ease;
      }
      .hdr-search:focus-within {
        box-shadow:
          0 0 0 3px rgba(255, 255, 255, 0.55),
          0 4px 14px rgba(11, 27, 56, 0.35);
      }
      .hdr-search mat-icon {
        color: rgba(0, 0, 0, 0.54);
        font-size: 20px;
        width: 20px;
        height: 20px;
        flex: none;
      }
      .hdr-search input {
        border: none;
        outline: none;
        background: transparent;
        width: 100%;
        min-width: 0;
        font: inherit;
        font-size: 14px;
        color: rgba(0, 0, 0, 0.87);
      }
      .opt-row {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
      }
      .opt-row img {
        width: 44px;
        height: 34px;
        object-fit: cover;
        border-radius: 6px;
        flex: none;
      }
      .opt-name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        white-space: normal;
        line-height: 1.35;
      }
      .opt-row .price {
        flex: none;
        margin-left: auto;
        white-space: nowrap;
      }
      @media (max-width: 760px) {
        .hdr-search {
          display: none;
        }
      }
    `,
  ],
})
export class HeaderComponent {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly categoriesApi = inject(CategoryService);
  private readonly products = inject(ProductService);

  readonly categories = signal<Category[]>([]);
  readonly searchResults = signal<Product[]>([]);
  readonly searchControl = new FormControl('', { nonNullable: true });

  async openAuth(mode: 'login' | 'register'): Promise<void> {
    const ref =
      mode === 'login'
        ? this.dialog.open((await import('../../features/auth/login.component')).LoginComponent, {
            width: '500px',
            maxWidth: 'calc(100vw - 32px)',
            autoFocus: 'dialog',
            panelClass: 'auth-dialog',
          })
        : this.dialog.open((await import('../../features/auth/register.component')).RegisterComponent, {
            width: '500px',
            maxWidth: 'calc(100vw - 32px)',
            autoFocus: 'dialog',
            panelClass: 'auth-dialog',
          });
    ref.afterClosed().subscribe((result: AuthDialogResult | undefined) => {
      if (result === 'login' || result === 'register') {
        void this.openAuth(result);
      }
    });
  }

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn()) {
        this.cart.load().subscribe({ error: () => undefined });
      }
    });
    this.categoriesApi.list().subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((q) => {
          const s = (q ?? '').trim();
          if (!s) return of([] as Product[]);
          return this.products
            .list({ search: s, limit: 6 })
            .pipe(map((pg) => pg.data), catchError(() => of([] as Product[])));
        }),
      )
      .subscribe((items) => this.searchResults.set(items));
  }

  goToProduct(slug: string): void {
    this.clearSearch();
    void this.router.navigate(['/products', slug]);
  }

  submitSearch(): void {
    const s = this.searchControl.value.trim();
    this.clearSearch();
    void this.router.navigate(['/products'], { queryParams: { search: s || undefined } });
  }

  private clearSearch(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.searchResults.set([]);
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.cart.clearLocal();
      void this.router.navigate(['/']);
    });
  }
}
