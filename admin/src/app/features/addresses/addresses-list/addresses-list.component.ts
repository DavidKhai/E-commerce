import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/loading/loading.component';
import { AddressesApiService, AdminAddress } from '../addresses.service';

@Component({
  selector: 'app-addresses-list',
  standalone: true,
  providers: [AddressesApiService],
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
  templateUrl: './addresses-list.component.html',
  styleUrl: './addresses-list.component.scss',
})
export class AddressesListComponent {
  private readonly addresses = inject(AddressesApiService);

  readonly loading = signal(true);
  readonly items = signal<AdminAddress[]>([]);
  readonly total = signal(0);
  readonly columns = ['receiver', 'address', 'user', 'default'];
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

  load(): void {
    this.loading.set(true);
    this.addresses.all({ page: this.page, limit: 20, search: this.search().trim() || undefined }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
