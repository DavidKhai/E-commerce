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
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AdminRole, RolesApiService } from '../roles.service';

@Component({
  selector: 'app-role-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './role-dialog.component.html',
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
  templateUrl: './roles-list.component.html',
  styleUrl: './roles-list.component.scss',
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
