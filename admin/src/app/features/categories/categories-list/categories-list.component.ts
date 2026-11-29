import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AdminCategory, CategoriesApiService } from '../categories.service';

@Component({
  selector: 'app-category-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule],
  templateUrl: './category-dialog.component.html',
  styleUrl: './category-dialog.component.scss',
})
export class CategoryDialogComponent {
  readonly ref = inject<MatDialogRef<CategoryDialogComponent, { id?: string; name: string; description?: string }>>(
    MatDialogRef,
  );
  readonly data = inject<{ category: AdminCategory | null }>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    name: [this.data.category?.name ?? '', Validators.required],
    description: [this.data.category?.description ?? ''],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({
      id: this.data.category?.id,
      name: v.name,
      description: v.description || undefined,
    });
  }
}

@Component({
  selector: 'app-categories-list',
  standalone: true,
  providers: [CategoriesApiService],
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDialogModule,
    MatIconModule,
    MatTableModule,
    MatSlideToggleModule,
    LoadingComponent,
    EmptyStateComponent,
  ],
  templateUrl: './categories-list.component.html',
  styleUrl: './categories-list.component.scss',
})
export class CategoriesListComponent {
  private readonly categories = inject(CategoriesApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly items = signal<AdminCategory[]>([]);
  readonly columns = ['name', 'slug', 'status', 'actions'];

  constructor() {
    this.load();
  }

  openDialog(c: AdminCategory | null): void {
    this.dialog
      .open(CategoryDialogComponent, { data: { category: c }, width: '480px' })
      .afterClosed()
      .subscribe((dto: { id?: string; name: string; description?: string } | undefined) => {
        if (!dto) return;
        const { id, ...body } = dto;
        const req = id ? this.categories.update(id, body) : this.categories.create(body);
        req.subscribe({
          next: () => {
            this.snack.open('Category saved.', 'Close', { duration: 3000 });
            this.load();
          },
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Save failed.', 'Close', { duration: 3000 }),
        });
      });
  }

  toggle(c: AdminCategory): void {
    this.categories.update(c.id, { status: !c.status }).subscribe({ next: () => this.load(), error: () => this.load() });
  }

  remove(c: AdminCategory): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete category', message: `Delete "${c.name}"? Only empty categories can be deleted.` },
      })
      .afterClosed()
      .subscribe((ok: boolean) => {
        if (!ok) return;
        this.categories.remove(c.id).subscribe({
          next: () => this.load(),
          error: (err) => this.snack.open(err?.error?.error?.message ?? 'Delete failed.', 'Close', { duration: 3000 }),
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
