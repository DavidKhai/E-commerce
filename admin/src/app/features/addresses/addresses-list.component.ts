import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoadingComponent } from '../../shared/loading.component';
import { AddressesApiService, AdminAddress } from './addresses.service';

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
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/dashboard">Home</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">Addresses</span>
    </nav>
    <div class="page-head products-head">
      <h1 class="page-title">All Addresses</h1>
      <div class="head-actions">
        <div class="search-pill">
          <mat-icon aria-hidden="true">search</mat-icon>
          <input
            type="search"
            placeholder="Search name, phone, address..."
            aria-label="Search addresses"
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
      <app-loading message="Loading addresses..." />
    } @else if (items().length === 0) {
      <app-empty-state [message]="hasFilter() ? 'No addresses match the current filters.' : 'No addresses found.'" />
    } @else {
      <mat-card class="table-card">
        <div class="filter-bar">
          <span class="muted result-count">{{ total() }} addresses</span>
        </div>
        <div class="table-scroll">
          <table mat-table [dataSource]="items()">
            <ng-container matColumnDef="receiver">
              <th mat-header-cell *matHeaderCellDef>Receiver</th>
              <td mat-cell *matCellDef="let a">{{ a.receiverName }} — {{ a.phone }}</td>
            </ng-container>
            <ng-container matColumnDef="address">
              <th mat-header-cell *matHeaderCellDef>Address</th>
              <td mat-cell *matCellDef="let a">{{ a.address }}</td>
            </ng-container>
            <ng-container matColumnDef="user">
              <th mat-header-cell *matHeaderCellDef>Owner</th>
              <td mat-cell *matCellDef="let a">{{ a.user?.email }}</td>
            </ng-container>
            <ng-container matColumnDef="default">
              <th mat-header-cell *matHeaderCellDef>Default</th>
              <td mat-cell *matCellDef="let a">
                @if (a.isDefault) {
                  <span class="badge badge-info"><span class="dot" aria-hidden="true"></span>Default</span>
                } @else {
                  <span class="muted">—</span>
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
