import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { AdminRefreshToken, RefreshTokensApiService } from './refresh-tokens.service';

@Component({
  selector: 'app-refresh-tokens-list',
  standalone: true,
  providers: [RefreshTokensApiService],
  imports: [
    RouterLink,
    DatePipe,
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
      <span aria-current="page">Sessions</span>
    </nav>
    <div class="page-head products-head">
      <div>
        <h1 class="page-title">All Sessions</h1>
        <p class="page-subtitle">{{ total() }} refresh tokens</p>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading sessions..." />
    } @else if (items().length === 0) {
      <app-empty-state message="No sessions found." />
    } @else {
      <mat-card class="table-card">
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="user">
              <th mat-header-cell *matHeaderCellDef>Owner</th>
              <td mat-cell *matCellDef="let t">{{ t.user?.email ?? t.userId.slice(0, 8) }}</td>
            </ng-container>
            <ng-container matColumnDef="created">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let t">{{ t.createdAt | date: 'short' }}</td>
            </ng-container>
            <ng-container matColumnDef="expires">
              <th mat-header-cell *matHeaderCellDef>Expires</th>
              <td mat-cell *matCellDef="let t">{{ t.expiresAt | date: 'short' }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let t">
                @if (t.revokedAt) {
                  <span class="badge badge-neutral"><span class="dot" aria-hidden="true"></span>Revoked</span>
                } @else {
                  <span class="badge badge-success"><span class="dot" aria-hidden="true"></span>Active</span>
                }
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
              <td mat-cell *matCellDef="let t" class="row-actions">
                @if (!t.revokedAt) {
                  <button
                    mat-icon-button
                    class="act-delete"
                    (click)="revoke(t)"
                    [attr.aria-label]="'Revoke session of ' + (t.user?.email ?? t.userId)"
                  >
                    <mat-icon aria-hidden="true">cancel</mat-icon>
                  </button>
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
export class RefreshTokensListComponent {
  private readonly tokens = inject(RefreshTokensApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminRefreshToken[]>([]);
  readonly total = signal(0);
  readonly columns = ['user', 'created', 'expires', 'status', 'actions'];
  page = 1;

  constructor() {
    this.load();
  }

  onPage(e: PageEvent): void {
    this.page = e.pageIndex + 1;
    this.load();
  }

  revoke(t: AdminRefreshToken): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Revoke session', message: `Revoke token of ${t.user?.email ?? t.userId}? That session will be logged out.` },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.tokens.revoke(t.id).subscribe({
          next: () => {
            this.snack.open('Revoked.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Revoke failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  load(): void {
    this.loading.set(true);
    this.tokens.list({ page: this.page, limit: 20 }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
