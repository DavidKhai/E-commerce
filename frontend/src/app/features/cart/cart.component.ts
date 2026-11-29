import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { Cart } from '../../core/models/cart.model';
import { CartService } from '../../core/services/cart.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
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
    MatIconModule,
    MatInputModule,
    MatTooltipModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
    TranslatePipe,
    LangLinkPipe,
  ],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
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
