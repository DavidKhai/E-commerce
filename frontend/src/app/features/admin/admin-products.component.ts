import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { Category } from '../../core/models/category.model';
import { CreateProductDto, Product } from '../../core/models/product.model';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

@Component({
  selector: 'app-product-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>{{ data.product ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-stack">
        <mat-form-field appearance="outline">
          <mat-label>Tên sản phẩm</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Danh mục</mat-label>
          <mat-select formControlName="categoryId">
            @for (c of data.categories; track c.id) {
              <mat-option [value]="c.id">{{ c.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Mô tả</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Giá gốc</mat-label>
          <input matInput type="number" formControlName="price" min="0" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Giá khuyến mãi (để trống nếu không giảm)</mat-label>
          <input matInput type="number" formControlName="salePrice" min="0" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>SKU</mat-label>
          <input matInput formControlName="sku" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>URL hình ảnh</mat-label>
          <input matInput formControlName="image" placeholder="https://..." />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Tồn kho</mat-label>
          <input matInput type="number" formControlName="stock" min="0" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Hủy</button>
      <button mat-raised-button color="primary" [disabled]="form.invalid" (click)="save()">Lưu</button>
    </mat-dialog-actions>
  `,
})
export class ProductDialogComponent {
  readonly ref = inject<MatDialogRef<ProductDialogComponent, CreateProductDto & { id?: string }>>(MatDialogRef);
  readonly data = inject<{ product: Product | null; categories: Category[] }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.group({
    name: [this.data.product?.name ?? '', Validators.required],
    categoryId: [this.data.product?.categoryId ?? '', Validators.required],
    description: [this.data.product?.description ?? ''],
    // price trong model FE = giá hiệu dụng; giá gốc nằm ở compareAtPrice khi có KM.
    price: [this.data.product?.compareAtPrice ?? this.data.product?.price ?? 0, [Validators.required, Validators.min(0)]],
    salePrice: [this.data.product?.compareAtPrice != null ? this.data.product?.price ?? null : null],
    sku: [this.data.product?.sku ?? ''],
    image: [this.data.product?.image ?? ''],
    stock: [this.data.product?.stock ?? 0, [Validators.required, Validators.min(0)]],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const price = v.price ?? 0;
    const rawSale = v.salePrice ?? undefined;
    const sale = rawSale && rawSale > 0 && rawSale < price ? rawSale : undefined;
    this.ref.close({
      id: this.data.product?.id,
      name: v.name ?? '',
      categoryId: v.categoryId ?? '',
      description: v.description || undefined,
      price,
      salePrice: sale,
      sku: v.sku || undefined,
      image: v.image || undefined,
      stock: v.stock ?? 0,
    });
  }
}

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
  ],
  template: `
    <div class="toolbar-row">
      <h1 class="page-title">Quản lý sản phẩm</h1>
      <span class="spacer"></span>
      <button mat-raised-button color="primary" (click)="openDialog(null)">Thêm sản phẩm</button>
    </div>
    @if (loading()) {
      <app-loading message="Đang tải sản phẩm..." />
    } @else if (items().length === 0) {
      <app-empty-state message="Chưa có sản phẩm nào." />
    } @else {
      <mat-card>
        <table mat-table [dataSource]="items()">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Tên</th>
            <td mat-cell *matCellDef="let p">{{ p.name }}</td>
          </ng-container>
          <ng-container matColumnDef="price">
            <th mat-header-cell *matHeaderCellDef>Giá</th>
            <td mat-cell *matCellDef="let p">{{ p.price | vnd }}</td>
          </ng-container>
          <ng-container matColumnDef="stock">
            <th mat-header-cell *matHeaderCellDef>Tồn kho</th>
            <td mat-cell *matCellDef="let p">{{ p.stock }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Trạng thái</th>
            <td mat-cell *matCellDef="let p">{{ p.isActive ? 'Đang bán' : 'Đã ẩn' }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let p">
              <button mat-button (click)="openDialog(p)">Sửa</button>
              <button mat-button color="warn" (click)="toggle(p)">{{ p.isActive ? 'Ẩn' : 'Hiện' }}</button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
        <mat-paginator [length]="total()" [pageSize]="10" (page)="onPage($event)" />
      </mat-card>
    }
  `,
})
export class AdminProductsComponent {
  private readonly products = inject(ProductService);
  private readonly categoriesApi = inject(CategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<Product[]>([]);
  readonly total = signal(0);
  readonly columns = ['name', 'price', 'stock', 'status', 'actions'];
  categories: Category[] = [];
  page = 1;

  constructor() {
    this.categoriesApi.list().subscribe({ next: (c) => (this.categories = c), error: () => undefined });
    this.load();
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  openDialog(p: Product | null): void {
    this.dialog
      .open(ProductDialogComponent, { data: { product: p, categories: this.categories }, width: '520px' })
      .afterClosed()
      .subscribe((dto: (CreateProductDto & { id?: string }) | undefined) => {
        if (!dto) return;
        const { id, ...body } = dto;
        const req = id ? this.products.update(id, body) : this.products.create(body as CreateProductDto);
        req.subscribe({
          next: () => {
            this.snack.open('Đã lưu sản phẩm.', 'Đóng', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Lưu thất bại.', 'Đóng', { duration: 3000 }),
        });
      });
  }

  toggle(p: Product): void {
    const apply = (ok: boolean) => {
      if (!ok) return;
      this.products.update(p.id, { isActive: !p.isActive }).subscribe({
        next: () => this.load(),
        error: (err) => this.snack.open(err?.error?.error?.message ?? 'Cập nhật thất bại.', 'Đóng', { duration: 3000 }),
      });
    };
    if (p.isActive) {
      this.dialog
        .open(ConfirmDialogComponent, {
          data: { title: 'Ẩn sản phẩm', message: `Ẩn "${p.name}" khỏi cửa hàng? Đơn đã bán được giữ nguyên.` },
        })
        .afterClosed()
        .subscribe(apply);
    } else {
      apply(true);
    }
  }

  private load(): void {
    this.loading.set(true);
    this.products.list({ page: this.page, limit: 10 }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
