import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { VndPipe } from '../../shared/vnd.pipe';
import { AdminOrderItemRow, OrderItemsApiService } from './order-items.service';

@Component({
  selector: 'app-order-items-list',
  standalone: true,
  providers: [OrderItemsApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatPaginatorModule,
    MatTableModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Order items</span>
    </nav>
    <div class="page-head products-head">
      <div>
        <h1 class="page-title">All Order Items</h1>
        <p class="page-subtitle">{{ total() }} items · purchase-time snapshots</p>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading items..." />
    } @else if (items().length === 0) {
      <app-empty-state [message]="hasFilter() ? 'No items match the current filters.' : 'No order items found.'" />
    } @else {
      <mat-card class="table-card">
        <div class="filter-bar">
          <span class="fselect-wrap">
            <select
              class="fselect"
              aria-label="Filter by order status"
              [value]="status()"
              (change)="onStatus($any($event.target).value)"
            >
              <option value="">All statuses</option>
              @for (s of statuses; track s) {
                <option [value]="s">{{ s }}</option>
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
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="order">
              <th mat-header-cell *matHeaderCellDef>Order</th>
              <td mat-cell *matCellDef="let r">
                #{{ r.orderCode ?? r.orderId.slice(0, 8) }}
                <span class="badge badge-neutral"><span class="dot" aria-hidden="true"></span>{{ r.orderStatus }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Product (snapshot)</th>
              <td mat-cell *matCellDef="let r">{{ r.name }}</td>
            </ng-container>
            <ng-container matColumnDef="price">
              <th mat-header-cell *matHeaderCellDef>Snapshot unit price</th>
              <td mat-cell *matCellDef="let r" class="price">{{ r.unitPrice | vnd }}</td>
            </ng-container>
            <ng-container matColumnDef="quantity">
              <th mat-header-cell *matHeaderCellDef>Qty</th>
              <td mat-cell *matCellDef="let r">{{ r.quantity }}</td>
            </ng-container>
            <ng-container matColumnDef="total">
              <th mat-header-cell *matHeaderCellDef>Total</th>
              <td mat-cell *matCellDef="let r" class="price">{{ r.lineTotal | vnd }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageSize]="20" (page)="onPage($event)" />
      </mat-card>
    }
  `,
  styles: [
    `
      .products-head {
        align-items: center;
      }
    `,
  ],
})
export class OrderItemsListComponent {
  private readonly itemsApi = inject(OrderItemsApiService);

  readonly loading = signal(true);
  readonly items = signal<AdminOrderItemRow[]>([]);
  readonly total = signal(0);
  readonly columns = ['order', 'name', 'price', 'quantity', 'total'];
  readonly statuses = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'];
  readonly status = signal('');
  readonly hasFilter = computed(() => this.status() !== '');
  page = 1;

  constructor() {
    this.load();
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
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

  load(): void {
    this.loading.set(true);
    this.itemsApi.list({ page: this.page, limit: 20, status: this.status() || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
