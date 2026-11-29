import { Component, computed, effect, inject, signal } from '@angular/core';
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
import { UrlSegment } from '@angular/router';
import { Category } from '../../core/models/category.model';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { VndPipe } from '../../shared/pipes/vnd.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';
import { I18nService } from '../../core/services/i18n.service';
import type { AuthDialogResult } from '../../features/auth/login.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatToolbarModule, MatButtonModule, MatIconModule, MatBadgeModule, MatMenuModule, MatDialogModule, MatAutocompleteModule, ReactiveFormsModule, RouterLink, VndPipe, TranslatePipe, LangLinkPipe],
  template: `
    <mat-toolbar color="primary" class="site-header">
      <a mat-button [routerLink]="'/home' | lang" class="brand">
        <img src="images/Logo.png" alt="Clothing Store" class="brand-logo" />
      </a>
      <button mat-flat-button class="cat-btn" [matMenuTriggerFor]="catMenu">
          {{ 'Categories' | t }}
          <mat-icon aria-hidden="true">arrow_drop_down</mat-icon>
        </button>
        <mat-menu #catMenu="matMenu" class="cat-menu">
          @for (c of categories(); track c.id) {
            <button mat-menu-item [routerLink]="['/products'] | lang" [queryParams]="{ categoryId: c.id }">
              <mat-icon aria-hidden="true">category</mat-icon>
              <span>{{ c.name }}</span>
            </button>
          } @empty {
            <button mat-menu-item disabled>{{ 'No categories yet' | t }}</button>
          }
        </mat-menu>
      <span class="spacer"></span>
      <div class="hdr-search hdr-search--right">
        <mat-icon aria-hidden="true">search</mat-icon>
        <input
          type="search"
          [placeholder]="'Search products...' | t"
          [attr.aria-label]="'Search products' | t"
          [formControl]="searchControl"
          [matAutocomplete]="auto"
          (keyup.enter)="submitSearch()"
        />
        <mat-autocomplete
          #auto="matAutocomplete"
          autoActiveFirstOption
          panelClass="hdr-search-panel"
          (optionSelected)="goToProduct($event.option.value)"
          [attr.aria-label]="'Product suggestions' | t"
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
      <button mat-button class="lang-btn" [matMenuTriggerFor]="langMenu" aria-label="Language / Ngôn ngữ">
        <mat-icon aria-hidden="true">language</mat-icon>
        <span>{{ currentLangLabel() }}</span>
        <mat-icon aria-hidden="true">arrow_drop_down</mat-icon>
      </button>
      <mat-menu #langMenu="matMenu" class="lang-menu">
        @for (l of languageList(); track l.code) {
          <button mat-menu-item (click)="switchLang(l.code)">
            <mat-icon aria-hidden="true">{{ i18n.lang() === l.code ? 'check' : 'translate' }}</mat-icon>
            <span>{{ l.name }} ({{ l.code.toUpperCase() }})</span>
          </button>
        }
      </mat-menu>
      <button mat-icon-button [routerLink]="'/cart' | lang" [attr.aria-label]="'Cart' | t">
        <mat-icon [matBadge]="cart.itemCount()" matBadgeColor="accent">shopping_cart</mat-icon>
      </button>
      @if (auth.isLoggedIn()) {
        <button mat-button [matMenuTriggerFor]="menu" class="account-btn">
          <mat-icon aria-hidden="true">account_circle</mat-icon>
          {{ auth.currentUser()?.name }}
        </button>
        <mat-menu #menu="matMenu">
          <button mat-menu-item [routerLink]="'/profile' | lang">
            <mat-icon aria-hidden="true">person</mat-icon>
            <span>{{ 'Account' | t }}</span>
          </button>
          <button mat-menu-item [routerLink]="'/orders' | lang">
            <mat-icon aria-hidden="true">receipt_long</mat-icon>
            <span>{{ 'Orders' | t }}</span>
          </button>
          <button mat-menu-item (click)="logout()">
            <mat-icon aria-hidden="true">logout</mat-icon>
            <span>{{ 'Sign out' | t }}</span>
          </button>
        </mat-menu>
      } @else {
        <button mat-button (click)="openAuth('login')">{{ 'Sign in' | t }}</button>
      }
    </mat-toolbar>
  `,
  styles: [
    `
      .site-header {
        position: sticky;
        top: 0;
        z-index: 100;
        align-items: center;
        gap: 8px;
        box-shadow: 0 2px 12px rgba(11, 27, 56, 0.22);
      }
      mat-toolbar.site-header .brand {
        height: 52px;
        min-width: 0;
        padding: 0;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        border-radius: 8px;
        flex: none;
      }
      .brand-logo {
        height: 104px;
        width: auto;
        flex: none;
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
      .lang-btn {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        font-weight: 700;
        letter-spacing: 0.04em;
        margin: 0 4px;
      }
      @media (max-width: 760px) {
        .hdr-search {
          display: none;
        }
      }
      @media (max-width: 600px) {
        mat-toolbar.site-header {
          gap: 8px;
          padding: 0 8px;
        }
        mat-toolbar.site-header .brand {
          height: 40px;
        }
        .brand-logo {
          height: 80px;
        }
        .cat-btn {
          padding: 0 10px;
        }
      }
    `,
  ],
})
export class HeaderComponent {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly categoriesApi = inject(CategoryService);
  private readonly products = inject(ProductService);

  readonly categories = signal<Category[]>([]);
  readonly searchResults = signal<Product[]>([]);
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly languageList = computed(() => {
    const langs = this.i18n.languages();
    return langs.length
      ? langs
      : [
          { code: 'en', name: 'English', isActive: true },
          { code: 'vi', name: 'Tiếng Việt', isActive: true },
        ];
  });
  readonly currentLangLabel = computed(() => {
    const code = this.i18n.lang();
    return (this.languageList().find((l) => l.code === code)?.code ?? code).toUpperCase();
  });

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

  /** Doi ngon ngu: dich ngay + doi URL sang prefix moi, giu nguyen trang hien tai. */
  async switchLang(code: string): Promise<void> {
    if (code === this.i18n.lang()) return;
    await this.i18n.setLang(code);
    const tree = this.router.parseUrl(this.router.url);
    const segs = tree.root.children['primary']?.segments;
    if (segs?.length && /^[a-z]{2,3}$/i.test(segs[0].path)) {
      segs[0].path = code;
    } else if (segs) {
      segs.unshift(new UrlSegment(code, {}));
    }
    await this.router.navigateByUrl(tree);
  }

  goToProduct(slug: string): void {
    this.clearSearch();
    void this.router.navigate(this.i18n.route(['products', slug]));
  }

  submitSearch(): void {
    const s = this.searchControl.value.trim();
    this.clearSearch();
    void this.router.navigate(this.i18n.route(['products']), { queryParams: { search: s || undefined } });
  }

  private clearSearch(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.searchResults.set([]);
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.cart.clearLocal();
      void this.router.navigate(this.i18n.route(['home']));
    });
  }
}
