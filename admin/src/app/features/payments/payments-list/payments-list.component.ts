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
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { VndPipe } from '../../../shared/vnd.pipe';
import { AdminPayment, PaymentsApiService } from '../payments.service';

export interface MarkPaidResult {
  confirmed: boolean;
  code?: string;
}

@Component({
  selector: 'app-mark-paid-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './mark-paid-dialog.component.html',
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
  templateUrl: './payments-list.component.html',
  styleUrl: './payments-list.component.scss',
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
