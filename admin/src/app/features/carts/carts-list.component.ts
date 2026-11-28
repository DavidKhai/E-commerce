import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { AdminCart, CartsApiService } from './carts.service';

@Component({
  selector: 'app-carts-list',
  standalone: true,
  providers: [CartsApiService],
  imports: [RouterLink, MatCardModule, MatPaginatorModule, LoadingComponent, EmptyStateComponent],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Carts</span>
    </nav>
    <div class="page-head">
      <div>
        <h1 class="page-title">All Carts</h1>
        <p class="page-subtitle">{{ total() }} carts</p>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading carts..." />
    } @else if (items().length === 0) {
      <app-empty-state message="No carts found." />
    } @else {
      @for (c of items(); track c.id) {
        <mat-card class="order-card">
          <div class="toolbar-row">
            <strong>{{ c.user?.email ?? c.userId.slice(0, 8) }}</strong>
            <span class="muted">{{ c.items.length }} items</span>
          </div>
          <div class="muted">
            @for (it of c.items; track it.id) {
              <div>{{ it.product?.name ?? it.productId }} × {{ it.quantity }}</div>
            }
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
      .muted {
        color: rgba(0, 0, 0, 0.6);
      }
    `,
  ],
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
