import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AdminCart, CartsApiService } from '../carts.service';

@Component({
  selector: 'app-carts-list',
  standalone: true,
  providers: [CartsApiService],
  imports: [RouterLink, MatCardModule, MatPaginatorModule, LoadingComponent, EmptyStateComponent],
  templateUrl: './carts-list.component.html',
  styleUrl: './carts-list.component.scss',
})
export class CartsListComponent {
  private readonly carts = inject(CartsApiService);

  readonly loading = signal(true);
  readonly items = signal<AdminCart[]>([]);
  readonly total = signal(0);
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
    this.carts.all({ page: this.page, limit: 10 }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
