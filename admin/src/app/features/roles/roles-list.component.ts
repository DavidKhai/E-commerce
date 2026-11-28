import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { AdminRole, RolesApiService } from './roles.service';

@Component({
  selector: 'app-role-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.role ? 'Edit role' : 'Add role' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-stack">
        <mat-form-field appearance="outline">
          <mat-label>Name (ADMIN | STAFF | CUSTOMER)</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <input matInput formControlName="description" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Cancel</button>
      <button mat-raised-button color="primary" [disabled]="form.invalid" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
})
export class RoleDialogComponent {
  readonly ref = inject<MatDialogRef<RoleDialogComponent, { id?: number; name: string; description?: string }>>(
    MatDialogRef,
  );
  readonly data = inject<{ role: AdminRole | null }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.group({
    name: [this.data.role?.name ?? '', Validators.required],
    description: [this.data.role?.description ?? ''],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({ id: this.data.role?.id, name: v.name ?? '', description: v.description || undefined });
  }
}

@Component({
  selector: 'app-roles-list',
  standalone: true,
  providers: [RolesApiService],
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
      <span aria-current="page">Roles</span>
    </nav>
    <div class="page-head products-head">
      <h1 class="page-title">All Roles</h1>
      <div class="head-actions">
        <button mat-flat-button color="primary" class="add-btn" (click)="openDialog(null)">
          <mat-icon aria-hidden="true">add</mat-icon>
          Add role
        </button>
      </div>
    </div>
    @if (loading()) {
      <app-loading message="Loading roles..." />
    } @else if (items().length === 0) {
      <app-empty-state message="No roles yet." />
    } @else {
      <mat-card class="table-card">
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let r"><strong>{{ r.name }}</strong></td>
            </ng-container>
            <ng-container matColumnDef="description">
              <th mat-header-cell *matHeaderCellDef>Description</th>
              <td mat-cell *matCellDef="let r">{{ r.description }}</td>
            </ng-container>
            <ng-container matColumnDef="users">
              <th mat-header-cell *matHeaderCellDef>Assigned</th>
              <td mat-cell *matCellDef="let r">{{ r._count?.users ?? 0 }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-head">Actions</th>
              <td mat-cell *matCellDef="let r" class="row-actions">
                <button mat-icon-button class="act-edit" (click)="openDialog(r)" [attr.aria-label]="'Edit ' + r.name">
                  <img src="images/edit.svg" alt="" aria-hidden="true" class="act-edit-img" />
                </button>
                <button mat-icon-button class="act-delete" (click)="remove(r)" [attr.aria-label]="'Delete ' + r.name">
                  <img src="images/delete.svg" alt="" aria-hidden="true" class="act-delete-img" />
                </button>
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
    `,
  ],
})
export class RolesListComponent {
  private readonly roles = inject(RolesApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminRole[]>([]);
  readonly columns = ['name', 'description', 'users', 'actions'];

  constructor() {
    this.load();
  }

  openDialog(r: AdminRole | null): void {
    this.dialog
      .open(RoleDialogComponent, { data: { role: r }, width: '480px' })
      .afterClosed()
      .subscribe((dto: { id?: number; name: string; description?: string } | undefined) => {
        if (!dto) return;
        const { id, ...body } = dto;
        const req = id ? this.roles.update(id, body) : this.roles.create(body);
        req.subscribe({
          next: () => {
            this.snack.open('Role saved.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Save failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  remove(r: AdminRole): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete role', message: `Delete role "${r.name}"? Only unused roles can be deleted.` },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.roles.remove(r.id).subscribe({
          next: () => this.load(),
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Delete failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    this.roles.list().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
