import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order } from '../../core/models/order.model';
import { OrderService } from '../../core/services/order.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';
import { VndPipe } from '../../shared/pipes/vnd.pipe';
import { I18nService } from '../../core/services/i18n.service';
import { ORDER_STATUS_LABEL } from './order-list.component';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
    TranslatePipe,
    LangLinkPipe,
  ],
  template: `
    @if (loading()) {
      <app-loading message="Loading order..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!">
        <a [routerLink]="'/orders' | lang">{{ 'Back to list' | t }}</a>
      </app-empty-state>
    } @else if (order(); as o) {
      <nav class="crumbs" [attr.aria-label]="'Breadcrumb' | t">
        <a [routerLink]="'/home' | lang">{{ 'Home' | t }}</a>
        <span aria-hidden="true">›</span>
        <a [routerLink]="'/orders' | lang">{{ 'Orders' | t }}</a>
        <span aria-hidden="true">›</span>
        <span aria-current="page">#{{ o.orderCode ?? o.id.slice(0, 8) }}</span>
      </nav>
      <div class="page-head">
        <div>
          <h1 class="page-title">{{ 'Order' | t }} #{{ o.orderCode ?? o.id.slice(0, 8) }}</h1>
          <p class="muted status-line">
            {{ 'Status' | t }}: {{ (ORDER_STATUS_LABEL[o.status] ?? o.status) | t }}
          </p>
        </div>
        @if (o.status === 'PENDING' || o.status === 'CONFIRMED') {
          <button mat-raised-button color="warn" class="cancel-btn" (click)="cancel(o.id)">
            {{ 'Cancel order' | t }}
          </button>
        }
      </div>
      <mat-card>
        <mat-card-content>
          @for (it of o.items; track it.id) {
            <div class="toolbar-row order-item-row">
              <img
                class="item-thumb"
                [src]="it.product?.image || 'https://via.placeholder.com/96x96?text=No+Image'"
                [alt]="itemName(it)"
                loading="lazy"
              />
              <span>{{ itemName(it) }} × {{ it.quantity }}</span>
              <span class="spacer"></span>
              <span class="price">{{ itemTotal(it) | vnd }}</span>
            </div>
          }
          <hr />
          <p>
            {{ 'Shipping fee' | t }}: <span class="price">{{ NumberRef(o.shippingFee) | vnd }}</span>
          </p>
          <p>
            {{ 'Total' | t }}: <span class="price">{{ totalOf(o) | vnd }}</span>
          </p>
          <p class="muted">{{ 'Payment' | t }}: {{ o.payment?.method }} — {{ o.paymentStatus }}</p>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: [
    `
      .page-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .page-head .page-title {
        margin: 0;
      }
      .status-line {
        margin: 4px 0 0;
        font-size: 14px;
      }
      .cancel-btn {
        min-width: 200px;
      }
      .order-item-row {
        align-items: center;
      }
      .item-thumb {
        width: 56px;
        height: 56px;
        object-fit: cover;
        border-radius: 8px;
        flex: none;
      }
    `,
  ],
})
export class OrderDetailComponent {
  readonly ORDER_STATUS_LABEL = ORDER_STATUS_LABEL;
  readonly NumberRef = Number;

  private readonly orders = inject(OrderService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly order = signal<Order | null>(null);

  constructor() {
    this.load();
  }

  itemName(it: Order['items'][number]): string {
    return it.productNameSnapshot ?? it.name ?? 'Product';
  }

  itemTotal(it: Order['items'][number]): number {
    return Number(it.subtotal ?? it.lineTotal ?? (it.unitPrice ?? it.price ?? 0) * it.quantity);
  }

  totalOf(o: Order): number {
    return Number(o.totalAmount ?? o.total ?? 0);
  }

  cancel(id: string): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: 'Cancel order',
          message: 'Are you sure you want to cancel this order? Stock will be restored.',
          confirmText: 'Confirm',
        },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.orders.cancel(id).subscribe({
          next: (o) => {
            this.order.set(o);
            this.snack.open(this.i18n.t('Order cancelled.'), this.i18n.t('Close'), { duration: 3000 });
          },
          error: (err) =>
            this.snack.open(this.i18n.t(err?.error?.error?.message ?? 'Failed to cancel the order.'), this.i18n.t('Close'), {
              duration: 3000,
            }),
        });
      });
  }

  private load(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.orders.detail(id).subscribe({
      next: (o) => {
        this.order.set(o);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error?.message ?? 'Order not found.');
        this.loading.set(false);
      },
    });
  }
}
