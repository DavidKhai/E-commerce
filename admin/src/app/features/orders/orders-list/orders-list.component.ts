import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { VndPipe } from '../../../shared/vnd.pipe';
import { AdminOrder, OrdersApiService } from '../orders.service';

export const ADMIN_ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  SHIPPING: 'Shipping',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

@Component({
  selector: 'app-orders-list',
  standalone: true,
  providers: [OrdersApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  templateUrl: './orders-list.component.html',
  styleUrl: './orders-list.component.scss',
})
export class OrdersListComponent {
  private readonly orders = inject(OrdersApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminOrder[]>([]);
  readonly total = signal(0);
  readonly statuses = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'];
  readonly status = signal('');
  readonly hasFilter = computed(() => this.status() !== '');
  page = 1;

  constructor() {
    this.load();
  }

  onStatus(value: string): void {
    this.status.set(value ?? '');
    this.page = 1;
    this.load();
  }

  clearFilters(): void {
    this.status.set('');
    this.page = 1;
    this.load();
  }

  statusTone(status: string): string {
    switch (status) {
      case 'COMPLETED':
        return 'success';
      case 'PENDING':
      case 'CONFIRMED':
      case 'SHIPPING':
        return 'warning';
      case 'CANCELLED':
        return 'danger';
      default:
        return 'neutral';
    }
  }

  label(s: string): string {
    return ADMIN_ORDER_STATUS_LABEL[s] ?? s;
  }

  flow(current: string): string[] {
    const map: Record<string, string[]> = {
      PENDING: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['SHIPPING', 'CANCELLED'],
      SHIPPING: ['COMPLETED'],
      COMPLETED: [],
      CANCELLED: [],
    };
    return [current, ...(map[current] ?? [])];
  }

  totalOf(o: AdminOrder): number {
    return Number(o.totalAmount ?? o.total ?? 0);
  }

  discountOf(o: AdminOrder): number {
    return Number(o.discountAmount ?? 0);
  }

  itemName(it: AdminOrder['items'][number]): string {
    return it.productNameSnapshot ?? it.name ?? 'Product';
  }

  itemTotal(it: AdminOrder['items'][number]): number {
    return Number(it.subtotal ?? it.lineTotal ?? (it.unitPrice ?? 0) * it.quantity);
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  updateStatus(id: string, status: string): void {
    const apply = () => {
      this.orders.updateStatus(id, status).subscribe({
        next: () => {
          this.snack.open('Status updated.', 'Close', { duration: 3000 });
          this.load();
        },
        error: (err) => this.snack.open(err?.error?.error?.message ?? 'Update failed.', 'Close', { duration: 3000 }),
      });
    };
    if (status === 'CANCELLED') {
      this.dialog
        .open(ConfirmDialogComponent, {
          data: { title: 'Cancel order', message: 'Cancel this order? Stock will be restored.' },
        })
        .afterClosed()
        .subscribe((ok: boolean) => {
          if (ok) apply();
        });
    } else {
      apply();
    }
  }

  load(): void {
    this.loading.set(true);
    this.orders.all({ page: this.page, limit: 10, status: this.status() || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
