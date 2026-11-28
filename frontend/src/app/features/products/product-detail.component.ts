import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { LoginPromptService } from '../../shared/services/login-prompt.service';
import { ProductService } from '../../core/services/product.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    @if (loading()) {
      <app-loading message="Loading product..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!">
        <a routerLink="/products">Back to list</a>
      </app-empty-state>
    } @else if (product(); as p) {
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/home">Home</a>
        <span aria-hidden="true">›</span>
        <a routerLink="/products">Products</a>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{{ p.name }}</span>
      </nav>
      <div class="detail">
        <img
          [src]="p.image || p.images[0] || 'https://via.placeholder.com/500x350?text=No+Image'"
          [alt]="p.name"
        />
        <mat-card>
          <mat-card-title>{{ p.name }}</mat-card-title>
          <mat-card-content>
            <p>
              <span class="price">{{ p.price | vnd }}</span>
              @if (p.compareAtPrice) {
                <span class="price-old">{{ p.compareAtPrice | vnd }}</span>
              }
            </p>
            @if (p.sku) {
              <p class="muted">SKU: {{ p.sku }}</p>
            }
            @if (p.category) {
              <p class="muted">Category: {{ p.category.name }}</p>
            }
            <p class="muted">
              @if (p.stock > 0) {
                {{ p.stock }} in stock —
                @if (p.stock < 10) {
                  almost gone!
                }
              } @else {
                Out of stock
              }
            </p>
            @if (p.description) {
              <p>{{ p.description }}</p>
            }
            <div class="toolbar-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="qty">
                <mat-label>Quantity</mat-label>
                <input matInput type="number" [(ngModel)]="qty" [min]="1" [max]="p.stock" />
              </mat-form-field>
              <button mat-raised-button color="primary" [disabled]="p.stock <= 0" (click)="addToCart(p)">
                Add to cart
              </button>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: [
    `
      .detail {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--gap-lg);
        margin-top: 12px;
      }
      img {
        width: 100%;
        max-height: 50vh;
        border-radius: var(--radius-lg);
        object-fit: contain;
        background: #fff;
      }
      .qty {
        width: 120px;
      }
      @media (max-width: 768px) {
        .detail {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ProductDetailComponent {
  private readonly products = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly loginPrompt = inject(LoginPromptService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly product = signal<Product | null>(null);
  qty = 1;

  constructor() {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.products.detail(slug).subscribe({
      next: (p) => {
        this.product.set(p);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error?.message ?? 'Product not found.');
        this.loading.set(false);
      },
    });
  }

  async addToCart(p: Product): Promise<void> {
    const q = Math.max(1, Math.min(this.qty, p.stock));
    if (!this.auth.isLoggedIn()) {
      if (!(await this.loginPrompt.ensureLogin())) return;
      this.cart.add(p.id, q, true)?.subscribe({
        next: () => void this.router.navigate(['/cart']),
        error: () => undefined,
      });
      return;
    }
    const obs = this.cart.add(p.id, q, true);
    if (obs) obs.subscribe({ next: () => undefined, error: () => undefined });
    void this.router.navigate(['/cart']);
  }
}
