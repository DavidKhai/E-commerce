import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { AdminUser, UsersApiService } from './users.service';

@Component({
  selector: 'app-users-list',
  standalone: true,
  providers: [UsersApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    LoadingComponent,
    EmptyStateComponent,
  ],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Users</span>
    </nav>
    <div class="page-head products-head">
      <h1 class="page-title">All Users</h1>
      <div class="head-actions">
        <div class="search-pill">
          <mat-icon aria-hidden="true">search</mat-icon>
          <input
            type="search"
            placeholder="Search by email or name..."
            aria-label="Search users"
            [value]="search()"
            (input)="onSearch($any($event.target).value)"
            (keyup.enter)="load()"
          />
        </div>
        @if (hasFilter()) {
          <button mat-button class="clear-btn" (click)="clearFilters()">
            Clear
            <mat-icon aria-hidden="true">cancel</mat-icon>
          </button>
        }
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading users..." />
    } @else if (items().length === 0) {
      <app-empty-state [message]="hasFilter() ? 'No users match the current filters.' : 'No users found.'" />
    } @else {
      <mat-card class="table-card">
        <div class="filter-bar">
          <span class="muted result-count">{{ total() }} users</span>
        </div>
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="email">
              <th mat-header-cell *matHeaderCellDef>Email</th>
              <td mat-cell *matCellDef="let u">{{ u.email }}</td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let u">{{ u.name }}</td>
            </ng-container>
            <ng-container matColumnDef="role">
              <th mat-header-cell *matHeaderCellDef>Role</th>
              <td mat-cell *matCellDef="let u">
                <span class="fselect-wrap inline">
                  <select
                    class="fselect"
                    [value]="u.role"
                    (change)="setRole(u, $any($event.target).value)"
                    [attr.aria-label]="'Change role of ' + u.email"
                  >
                    <option value="CUSTOMER">CUSTOMER</option>
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <mat-icon aria-hidden="true">expand_more</mat-icon>
                </span>
              </td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let u">
                @if (u.status === 'LOCKED') {
                  <span class="badge badge-danger"><span class="dot" aria-hidden="true"></span>Locked</span>
                } @else {
                  <span class="badge badge-success"><span class="dot" aria-hidden="true"></span>Active</span>
                }
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
              <td mat-cell *matCellDef="let u" class="row-actions">
                <button
                  mat-icon-button
                  class="act-edit"
                  (click)="toggleLock(u)"
                  [attr.aria-label]="(u.status === 'LOCKED' ? 'Unlock ' : 'Lock ') + u.email"
                >
                  <mat-icon aria-hidden="true">{{ u.status === 'LOCKED' ? 'lock_open' : 'lock' }}</mat-icon>
                </button>
                <button mat-icon-button class="act-delete" (click)="remove(u)" [attr.aria-label]="'Delete ' + u.email">
                  <img src="images/delete.svg" alt="" aria-hidden="true" class="act-delete-img" />
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageSize]="10" (page)="onPage($event)" />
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
export class UsersListComponent {
  private readonly users = inject(UsersApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminUser[]>([]);
  readonly total = signal(0);
  readonly columns = ['email', 'name', 'role', 'status', 'actions'];
  readonly search = signal('');
  readonly hasFilter = computed(() => this.search().trim() !== '');
  page = 1;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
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

  setRole(u: AdminUser, role: string): void {
    this.users.setRoles(u.id, [role]).subscribe({
      next: () => {
        this.snack.open(`Assigned ${role} to ${u.email}.`, 'Close', { duration: 3000 });
        this.load();
      },
      error: (err) => {
        this.snack.open(err?.error?.error?.message ?? 'Failed to assign role.', 'Close', { duration: 3000 });
        this.load();
      },
    });
  }

  toggleLock(u: AdminUser): void {
    const locked = u.status !== 'LOCKED';
    const apply = (ok: boolean) => {
      if (!ok) return;
      this.users.setLocked(u.id, locked).subscribe({ next: () => this.load(), error: () => this.load() });
    };
    if (locked) {
      this.dialog
        .open(ConfirmDialogComponent, {
          data: { title: 'Lock account', message: `Lock account ${u.email}?` },
        })
        .afterClosed()
        .subscribe(apply);
    } else {
      apply(true);
    }
  }

  remove(u: AdminUser): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete user', message: `Delete ${u.email}? This cannot be undone.` },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.users.remove(u.id).subscribe({
          next: () => this.load(),
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Delete failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  load(): void {
    this.loading.set(true);
    this.users.list({ page: this.page, limit: 10, search: this.search().trim() || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
