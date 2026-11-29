import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order } from '../../../core/models/order.model';
import { OrderService } from '../../../core/services/order.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../../shared/pipes/lang-link.pipe';
import { VndPipe } from '../../../shared/pipes/vnd.pipe';
import { I18nService } from '../../../core/services/i18n.service';
import { ORDER_STATUS_LABEL } from '../order-list/order-list.component';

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
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss',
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
