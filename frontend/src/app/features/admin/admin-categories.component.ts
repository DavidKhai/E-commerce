import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { Category } from '../../core/models/category.model';
import { CategoryService } from '../../core/services/category.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    LoadingComponent,
    EmptyStateComponent,
  ],
  template: `
    <h1 class="page-title">Quản lý danh mục</h1>
    <mat-card>
      <mat-card-title>Thêm danh mục</mat-card-title>
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="create()" class="toolbar-row">
          <mat-form-field appearance="outline">
            <mat-label>Tên danh mục</mat-label>
            <input matInput formControlName="name" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Mô tả</mat-label>
            <input matInput formControlName="description" />
          </mat-form-field>
          <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid">Thêm</button>
        </form>
      </mat-card-content>
    </mat-card>
    @if (loading()) {
      <app-loading message="Đang tải danh mục..." />
    } @else if (items().length === 0) {
      <app-empty-state message="Chưa có danh mục nào." />
    } @else {
      <mat-card>
        <table mat-table [dataSource]="items()">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Tên</th>
            <td mat-cell *matCellDef="let c">{{ c.name }}</td>
          </ng-container>
          <ng-container matColumnDef="slug">
            <th mat-header-cell *matHeaderCellDef>Slug</th>
            <td mat-cell *matCellDef="let c">{{ c.slug }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Trạng thái</th>
            <td mat-cell *matCellDef="let c">{{ c.status ? 'Hiện' : 'Ẩn' }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let c">
              <button mat-button (click)="toggle(c)">{{ c.status ? 'Ẩn' : 'Hiện' }}</button>
              <button mat-button color="warn" (click)="remove(c)">Xóa</button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      </mat-card>
    }
  `,
})
export class AdminCategoriesComponent {
  private readonly categories = inject(CategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly items = signal<Category[]>([]);
  readonly columns = ['name', 'slug', 'status', 'actions'];

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
  });

  constructor() {
    this.load();
  }

  create(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.categories.create({ name: v.name, description: v.description || undefined }).subscribe({
      next: () => {
        this.form.reset();
        this.load();
      },
      error: (err) => this.snack.open(err?.error?.error?.message ?? 'Thêm thất bại.', 'Đóng', { duration: 3000 }),
    });
  }

  toggle(c: Category): void {
    this.categories.update(c.id, { status: !c.status }).subscribe({
      next: () => this.load(),
      error: (err) => this.snack.open(err?.error?.error?.message ?? 'Cập nhật thất bại.', 'Đóng', { duration: 3000 }),
    });
  }

  remove(c: Category): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Xóa danh mục', message: `Xóa danh mục "${c.name}"? Chỉ xóa được khi không còn sản phẩm.` },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.categories.remove(c.id).subscribe({
          next: () => this.load(),
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Xóa thất bại.', 'Đóng', { duration: 3000 }),
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    this.categories.list().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
