import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { DashboardOverview, DashboardService } from '../../core/services/dashboard.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, MatCardModule, LoadingComponent, EmptyStateComponent, VndPipe],
  template: `
    <h1 class="page-title">Tổng quan</h1>
    @if (loading()) {
      <app-loading message="Đang tải số liệu..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!" />
    } @else if (data(); as d) {
      <div class="grid-products">
        <mat-card><mat-card-title>{{ d.revenue | vnd }}</mat-card-title><mat-card-content class="muted">Doanh thu</mat-card-content></mat-card>
        <mat-card><mat-card-title>{{ d.ordersCount }}</mat-card-title><mat-card-content class="muted">Đơn hàng</mat-card-content></mat-card>
        <mat-card><mat-card-title>{{ d.productsCount }}</mat-card-title><mat-card-content class="muted">Sản phẩm</mat-card-content></mat-card>
        <mat-card><mat-card-title>{{ d.usersCount }}</mat-card-title><mat-card-content class="muted">Khách hàng</mat-card-content></mat-card>
      </div>
      @if (d.lowStockCount > 0) {
        <p class="error-text">Có {{ d.lowStockCount }} sản phẩm sắp hết hàng (tồn &lt; 10).</p>
      }
      <h2>Sản phẩm bán chạy</h2>
      @for (t of d.topProducts; track t.productId) {
        <div class="toolbar-row">
          <span>{{ t.name }} × {{ t.quantity }}</span>
          <span class="spacer"></span>
          <span class="price">{{ t.revenue | vnd }}</span>
        </div>
      } @empty {
        <p class="muted">Chưa có dữ liệu bán hàng.</p>
      }
      <p><a routerLink="/admin/orders">Xem đơn hàng gần đây →</a></p>
    }
  `,
})
export class AdminDashboardComponent {
  private readonly dashboard = inject(DashboardService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly data = signal<DashboardOverview | null>(null);

  constructor() {
    this.dashboard.overview().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error?.message ?? 'Không tải được số liệu.');
        this.loading.set(false);
      },
    });
  }
}
