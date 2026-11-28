import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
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
  template: `
    <div class="page-head">
      <div>
        <h1 class="page-title">Dashboard</h1>
        <p class="page-subtitle">Store performance at a glance</p>
      </div>
      <a mat-flat-button color="primary" routerLink="/orders">
        <mat-icon aria-hidden="true">receipt_long</mat-icon>
        View orders
      </a>
    </div>
    @if (loading()) {
      <app-loading message="Loading statistics..." />
    } @else if (error()) {
      <app-empty-state icon="error" [message]="error()!" />
    } @else if (data(); as d) {
      <div class="phil-grid">
        <mat-card class="analytics">
          <div class="card-title-row">
            <h2>Sales Analytics</h2>
          </div>
          <div class="kpi-row">
            <div class="kpi">
              <span class="kpi-label">Revenue</span>
              <strong class="kpi-value">{{ d.revenue | vnd }}</strong>
            </div>
            <div class="kpi">
              <span class="kpi-label">Orders</span>
              <strong class="kpi-value">{{ d.ordersCount }}</strong>
            </div>
            <div class="kpi">
              <span class="kpi-label">Products</span>
              <strong class="kpi-value">{{ d.productsCount }}</strong>
            </div>
          </div>
          @if (d.topProducts.length > 0) {
            <svg
              class="area-chart"
              viewBox="0 0 600 220"
              preserveAspectRatio="none"
              role="img"
              [attr.aria-label]="'Revenue by top product: ' + topSummary(d)"
            >
              <polygon [attr.points]="areaPoints(d)" class="area-fill" />
              <polyline [attr.points]="linePoints(d)" class="area-line" />
              @for (pt of areaDots(d); track $index) {
                <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="3.5" class="area-dot" />
              }
            </svg>
            <div class="axis-labels" aria-hidden="true">
              @for (p of d.topProducts.slice(0, 6); track $index) {
                <span [title]="p.name">{{ p.name }}</span>
              }
            </div>
          } @else {
            <p class="muted">No sales data yet.</p>
          }
        </mat-card>

        <mat-card class="top5">
          <h2>Top 5 Products</h2>
          @if (d.topProducts.length > 0) {
            <div class="donut-row">
              <div
                class="donut"
                role="img"
                [attr.aria-label]="'Top products by quantity: ' + topSummary(d)"
                [style.background]="donutBackground(topQtys(d))"
              >
                <div class="donut-hole"></div>
              </div>
              <ul class="legend">
                @for (p of d.topProducts.slice(0, 5); track $index) {
                  <li>
                    <span class="dot" [style.background]="palette($index)"></span>
                    <span class="legend-name" [title]="p.name">{{ p.name }}</span>
                    <span class="legend-val">{{ topPct(d, p.quantity) }}%</span>
                  </li>
                }
              </ul>
            </div>
          } @else {
            <p class="muted">No sales yet.</p>
          }
        </mat-card>

        <mat-card class="earnings">
          <h2>Earnings By Item Type</h2>
          @if (d.topProducts.length > 0) {
            <div class="donut-row">
              <div
                class="pie"
                role="img"
                [attr.aria-label]="'Revenue share by product: ' + revenueSummary(d)"
                [style.background]="donutBackground(topRevenues(d))"
              ></div>
              <ul class="legend">
                @for (p of d.topProducts.slice(0, 5); track $index) {
                  <li>
                    <span class="dot" [style.background]="palette($index)"></span>
                    <span class="legend-name" [title]="p.name">{{ p.name }}</span>
                    <span class="legend-val">{{ p.revenue | vnd }}</span>
                  </li>
                }
              </ul>
            </div>
          } @else {
            <p class="muted">No sales yet.</p>
          }
        </mat-card>

        <div class="mini-col">
          <mat-card class="mini">
            <div>
              <div class="mini-value">{{ d.ordersCount }}</div>
              <div class="mini-label">ORDERS</div>
            </div>
            @if (d.ordersByStatus.length > 0) {
              <svg
                class="spark"
                viewBox="0 0 120 44"
                preserveAspectRatio="none"
                role="img"
                [attr.aria-label]="'Orders by status: ' + statusSummary(d)"
              >
                <polyline [attr.points]="sparkPoints(statusCounts(d), 120, 44)" class="spark-line yellow" />
              </svg>
            }
          </mat-card>
          <mat-card class="mini">
            <div>
              <div class="mini-value">{{ unitsSold(d) }}</div>
              <div class="mini-label">UNITS SOLD</div>
            </div>
            @if (d.topProducts.length > 0) {
              <svg
                class="spark bars-spark"
                viewBox="0 0 120 44"
                preserveAspectRatio="none"
                role="img"
                [attr.aria-label]="'Units per top product: ' + topSummary(d)"
              >
                @for (b of sparkBars(topQtys(d).slice(0, 6), 120, 44); track $index) {
                  <rect
                    [attr.x]="b.x"
                    [attr.y]="b.y"
                    [attr.width]="b.w"
                    [attr.height]="b.h"
                    rx="2"
                    class="spark-bar"
                  />
                }
              </svg>
            }
          </mat-card>
        </div>

        <mat-card class="conversion">
          <h2>Stock Coverage</h2>
          <div class="ring-row">
            <div
              class="ring"
              role="img"
              [attr.aria-label]="stockHealth(d) + ' percent of products in good stock'"
              [style.--p]="stockHealth(d)"
            >
              <div class="ring-center">
                <strong>{{ stockHealth(d) }}%</strong>
              </div>
            </div>
            <div class="ring-side">
              <div class="ring-stat">
                <span class="muted">Low stock</span>
                <strong>{{ d.lowStockCount }}</strong>
              </div>
              <div class="ring-stat">
                <span class="muted">Customers</span>
                <strong>{{ d.usersCount }}</strong>
              </div>
            </div>
          </div>
        </mat-card>

        <mat-card class="status-list-card">
          <div class="card-title-row">
            <h2>Orders by Status</h2>
            <a mat-stroked-button routerLink="/orders">All orders</a>
          </div>
          @if (d.ordersByStatus.length > 0) {
            <ul class="status-list">
              @for (s of d.ordersByStatus; track s.status) {
                <li>
                  <span class="legend-item">
                    <span class="dot" [style.background]="palette($index % 6)"></span>{{ s.status }}
                  </span>
                  <span class="status-bar" aria-hidden="true">
                    <span class="status-fill" [style.width.%]="statusPct(d, s.count)"></span>
                  </span>
                  <span class="status-val">{{ s.count }} · {{ statusPct(d, s.count) }}%</span>
                </li>
              }
            </ul>
          } @else {
            <p class="muted">No orders yet.</p>
          }
        </mat-card>
      </div>
    }
  `,
  styles: [
    `
      .phil-grid {
        display: grid;
        grid-template-columns: repeat(12, minmax(0, 1fr));
        gap: 16px;
      }
      .analytics {
        grid-column: span 8;
      }
      .top5 {
        grid-column: span 4;
      }
      .earnings {
        grid-column: span 4;
      }
      .mini-col {
        grid-column: span 4;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .conversion {
        grid-column: span 4;
      }
      .status-list-card {
        grid-column: span 12;
      }
      .analytics,
      .top5,
      .earnings,
      .conversion,
      .status-list-card {
        padding: 20px;
        margin-bottom: 0;
      }
      .card-title-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 700;
        letter-spacing: -0.01em;
      }
      .kpi-row {
        display: flex;
        gap: 40px;
        flex-wrap: wrap;
        margin: 4px 0 8px;
      }
      .kpi {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .kpi-label {
        font-size: 13px;
        color: var(--admin-muted);
      }
      .kpi-value {
        font-size: 20px;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.01em;
      }
      .area-chart {
        width: 100%;
        height: 220px;
        display: block;
      }
      .area-fill {
        fill: rgba(45, 212, 191, 0.35);
        stroke: none;
      }
      .area-line {
        fill: none;
        stroke: #14b8a6;
        stroke-width: 2;
        stroke-linejoin: round;
        stroke-linecap: round;
      }
      .area-dot {
        fill: #fff;
        stroke: #14b8a6;
        stroke-width: 2;
      }
      .axis-labels {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        margin-top: 6px;
        font-size: 11px;
        color: var(--admin-muted);
      }
      .axis-labels span {
        flex: 1;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .donut-row {
        display: flex;
        align-items: center;
        gap: 20px;
        margin-top: 12px;
        flex-wrap: wrap;
      }
      .donut {
        width: 150px;
        height: 150px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
      }
      .donut-hole {
        width: 92px;
        height: 92px;
        border-radius: 50%;
        background: var(--admin-surface);
      }
      .pie {
        width: 150px;
        height: 150px;
        border-radius: 50%;
        flex: none;
      }
      .legend {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 13px;
        min-width: 0;
        flex: 1;
      }
      .legend li {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .legend-name {
        flex: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .legend-val {
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex: none;
      }
      .mini {
        padding: 18px 20px;
        margin-bottom: 0;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex: 1;
      }
      .mini-value {
        font-size: 26px;
        font-weight: 800;
        letter-spacing: -0.02em;
        font-variant-numeric: tabular-nums;
      }
      .mini-label {
        font-size: 11px;
        letter-spacing: 0.06em;
        color: var(--admin-muted);
        margin-top: 2px;
      }
      .spark {
        width: 120px;
        height: 44px;
        flex: none;
      }
      .spark-line {
        fill: none;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .spark-line.yellow {
        stroke: #eab308;
      }
      .spark-bar {
        fill: #93c5fd;
      }
      .ring-row {
        display: flex;
        align-items: center;
        gap: 20px;
        margin-top: 12px;
      }
      .ring {
        --p: 0;
        width: 140px;
        height: 140px;
        border-radius: 50%;
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        background: conic-gradient(#2ebd85 calc(var(--p) * 1%), #e8edf3 0);
      }
      .ring-center {
        width: 96px;
        height: 96px;
        border-radius: 50%;
        background: var(--admin-surface);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .ring-center strong {
        font-size: 24px;
        letter-spacing: -0.02em;
      }
      .ring-side {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ring-stat {
        display: flex;
        flex-direction: column;
      }
      .ring-stat strong {
        font-size: 18px;
        font-variant-numeric: tabular-nums;
      }
      .status-list {
        list-style: none;
        margin: 12px 0 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 10px 24px;
      }
      .status-list li {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-rows: auto auto;
        gap: 4px 12px;
        font-size: 13px;
      }
      .legend-item {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;
      }
      .status-bar {
        grid-column: 1 / -1;
        height: 8px;
        border-radius: 999px;
        background: var(--admin-surface-2);
        border: 1px solid var(--admin-border);
        overflow: hidden;
      }
      .status-fill {
        display: block;
        height: 100%;
        background: #2ebd85;
        border-radius: 999px;
      }
      .status-val {
        font-variant-numeric: tabular-nums;
        color: var(--admin-muted);
      }
      @media (max-width: 1100px) {
        .analytics,
        .top5,
        .earnings,
        .mini-col,
        .conversion {
          grid-column: span 12;
        }
        .mini-col {
          flex-direction: row;
        }
        .mini-col .mini {
          flex: 1;
        }
      }
      @media (max-width: 600px) {
        .mini-col {
          flex-direction: column;
        }
        .kpi-row {
          gap: 20px;
        }
      }
    `,
  ],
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
