import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { VndPipe } from '../../shared/vnd.pipe';
import { AdminPayment, PaymentsApiService } from './payments.service';

export interface MarkPaidResult {
  confirmed: boolean;
  code?: string;
}

@Component({
  selector: 'app-mark-paid-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>Confirm payment received</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-stack">
        <mat-form-field appearance="outline">
          <mat-label>Transaction code (optional, for BANKING reconciliation)</mat-label>
          <input matInput formControlName="transactionCode" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close({ confirmed: false })">Cancel</button>
      <button mat-raised-button color="primary" (click)="save()">Confirm PAID</button>
    </mat-dialog-actions>
  `,
})
export class MarkPaidDialogComponent {
  readonly ref = inject<MatDialogRef<MarkPaidDialogComponent, MarkPaidResult>>(MatDialogRef);
  readonly data = inject<{ orderId: string }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({ transactionCode: [''] });

  save(): void {
    const v = this.form.getRawValue().transactionCode.trim();
    this.ref.close({ confirmed: true, code: v || undefined });
  }
}

@Component({
  selector: 'app-payments-list',
  standalone: true,
  providers: [PaymentsApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Payments</span>
    </nav>
    <div class="page-head products-head">
      <div>
        <h1 class="page-title">All Payments</h1>
        <p class="page-subtitle">{{ total() }} payments</p>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading payments..." />
    } @else if (items().length === 0) {
      <app-empty-state [message]="hasFilter() ? 'No payments match the current filters.' : 'No payments found.'" />
    } @else {
      <mat-card class="table-card">
        <div class="filter-bar">
          <span class="fselect-wrap">
            <select
              class="fselect"
              aria-label="Filter by status"
              [value]="status()"
              (change)="onStatus($any($event.target).value)"
            >
              <option value="">All statuses</option>
              <option value="UNPAID">UNPAID</option>
              <option value="PAID">PAID</option>
              <option value="FAILED">FAILED</option>
              <option value="REFUNDED">REFUNDED</option>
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
              <td mat-cell *matCellDef="let p">#{{ p.order?.orderCode ?? p.orderId.slice(0, 8) }}</td>
            </ng-container>
            <ng-container matColumnDef="method">
              <th mat-header-cell *matHeaderCellDef>Method</th>
              <td mat-cell *matCellDef="let p">{{ p.method }}</td>
            </ng-container>
            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef>Amount</th>
              <td mat-cell *matCellDef="let p" class="price">{{ p.amount | vnd }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let p">
                <span class="badge badge-{{ statusTone(p.status) }}">
                  <span class="dot" aria-hidden="true"></span>{{ p.status }}
                </span>
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
              <td mat-cell *matCellDef="let p" class="row-actions">
                @if (p.status !== 'PAID') {
                  <button mat-flat-button color="primary" class="add-btn" (click)="markPaid(p)">Confirm PAID</button>
                }
              </td>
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
export class PaymentsListComponent {
  private readonly payments = inject(PaymentsApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminPayment[]>([]);
  readonly total = signal(0);
  readonly columns = ['order', 'method', 'amount', 'status', 'actions'];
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

  statusTone(status: string): string {
    switch (status) {
      case 'PAID':
        return 'success';
      case 'UNPAID':
        return 'warning';
      case 'FAILED':
        return 'danger';
      case 'REFUNDED':
        return 'info';
      default:
        return 'neutral';
    }
  }

  markPaid(p: AdminPayment): void {
    this.dialog
      .open(MarkPaidDialogComponent, { data: { orderId: p.orderId }, width: '440px' })
      .afterClosed()
      .subscribe((res: MarkPaidResult | undefined) => {
        if (!res?.confirmed) return;
        this.payments.markPaid(p.orderId, res.code).subscribe({
          next: () => {
            this.snack.open('Marked as PAID.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Update failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  load(): void {
    this.loading.set(true);
    this.payments.list({ page: this.page, limit: 20, status: this.status() || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
