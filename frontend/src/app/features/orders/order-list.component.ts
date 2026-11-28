import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { RouterLink } from '@angular/router';
import { Order } from '../../core/models/order.model';
import { OrderService } from '../../core/services/order.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    <h1 class="page-title">Đơn hàng của tôi</h1>
    <div class="toolbar-row">
      <mat-form-field appearance="outline">
        <mat-label>Trạng thái</mat-label>
        <mat-select [(value)]="status" (selectionChange)="load()">
          <mat-option value="">Tất cả</mat-option>
          @for (s of statuses; track s) {
            <mat-option [value]="s">{{ label(s) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </div>
    @if (loading()) {
      <app-loading message="Đang tải đơn hàng..." />
    } @else if (items().length === 0) {
      <app-empty-state message="Bạn chưa có đơn hàng nào.">
        <a mat-raised-button color="primary" routerLink="/products">Mua sắm ngay</a>
      </app-empty-state>
    } @else {
      @for (o of items(); track o.id) {
        <mat-card class="order-card">
          <div class="toolbar-row">
            <strong>#{{ o.orderCode ?? o.id.slice(0, 8) }}</strong>
            <span class="muted">{{ label(o.status) }}</span>
            <span class="spacer"></span>
            <span class="price">{{ totalOf(o) | vnd }}</span>
            <a mat-button [routerLink]="['/orders', o.id]">Chi tiết</a>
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
    `,
  ],
})
export class OrderListComponent {
  private readonly orders = inject(OrderService);

  readonly loading = signal(true);
  readonly items = signal<Order[]>([]);
  readonly total = signal(0);
  readonly statuses = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'];
  status = '';
  page = 1;

  constructor() {
    this.load();
  }

  label(s: string): string {
    return ORDER_STATUS_LABEL[s] ?? s;
  }

  totalOf(o: Order): number {
    return Number(o.totalAmount ?? o.total ?? 0);
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.orders.mine({ page: this.page, limit: 10, status: this.status || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
