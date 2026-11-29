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
import { Category } from '../../../core/models/category.model';
import { Product } from '../../../core/models/product.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { CategoryService } from '../../../core/services/category.service';
import { ProductService } from '../../../core/services/product.service';
import { VndPipe } from '../../pipes/vnd.pipe';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LangLinkPipe } from '../../pipes/lang-link.pipe';
import { I18nService } from '../../../core/services/i18n.service';
import type { AuthDialogResult } from '../../../features/auth/login/login.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatToolbarModule, MatButtonModule, MatIconModule, MatBadgeModule, MatMenuModule, MatDialogModule, MatAutocompleteModule, ReactiveFormsModule, RouterLink, VndPipe, TranslatePipe, LangLinkPipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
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
        ? this.dialog.open((await import('../../../features/auth/login/login.component')).LoginComponent, {
            width: '500px',
            maxWidth: 'calc(100vw - 32px)',
            autoFocus: 'dialog',
            panelClass: 'auth-dialog',
          })
        : this.dialog.open((await import('../../../features/auth/register/register.component')).RegisterComponent, {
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
