import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading.component';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    LoadingComponent,
    EmptyStateComponent,
  ],
  template: `
    <h1 class="page-title">Quản lý người dùng</h1>
    <div class="toolbar-row">
      <mat-form-field appearance="outline">
        <mat-label>Tìm kiếm</mat-label>
        <input matInput [(ngModel)]="search" (keyup.enter)="load()" placeholder="Email hoặc tên..." />
      </mat-form-field>
      <button mat-raised-button color="primary" (click)="load()">Tìm</button>
    </div>
    @if (loading()) {
      <app-loading message="Đang tải người dùng..." />
    } @else if (items().length === 0) {
      <app-empty-state message="Không tìm thấy người dùng." />
    } @else {
      <mat-card>
        <table mat-table [dataSource]="items()">
          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef>Email</th>
            <td mat-cell *matCellDef="let u">{{ u.email }}</td>
          </ng-container>
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Tên</th>
            <td mat-cell *matCellDef="let u">{{ u.name }}</td>
          </ng-container>
          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef>Quyền</th>
            <td mat-cell *matCellDef="let u">
              <mat-select [value]="u.role" (selectionChange)="setRole(u, $event.value)">
                <mat-option value="CUSTOMER">CUSTOMER</mat-option>
                <mat-option value="STAFF">STAFF</mat-option>
                <mat-option value="ADMIN">ADMIN</mat-option>
              </mat-select>
            </td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Trạng thái</th>
            <td mat-cell *matCellDef="let u">{{ u.status === 'LOCKED' ? 'Đã khóa' : 'Hoạt động' }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let u">
              <button mat-button color="warn" [disabled]="u.id === meId()" (click)="toggleLock(u)">
                {{ u.status === 'LOCKED' ? 'Mở khóa' : 'Khóa' }}
              </button>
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
export class AdminUsersComponent {
  private readonly users = inject(UserService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<User[]>([]);
  readonly total = signal(0);
  readonly meId = signal(this.auth.currentUser()?.id ?? '');
  readonly columns = ['email', 'name', 'role', 'status', 'actions'];
  search = '';
  page = 1;

  constructor() {
    this.load();
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  setRole(u: User, role: string): void {
    this.users.setRoles(u.id, [role]).subscribe({
      next: () => {
        this.snack.open(`Đã phân quyền ${role} cho ${u.email}.`, 'Đóng', { duration: 3000 });
        this.load();
      },
      error: (err) => {
        this.snack.open(err?.error?.error?.message ?? 'Phân quyền thất bại.', 'Đóng', { duration: 3000 });
        this.load();
      },
    });
  }

  toggleLock(u: User): void {
    const locked = u.status !== 'LOCKED';
    const apply = (ok: boolean) => {
      if (!ok) return;
      this.users.setLocked(u.id, locked).subscribe({
        next: () => this.load(),
        error: (err) => this.snack.open(err?.error?.error?.message ?? 'Cập nhật thất bại.', 'Đóng', { duration: 3000 }),
      });
    };
    if (locked) {
      this.dialog
        .open(ConfirmDialogComponent, {
          data: { title: 'Khóa tài khoản', message: `Khóa tài khoản ${u.email}? Phiên đăng nhập của họ sẽ bị thu hồi.` },
        })
        .afterClosed()
        .subscribe(apply);
    } else {
      apply(true);
    }
  }

  load(): void {
    this.loading.set(true);
    this.users.all({ page: this.page, limit: 10, search: this.search || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
