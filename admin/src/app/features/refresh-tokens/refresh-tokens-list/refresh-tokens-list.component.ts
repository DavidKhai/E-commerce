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
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AdminRefreshToken, RefreshTokensApiService } from '../refresh-tokens.service';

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
  templateUrl: './refresh-tokens-list.component.html',
  styleUrl: './refresh-tokens-list.component.scss',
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
