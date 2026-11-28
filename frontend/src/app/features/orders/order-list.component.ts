import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { Order } from '../../core/models/order.model';
import { OrderService } from '../../core/services/order.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending confirmation',
  CONFIRMED: 'Confirmed',
  SHIPPING: 'Shipping',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTooltipModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/home">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">My orders</span>
    </nav>
    <div class="page-head">
      <h1 class="page-title">My orders</h1>
    </div>
    <div class="toolbar-row">
      <mat-form-field appearance="outline">
        <mat-label>Status</mat-label>
        <mat-select [(value)]="status" (selectionChange)="onStatus()">
          <mat-option value="">All</mat-option>
          @for (s of statuses; track s) {
            <mat-option [value]="s">{{ label(s) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      @if (status) {
        <button mat-button (click)="clearStatus()">Clear filter</button>
      }
      <span class="muted">{{ total() }} orders</span>
    </div>
    @if (loading()) {
      <app-loading message="Loading orders..." />
    } @else if (items().length === 0) {
      <app-empty-state message="You have no orders yet.">
        <a mat-raised-button color="primary" routerLink="/products">Shop now</a>
      </app-empty-state>
    } @else {
      @for (o of items(); track o.id) {
        <mat-card class="order-card">
          <div class="toolbar-row">
            <strong>#{{ o.orderCode ?? o.id.slice(0, 8) }}</strong>
            <span class="badge badge-{{ statusTone(o.status) }}">{{ label(o.status) }}</span>
            <span class="spacer"></span>
            <span class="price">{{ totalOf(o) | vnd }}</span>
            <a
              mat-icon-button
              [routerLink]="['/orders', o.id]"
              matTooltip="View"
              [attr.aria-label]="'View order ' + (o.orderCode ?? o.id)"
            >
              <mat-icon aria-hidden="true">visibility</mat-icon>
            </a>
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
        border: 1px solid transparent;
        transition:
          background-color 0.2s ease,
          border-color 0.2s ease,
          box-shadow 0.2s ease;
      }
      .order-card:hover {
        background: #fef4f4;
        border-color: #f3b8b8;
        box-shadow: 0 4px 16px rgba(185, 28, 28, 0.1);
      }
      .order-card a[mat-icon-button] {
        color: #b91c1c;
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

  onStatus(): void {
    this.page = 1;
    this.load();
  }

  clearStatus(): void {
    this.status = '';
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
