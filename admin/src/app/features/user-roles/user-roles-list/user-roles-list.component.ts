import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { RoleRef, UserRoleRow, UserRolesApiService } from '../user-roles.service';

@Component({
  selector: 'app-user-roles-list',
  standalone: true,
  providers: [UserRolesApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    LoadingComponent,
    EmptyStateComponent,
  ],
  templateUrl: './user-roles-list.component.html',
  styleUrl: './user-roles-list.component.scss',
})
export class UserRolesListComponent {
  private readonly matrix = inject(UserRolesApiService);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly rows = signal<UserRoleRow[]>([]);
  readonly roles = signal<RoleRef[]>([]);
  readonly columns = ['user', 'current', 'assign'];
  readonly search = signal('');
  readonly hasFilter = computed(() => this.search().trim() !== '');
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(), 350);
  }

  clearFilters(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.search.set('');
    this.load();
  }

  assign(row: UserRoleRow, role: string): void {
    this.matrix.setRoles(row.id, [role]).subscribe({
      next: () => {
        this.snack.open(`Assigned ${role} to ${row.email}.`, 'Close', { duration: 3000 });
        this.load();
      },
      error: (err) => this.snack.open(err?.error?.error?.message ?? 'Failed to assign role.', 'Close', { duration: 3000 }),
    });
  }

  load(): void {
    this.loading.set(true);
    this.matrix.loadMatrix(this.search().trim() || undefined).subscribe({
      next: (m) => {
        this.rows.set(m.rows);
        this.roles.set(m.roles);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
