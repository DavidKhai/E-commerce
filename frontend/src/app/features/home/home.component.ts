import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { LoginPromptService } from '../../shared/services/login-prompt.service';
import { ProductService } from '../../core/services/product.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { ProductCardComponent } from '../../shared/components/product-card.component';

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
  ],
  template: `
    <section class="banner">
      <div class="banner-text">
        <h1>Welcome to E-Commerce</h1>
        <p class="muted">Quality products — great prices every day.</p>
        <a mat-raised-button color="primary" class="cta-btn" routerLink="/products">
          Shop now
          <mat-icon aria-hidden="true">arrow_forward</mat-icon>
        </a>
      </div>
      <div class="banner-art" role="img" aria-label="Online shopping illustration"></div>
    </section>

    @if (loading()) {
      <app-loading message="Loading homepage..." />
    } @else {
      <section>
        <h2>Best sellers</h2>
        <p class="muted">Top 10 most purchased products.</p>
        @if (featured().length === 0) {
          <app-empty-state message="No featured products yet." />
        } @else {
          <div class="grid-products home-row">
            @for (p of featured(); track p.id) {
              <app-product-card [product]="p" (add)="addToCart($event)" />
            }
          </div>
        }
      </section>

      @if (sale().length > 0) {
        <section>
          <h2>Today&apos;s deals</h2>
          <p class="muted">Same-day-only offers on the products below.</p>
          <div class="grid-products home-row">
            @for (p of sale(); track p.id) {
              <app-product-card [product]="p" (add)="addToCart($event)" />
            }
          </div>
        </section>
      }

      <section>
        <h2>New arrivals</h2>
        <p class="muted">Top 10 recently added products.</p>
        <div class="grid-products home-row">
          @for (p of newest(); track p.id) {
            <app-product-card [product]="p" (add)="addToCart($event)" />
          } @empty {
            <app-empty-state message="No new products yet." />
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
        gap: 24px;
        padding: 32px;
        background: #fff;
        border-radius: var(--radius-lg);
        margin: 16px 0 24px;
        overflow: hidden;
      }
      .banner-text {
        flex: 1 1 320px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        align-items: flex-start;
      }
      .banner-text h1 {
        margin: 0;
      }
      .cta-btn {
        min-height: 52px;
        padding: 0 32px;
        font-size: 16px;
        font-weight: 700;
        border-radius: 999px !important;
        box-shadow: 0 8px 20px rgba(21, 101, 199, 0.35) !important;
      }
      .cta-btn mat-icon {
        margin-left: 4px;
      }
      .banner-text p {
        margin: 0;
      }
      .banner-art {
        flex: 0 1 480px;
        min-width: 280px;
        align-self: stretch;
        min-height: 260px;
        border-radius: var(--radius-md);
        background-color: #16295c;
        background-image: url('/images/banner.jpg');
        background-position: center;
        background-size: cover;
        background-repeat: no-repeat;
      }
      .search {
        min-width: 280px;
        width: min(420px, 100%);
      }
      @media (max-width: 900px) {
        .banner {
          flex-direction: column;
          align-items: stretch;
        }
        .banner-art {
          min-height: 200px;
          flex-basis: auto;
        }
      }
      section {
        margin-bottom: 32px;
      }
      .home-row {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      @media (max-width: 1100px) {
        .home-row {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 560px) {
        .home-row {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class HomeComponent {
  private readonly products = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly loginPrompt = inject(LoginPromptService);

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
        next: () => void this.router.navigate(['/cart']),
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
