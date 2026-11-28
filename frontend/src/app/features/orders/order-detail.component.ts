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
import { VndPipe } from '../../shared/pipes/vnd.pipe';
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
  ],
  template: `
    @if (loading()) {
      <app-loading message="Đang tải đơn hàng..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!">
        <a routerLink="/orders">Về danh sách</a>
      </app-empty-state>
    } @else if (order(); as o) {
      <nav class="muted"><a routerLink="/orders">Đơn hàng</a> / #{{ o.orderCode ?? o.id.slice(0, 8) }}</nav>
      <h1 class="page-title">Trạng thái: {{ ORDER_STATUS_LABEL[o.status] ?? o.status }}</h1>
      <mat-card>
        <mat-card-content>
          @for (it of o.items; track it.id) {
            <div class="toolbar-row">
              <span>{{ itemName(it) }} × {{ it.quantity }}</span>
              <span class="spacer"></span>
              <span class="price">{{ itemTotal(it) | vnd }}</span>
            </div>
          }
          <hr />
          <p>
            Phí ship: <span class="price">{{ NumberRef(o.shippingFee) | vnd }}</span>
          </p>
          <p>
            Tổng: <span class="price">{{ totalOf(o) | vnd }}</span>
          </p>
          <p class="muted">Thanh toán: {{ o.payment?.method }} — {{ o.paymentStatus }}</p>
          @if (o.status === 'PENDING' || o.status === 'CONFIRMED') {
            <button mat-button color="warn" (click)="cancel(o.id)">Hủy đơn hàng</button>
          }
        </mat-card-content>
      </mat-card>
    }
  `,
})
export class OrderDetailComponent {
  readonly ORDER_STATUS_LABEL = ORDER_STATUS_LABEL;
  readonly NumberRef = Number;

  private readonly orders = inject(OrderService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly order = signal<Order | null>(null);

  constructor() {
    this.load();
  }

  itemName(it: Order['items'][number]): string {
    return it.productNameSnapshot ?? it.name ?? 'Sản phẩm';
  }

  itemTotal(it: Order['items'][number]): number {
    return Number(it.subtotal ?? it.lineTotal ?? (it.unitPrice ?? it.price ?? 0) * it.quantity);
  }

  totalOf(o: Order): number {
    return Number(o.totalAmount ?? o.total ?? 0);
  }

  cancel(id: string): void {
    this.dialog
      .open(ConfirmDialogComponent, { data: { title: 'Hủy đơn hàng', message: 'Bạn chắc chắn muốn hủy đơn này? Tồn kho sẽ được hoàn lại.' } })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.orders.cancel(id).subscribe({
          next: (o) => {
            this.order.set(o);
            this.snack.open('Đã hủy đơn hàng.', 'Đóng', { duration: 3000 });
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Hủy đơn thất bại.', 'Đóng', { duration: 3000 }),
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
        this.error.set(err?.error?.error?.message ?? 'Không tìm thấy đơn hàng.');
        this.loading.set(false);
      },
    });
  }
}
