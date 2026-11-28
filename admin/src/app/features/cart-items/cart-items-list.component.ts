import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { VndPipe } from '../../shared/vnd.pipe';
import { AdminCartItemRow, CartItemsApiService } from './cart-items.service';

@Component({
  selector: 'app-cart-items-list',
  standalone: true,
  providers: [CartItemsApiService],
  imports: [RouterLink, MatCardModule, MatTableModule, MatPaginatorModule, LoadingComponent, EmptyStateComponent, VndPipe],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Cart items</span>
    </nav>
    <div class="page-head">
      <div>
        <h1 class="page-title">All Cart Items</h1>
        <p class="page-subtitle">{{ total() }} items</p>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading..." />
    } @else if (items().length === 0) {
      <app-empty-state message="No cart items found." />
    } @else {
      <mat-card class="table-card">
        <table mat-table [dataSource]="items()">
          <ng-container matColumnDef="owner">
            <th mat-header-cell *matHeaderCellDef>Cart owner</th>
            <td mat-cell *matCellDef="let r">{{ r.ownerEmail }}</td>
          </ng-container>
          <ng-container matColumnDef="product">
            <th mat-header-cell *matHeaderCellDef>Product</th>
            <td mat-cell *matCellDef="let r">{{ r.product?.name ?? r.productId }}</td>
          </ng-container>
          <ng-container matColumnDef="price">
            <th mat-header-cell *matHeaderCellDef>Unit price</th>
            <td mat-cell *matCellDef="let r">{{ r.unitPrice | vnd }}</td>
          </ng-container>
          <ng-container matColumnDef="quantity">
            <th mat-header-cell *matHeaderCellDef>Qty</th>
            <td mat-cell *matCellDef="let r">{{ r.quantity }}</td>
          </ng-container>
          <ng-container matColumnDef="total">
            <th mat-header-cell *matHeaderCellDef>Total</th>
            <td mat-cell *matCellDef="let r">{{ r.lineTotal | vnd }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
        <mat-paginator [length]="total()" [pageSize]="20" (page)="onPage($event)" />
      </mat-card>
    }
  `,
})
export class CartItemsListComponent {
  private readonly itemsApi = inject(CartItemsApiService);

  readonly loading = signal(true);
  readonly items = signal<AdminCartItemRow[]>([]);
  readonly total = signal(0);
  readonly columns = ['owner', 'product', 'price', 'quantity', 'total'];
  page = 1;

  constructor() {
    this.load();
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.itemsApi.list({ page: this.page, limit: 20 }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
