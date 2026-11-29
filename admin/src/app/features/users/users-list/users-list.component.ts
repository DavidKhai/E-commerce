import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AdminUser, UsersApiService } from '../users.service';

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
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.scss',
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
