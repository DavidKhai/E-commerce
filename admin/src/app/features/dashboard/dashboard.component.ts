import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/loading/loading.component';
import { VndPipe } from '../../shared/vnd.pipe';
import { DashboardApiService, DashboardOverview } from './dashboard.service';

/** Bảng màu biểu đồ theo mẫu Philbert (có chữ + số đi kèm, không truyền nghĩa bằng mỗi màu). */
const PALETTE = ['#f5c518', '#f4a6c1', '#5b9bd5', '#ed7d31', '#2ebd85', '#a5a5a5'];

/**
 * Dashboard theo layout mẫu Philbert: Sales Analytics + Top products + ring + pie + sparkline.
 * Mọi con số đều từ API thật (overview); biểu đồ là SVG/CSS thuần, không fake dữ liệu.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  providers: [DashboardApiService],
  imports: [RouterLink, MatCardModule, MatIconModule, MatButtonModule, LoadingComponent, EmptyStateComponent, VndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly dashboard = inject(DashboardApiService);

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
        this.error.set(err?.error?.error?.message ?? 'Failed to load statistics.');
        this.loading.set(false);
      },
    });
  }

  palette(i: number): string {
    return PALETTE[i % PALETTE.length];
  }

  statusTotal(d: DashboardOverview): number {
    return d.ordersByStatus.reduce((sum, s) => sum + s.count, 0);
  }

  statusCounts(d: DashboardOverview): number[] {
    return d.ordersByStatus.map((s) => s.count);
  }

  statusPct(d: DashboardOverview, count: number): number {
    const total = this.statusTotal(d);
    return total > 0 ? Math.round((count / total) * 100) : 0;
  }

  statusSummary(d: DashboardOverview): string {
    return d.ordersByStatus.map((s) => `${s.status}: ${s.count}`).join(', ');
  }

  topQtys(d: DashboardOverview): number[] {
    return d.topProducts.slice(0, 5).map((p) => p.quantity);
  }

  topRevenues(d: DashboardOverview): number[] {
    return d.topProducts.slice(0, 5).map((p) => p.revenue);
  }

  topPct(d: DashboardOverview, quantity: number): number {
    const max = Math.max(...this.topQtys(d), 1);
    return Math.max(4, Math.round((quantity / max) * 100));
  }

  topSummary(d: DashboardOverview): string {
    return d.topProducts.slice(0, 5).map((p) => `${p.name}: ${p.quantity}`).join(', ');
  }

  revenueSummary(d: DashboardOverview): string {
    return d.topProducts.slice(0, 5).map((p) => `${p.name}: ${p.revenue}`).join(', ');
  }

  unitsSold(d: DashboardOverview): number {
    return d.topProducts.reduce((sum, p) => sum + p.quantity, 0);
  }

  stockHealth(d: DashboardOverview): number {
    if (d.productsCount <= 0) return 0;
    return Math.round(((d.productsCount - d.lowStockCount) / d.productsCount) * 100);
  }

  /** Chuỗi conic-gradient cho donut/pie từ mảng giá trị thật. */
  donutBackground(values: number[]): string {
    const total = values.reduce((s, v) => s + v, 0);
    if (total <= 0) return '#e8edf3';
    let acc = 0;
    const stops = values.map((v, i) => {
      const start = (acc / total) * 100;
      acc += v;
      const end = (acc / total) * 100;
      return `${this.palette(i)} ${start}% ${end}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }

  /** Điểm polyline cho sparkline từ mảng giá trị thật. */
  sparkPoints(values: number[], w: number, h: number): string {
    if (values.length === 0) return '';
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const span = Math.max(max - min, 1);
    return values
      .map((v, i) => {
        const x = values.length === 1 ? w / 2 : (i / (values.length - 1)) * (w - 8) + 4;
        const y = h - 6 - ((v - min) / span) * (h - 14);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  /** Điểm đường area-chart doanh thu theo top product. */
  linePoints(d: DashboardOverview): string {
    return this.sparkPoints(
      d.topProducts.slice(0, 6).map((p) => p.revenue),
      600,
      220,
    );
  }

  areaPoints(d: DashboardOverview): string {
    const line = this.linePoints(d);
    return line ? `0,220 ${line} 600,220` : '';
  }

  areaDots(d: DashboardOverview): { x: number; y: number }[] {
    return this.linePoints(d)
      .split(' ')
      .filter(Boolean)
      .map((pt) => {
        const [x, y] = pt.split(',').map(Number);
        return { x, y };
      });
  }

  /** Cột bar cho sparkline dạng cột từ mảng giá trị thật. */
  sparkBars(
    values: number[],
    w: number,
    h: number,
  ): { x: number; y: number; w: number; h: number }[] {
    const max = Math.max(...values, 1);
    const slot = w / Math.max(values.length, 1);
    const bw = Math.max(slot * 0.5, 4);
    return values.map((v, i) => {
      const bh = Math.max(3, (v / max) * (h - 6));
      return { x: slot * i + (slot - bw) / 2, y: h - 3 - bh, w: bw, h: bh };
    });
  }
}
