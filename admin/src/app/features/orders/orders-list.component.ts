import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { VndPipe } from '../../shared/vnd.pipe';
import { AdminOrder, OrdersApiService } from './orders.service';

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
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Orders</span>
    </nav>
    <div class="page-head products-head">
      <div>
        <h1 class="page-title">All Orders</h1>
        <p class="page-subtitle">{{ total() }} orders</p>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading orders..." />
    } @else if (items().length === 0) {
      <app-empty-state [message]="hasFilter() ? 'No orders match the current filters.' : 'No orders found.'" />
    } @else {
      <mat-card class="table-card">
        <div class="filter-bar">
          <span class="fselect-wrap">
            <select
              class="fselect"
              aria-label="Filter by status"
              [value]="status()"
              (change)="onStatus($any($event.target).value)"
            >
              <option value="">All statuses</option>
              @for (s of statuses; track s) {
                <option [value]="s">{{ label(s) }}</option>
              }
            </select>
            <mat-icon aria-hidden="true">expand_more</mat-icon>
          </span>
          @if (hasFilter()) {
            <button mat-button class="clear-btn" (click)="clearFilters()">
              Clear
              <mat-icon aria-hidden="true">cancel</mat-icon>
            </button>
          }
        </div>
      </mat-card>
      @for (o of items(); track o.id) {
        <mat-card class="order-card">
          <div class="toolbar-row">
            <strong>#{{ o.orderCode ?? o.id.slice(0, 8) }}</strong>
            <span class="badge badge-{{ statusTone(o.status) }}">
              <span class="dot" aria-hidden="true"></span>{{ label(o.status) }}
            </span>
            <span class="fselect-wrap inline">
              <select
                class="fselect"
                [value]="o.status"
                (change)="updateStatus(o.id, $any($event.target).value)"
                [attr.aria-label]="'Change status of order ' + (o.orderCode ?? o.id.slice(0, 8))"
              >
                @for (s of flow(o.status); track s) {
                  <option [value]="s">{{ label(s) }}</option>
                }
              </select>
              <mat-icon aria-hidden="true">expand_more</mat-icon>
            </span>
            <span class="spacer"></span>
            <span class="price">{{ totalOf(o) | vnd }}</span>
            <span class="muted">{{ o.payment?.method }} / {{ o.paymentStatus }}</span>
          </div>
          <div class="muted">
            @for (it of o.items; track it.id) {
              <div>{{ itemName(it) }} × {{ it.quantity }} — {{ itemTotal(it) | vnd }}</div>
            }
          </div>
        </mat-card>
      }
      <mat-paginator [length]="total()" [pageSize]="10" (page)="onPage($event)" />
    }
  `,
  styles: [
    `
      .products-head {
        align-items: center;
      }
      .order-card {
        margin-bottom: 12px;
        padding: 12px 16px;
      }
      .price {
        font-weight: 650;
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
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
