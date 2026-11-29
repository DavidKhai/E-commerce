import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { VndPipe } from '../../../shared/vnd.pipe';
import { AdminCartItemRow, CartItemsApiService } from '../cart-items.service';

@Component({
  selector: 'app-cart-items-list',
  standalone: true,
  providers: [CartItemsApiService],
  imports: [RouterLink, MatCardModule, MatTableModule, MatPaginatorModule, LoadingComponent, EmptyStateComponent, VndPipe],
  templateUrl: './cart-items-list.component.html',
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
