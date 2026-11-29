import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { VndPipe } from '../../../shared/vnd.pipe';
import { AuthService } from '../../../core/services/auth.service';
import { Promo, PromosApiService, SavePromoDto } from '../promos.service';

function splitLocal(iso?: string | null): { date: Date | null; time: string } {
  if (!iso) return { date: null, time: '' };
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return { date: d, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}

function joinLocal(date: Date | null | undefined, time: string | null | undefined): string | undefined {
  if (!date) return undefined;
  const [h, m] = (time || '00:00').split(':').map((x) => Number(x) || 0);
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

@Component({
  selector: 'app-promo-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatDatepickerModule,
  ],
  templateUrl: './promo-dialog.component.html',
  styleUrl: './promo-dialog.component.scss',
})
export class PromoDialogComponent {
  readonly ref = inject<MatDialogRef<PromoDialogComponent, SavePromoDto & { id?: string }>>(MatDialogRef);
  readonly data = inject<{ promo: Promo | null; products: { id: string; name: string }[] }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.group({
    code: [{ value: this.data.promo?.code ?? '', disabled: !!this.data.promo }, [Validators.required, Validators.maxLength(30)]],
    type: [this.data.promo?.type ?? 'PERCENT', Validators.required],
    percent: [this.data.promo?.percent ?? 10],
    amount: [Number(this.data.promo?.amount ?? 50000)],
    maxDiscount: [this.data.promo?.maxDiscount != null ? Number(this.data.promo?.maxDiscount) : null],
    minOrderAmount: [Number(this.data.promo?.minOrderAmount ?? 0)],
    startsDate: [splitLocal(this.data.promo?.startsAt).date],
    startsTime: [splitLocal(this.data.promo?.startsAt).time],
    endsDate: [splitLocal(this.data.promo?.endsAt).date],
    endsTime: [splitLocal(this.data.promo?.endsAt).time],
    totalLimit: [this.data.promo?.totalLimit ?? null],
    perUserLimit: [this.data.promo?.perUserLimit ?? 1],
    active: [this.data.promo?.active ?? true],
    productIds: [this.data.promo?.productIds ?? []],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const type = (v.type ?? 'PERCENT') as 'PERCENT' | 'FIXED';
    const startsAt = joinLocal(v.startsDate, v.startsTime);
    const endsAt = joinLocal(v.endsDate, v.endsTime);
    this.ref.close({
      id: this.data.promo?.id,
      code: String(v.code ?? '').trim().toUpperCase(),
      type,
      ...(type === 'PERCENT' ? { percent: Number(v.percent) || 1 } : { amount: Number(v.amount) || 1 }),
      ...(v.maxDiscount != null ? { maxDiscount: Number(v.maxDiscount) } : {}),
      minOrderAmount: Number(v.minOrderAmount) || 0,
      ...(startsAt ? { startsAt } : {}),
      ...(endsAt ? { endsAt } : {}),
      ...(v.totalLimit ? { totalLimit: Number(v.totalLimit) } : {}),
      perUserLimit: Number(v.perUserLimit) || 1,
      active: !!v.active,
      productIds: (v.productIds ?? []) as string[],
    });
  }
}

@Component({
  selector: 'app-promos-list',
  standalone: true,
  providers: [PromosApiService],
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSlideToggleModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  templateUrl: './promos-list.component.html',
  styleUrl: './promos-list.component.scss',
})
export class PromosListComponent {
  private readonly promos = inject(PromosApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly items = signal<Promo[]>([]);
  readonly total = signal(0);
  readonly columns = ['code', 'type', 'value', 'minOrder', 'usage', 'validity', 'status', 'actions'];
  readonly search = signal('');
  readonly hasFilter = computed(() => this.search().trim() !== '');
  readonly products = signal<{ id: string; name: string }[]>([]);
  page = 1;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
    this.promos.listProducts({ limit: 100 }).subscribe({
      next: (res) => this.products.set(res.data),
      error: () => this.products.set([]),
    });
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page = 1;
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(), 350);
  }

  clearFilters(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.search.set('');
    this.page = 1;
    this.load();
  }

  valueText(p: Promo): string {
    if (p.type === 'PERCENT') {
      const cap = p.maxDiscount != null ? ` (tối đa ${Number(p.maxDiscount).toLocaleString('vi-VN')}đ)` : '';
      return `${p.percent ?? 0}%${cap}`;
    }
    return `${Number(p.amount ?? 0).toLocaleString('vi-VN')}đ`;
  }

  openDialog(p: Promo | null): void {
    this.dialog
      .open(PromoDialogComponent, { data: { promo: p, products: this.products() }, width: '640px' })
      .afterClosed()
      .subscribe((dto: (SavePromoDto & { id?: string }) | undefined) => {
        if (!dto) return;
        // Ma (code) la dinh danh bat bien: chi gui khi tao moi, khong gui khi sua
        // (backend forbidNonWhitelisted se 400 neu thua field).
        const { id, code, ...body } = dto;
        const req = id ? this.promos.update(id, body) : this.promos.create({ code, ...body });
        req.subscribe({
          next: () => {
            this.snack.open('Promo saved.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(this.errMsg(err), 'Close', { duration: 5000 }),
        });
      });
  }

  toggle(p: Promo): void {
    this.promos.update(p.id, { active: !p.active }).subscribe({
      next: () => this.load(),
      error: (err) => this.snack.open(this.errMsg(err), 'Close', { duration: 5000 }),
    });
  }

  /** Trich thong bao loi tu ca 2 dang response cua backend. */
  private errMsg(err: unknown): string {
    const e = (err as { error?: { error?: { message?: unknown }; message?: unknown } })?.error;
    const msg = e?.error?.message ?? e?.message ?? 'Save failed.';
    return Array.isArray(msg) ? String(msg[0] ?? 'Save failed.') : String(msg);
  }

  remove(p: Promo): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete promo', message: `Delete ${p.code}? This cannot be undone.`, confirmText: 'Delete' },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.promos.remove(p.id).subscribe({
          next: () => {
            this.snack.open('Promo deleted.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Delete failed (Admin only).', 'Close', { duration: 3000 }),
        });
      });
  }

  load(): void {
    this.loading.set(true);
    this.promos
      .list({ page: this.page, limit: 10, search: this.search().trim() || undefined })
      .subscribe({
        next: (res) => {
          this.items.set(res.data);
          this.total.set(res.meta.total);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
