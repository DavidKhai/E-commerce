import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Order } from '../../core/models/order.model';
import { OrderService } from '../../core/services/order.service';
import { ORDER_STATUS_LABEL } from '../orders/order-list.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    <h1 class="page-title">Quản lý đơn hàng</h1>
    <div class="toolbar-row">
      <mat-form-field appearance="outline">
        <mat-label>Trạng thái</mat-label>
        <mat-select [(value)]="status" (selectionChange)="load()">
          <mat-option value="">Tất cả</mat-option>
          @for (s of statuses; track s) {
            <mat-option [value]="s">{{ ORDER_STATUS_LABEL[s] ?? s }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </div>
    @if (loading()) {
      <app-loading message="Đang tải đơn hàng..." />
    } @else if (items().length === 0) {
      <app-empty-state message="Không có đơn hàng nào." />
    } @else {
      @for (o of items(); track o.id) {
        <mat-card class="order-card">
          <div class="toolbar-row">
            <strong>#{{ o.orderCode ?? o.id.slice(0, 8) }}</strong>
            <mat-form-field appearance="outline" class="status-field">
              <mat-label>Trạng thái</mat-label>
              <mat-select [value]="o.status" (selectionChange)="updateStatus(o.id, $event.value)">
                @for (s of flow(o.status); track s) {
                  <mat-option [value]="s">{{ ORDER_STATUS_LABEL[s] ?? s }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <span class="spacer"></span>
            <span class="price">{{ totalOf(o) | vnd }}</span>
            <span class="muted">{{ o.payment?.method }} / {{ o.paymentStatus }}</span>
          </div>
        </mat-card>
      }
      <mat-paginator [length]="total()" [pageSize]="10" (page)="onPage($event)" />
    }
  `,
  styles: [
    `
      .order-card {
        margin-bottom: 12px;
        padding: 4px 8px;
      }
      .status-field {
        width: 200px;
      }
    `,
  ],
})
export class AdminOrdersComponent {
  readonly ORDER_STATUS_LABEL = ORDER_STATUS_LABEL;

  private readonly orders = inject(OrderService);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<Order[]>([]);
  readonly total = signal(0);
  readonly statuses = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'];
  status = '';
  page = 1;

  constructor() {
    this.load();
  }

  /** Luồng chuyển trạng thái xuôi + hủy (BE kiểm tra lại và hoàn kho khi hủy). */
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

  totalOf(o: Order): number {
    return Number(o.totalAmount ?? o.total ?? 0);
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  updateStatus(id: string, status: string): void {
    this.orders.updateStatus(id, status).subscribe({
      next: () => {
        this.snack.open('Đã cập nhật trạng thái.', 'Đóng', { duration: 3000 });
        this.load();
      },
      error: (err) => this.snack.open(err?.error?.error?.message ?? 'Cập nhật thất bại.', 'Đóng', { duration: 3000 }),
    });
  }

  load(): void {
    this.loading.set(true);
    this.orders.all({ page: this.page, limit: 10, status: this.status || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
