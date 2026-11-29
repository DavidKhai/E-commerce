import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { LoginPromptService } from '../../shared/services/login-prompt.service';
import { I18nService } from '../../core/services/i18n.service';
import { ProductService } from '../../core/services/product.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    LoadingComponent,
    EmptyStateComponent,
    ProductCardComponent,
    MatIconModule,
    TranslatePipe,
    LangLinkPipe,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private readonly products = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly loginPrompt = inject(LoginPromptService);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly featured = signal<Product[]>([]);
  readonly newest = signal<Product[]>([]);
  readonly sale = signal<Product[]>([]);

  constructor() {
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
    this.products.featured(10).subscribe({
      next: (page) => this.featured.set(page.data),
      error: () => this.featured.set([]),
    });
    this.products.onSale(10).subscribe({
      next: (page) => this.sale.set(page.data),
      error: () => this.sale.set([]),
    });
    this.products.newest(10).subscribe({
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
