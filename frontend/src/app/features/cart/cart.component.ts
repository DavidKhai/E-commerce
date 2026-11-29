import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { Cart } from '../../core/models/cart.model';
import { CartService } from '../../core/services/cart.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';
import { I18nService } from '../../core/services/i18n.service';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

@Component({
  selector: 'app-cart',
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
    TranslatePipe,
    LangLinkPipe,
  ],
  template: `
    <h1 class="page-title">{{ 'Cart' | t }}</h1>
    @if (loading()) {
      <app-loading message="Loading cart..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!" />
    } @else if (!cart() || cart()!.items.length === 0) {
      <app-empty-state message="Your cart is empty.">
        <a mat-raised-button color="primary" [routerLink]="'/products' | lang">{{ 'Continue shopping' | t }}</a>
      </app-empty-state>
    } @else {
      <mat-card>
        @for (item of cart()!.items; track item.id) {
          <div class="cart-row">
            <img
              [src]="item.product.image || 'https://via.placeholder.com/120x90?text=No+Image'"
              [alt]="item.product.name"
            />
            <div class="cart-info">
              <a [routerLink]="['/products', item.product.slug] | lang">{{ item.product.name }}</a>
              <p class="price">{{ item.product.price | vnd }}</p>
              @if (item.available !== undefined && item.quantity > item.available) {
                <p class="error-text" role="alert">
                  {{ 'Only' | t }} {{ item.available }} {{ 'left in stock.' | t }}
                </p>
              }
            </div>
            <mat-form-field appearance="outline" class="qty">
              <mat-label>{{ 'Quantity' | t }}</mat-label>
              <input
                matInput
                type="number"
                [ngModel]="item.quantity"
                (ngModelChange)="changeQty(item.id, $event)"
                min="0"
              />
            </mat-form-field>
            <p class="price">{{ item.lineTotal | vnd }}</p>
            <button
              mat-button
              color="warn"
              (click)="remove(item.id)"
              [attr.aria-label]="('Remove' | t) + ' ' + item.product.name"
            >
              {{ 'Delete' | t }}
            </button>
          </div>
        }
        <div class="cart-total">
          <p>
            {{ 'Total' | t }} ({{ cart()!.itemCount }} {{ 'items' | t }}):
            <span class="price">{{ cart()!.subtotal | vnd }}</span>
          </p>
          <div class="toolbar-row">
            <button mat-button (click)="clear()">{{ 'Clear cart' | t }}</button>
            <button mat-raised-button color="primary" [routerLink]="'/checkout' | lang" [disabled]="!canCheckout()">
              {{ 'Checkout' | t }}
            </button>
          </div>
        </div>
      </mat-card>
    }
  `,
  styles: [
    `
      .cart-row {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 12px 0;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      }
      img {
        width: 120px;
        height: 90px;
        object-fit: cover;
        border-radius: var(--radius-sm);
      }
      .cart-info {
        flex: 1;
      }
      .qty {
        width: 90px;
      }
      .cart-total {
        padding-top: 16px;
        text-align: right;
      }
      .cart-total .toolbar-row {
        justify-content: flex-end;
      }
      @media (max-width: 640px) {
        .cart-row {
          flex-wrap: wrap;
        }
        img {
          width: 84px;
          height: 64px;
        }
        .cart-info {
          flex: 1 1 60%;
        }
      }
    `,
  ],
})
export class CartComponent {
  private readonly cartApi = inject(CartService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly cart = signal<Cart | null>(null);

  constructor() {
    this.reload();
  }

  canCheckout(): boolean {
    const c = this.cart();
    return !!c && c.items.length > 0 && c.items.every((i) => i.available === undefined || i.quantity <= i.available);
  }

  changeQty(itemId: string, qty: number): void {
    const q = Math.max(0, Math.floor(Number(qty) || 0));
    this.cartApi.updateQty(itemId, q).subscribe({
      next: (c) => this.cart.set(c),
      error: () => this.reload(),
    });
  }

  remove(itemId: string): void {
    this.cartApi.removeItem(itemId).subscribe({ next: (c) => this.cart.set(c), error: () => this.reload() });
  }

  clear(): void {
    this.cartApi.clear().subscribe({
      next: () => {
        this.cart.set(null);
        void this.router.navigate(this.i18n.route(['products']));
      },
      error: () => this.reload(),
    });
  }

  private reload(): void {
    this.loading.set(true);
    this.error.set(null);
    this.cartApi.load().subscribe({
      next: (c) => {
        this.cart.set(c);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error?.message ?? 'Could not load the cart.');
        this.loading.set(false);
      },
    });
  }
}
