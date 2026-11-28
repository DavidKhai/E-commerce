import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { RoleRef, UserRoleRow, UserRolesApiService } from './user-roles.service';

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
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">User roles</span>
    </nav>
    <div class="page-head products-head">
      <h1 class="page-title">All User Roles</h1>
      <div class="head-actions">
        <div class="search-pill">
          <mat-icon aria-hidden="true">search</mat-icon>
          <input
            type="search"
            placeholder="Search user..."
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
      <app-loading message="Loading matrix..." />
    } @else if (rows().length === 0) {
      <app-empty-state [message]="hasFilter() ? 'No users match the current filters.' : 'No users found.'" />
    } @else {
      <mat-card class="table-card">
        <div class="filter-bar">
          <span class="muted result-count">{{ roles().length }} roles · each user keeps one highest role</span>
        </div>
        <div class="table-scroll">
          <table mat-table [dataSource]="rows()">
            <ng-container matColumnDef="user">
              <th mat-header-cell *matHeaderCellDef>User</th>
              <td mat-cell *matCellDef="let r">{{ r.email }} ({{ r.name }})</td>
            </ng-container>
            <ng-container matColumnDef="current">
              <th mat-header-cell *matHeaderCellDef>Current role</th>
              <td mat-cell *matCellDef="let r">
                @for (role of r.roles; track role) {
                  <span class="badge badge-info"><span class="dot" aria-hidden="true"></span>{{ role }}</span>
                }
              </td>
            </ng-container>
            <ng-container matColumnDef="assign">
              <th mat-header-cell *matHeaderCellDef>Assign role</th>
              <td mat-cell *matCellDef="let r">
                <span class="fselect-wrap inline">
                  <select
                    class="fselect"
                    [value]="r.roles[0]"
                    (change)="assign(r, $any($event.target).value)"
                    [attr.aria-label]="'Assign role to ' + r.email"
                  >
                    @for (role of roles(); track role.id) {
                      <option [value]="role.name">{{ role.name }}</option>
                    }
                  </select>
                  <mat-icon aria-hidden="true">expand_more</mat-icon>
                </span>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
      </mat-card>
    }
  `,
  styles: [
    `
      .products-head {
        align-items: center;
      }
      .badge + .badge {
        margin-left: 6px;
      }
    `,
  ],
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
