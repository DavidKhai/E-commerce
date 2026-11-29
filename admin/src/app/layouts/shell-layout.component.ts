import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, ViewChild, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../core/services/auth.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  adminOnly?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [{ path: '/dashboard', label: 'Dashboard', icon: 'dashboard' }],
  },
  {
    title: 'Catalog',
    items: [
      { path: '/products', label: 'Products', icon: 'inventory_2' },
      { path: '/categories', label: 'Categories', icon: 'category' },
    ],
  },
  {
    title: 'Sales',
    items: [
      { path: '/orders', label: 'Orders', icon: 'receipt_long' },
      { path: '/order-items', label: 'Order items', icon: 'list_alt' },
      { path: '/payments', label: 'Payments', icon: 'payments' },
      { path: '/carts', label: 'Carts', icon: 'shopping_cart' },
      { path: '/cart-items', label: 'Cart items', icon: 'shopping_basket' },
      { path: '/addresses', label: 'Addresses', icon: 'location_on' },
    ],
  },
  {
    title: 'System',
    items: [
      { path: '/users', label: 'Users', icon: 'group', adminOnly: true },
      { path: '/roles', label: 'Roles', icon: 'admin_panel_settings', adminOnly: true },
      { path: '/user-roles', label: 'User roles', icon: 'manage_accounts', adminOnly: true },
      { path: '/refresh-tokens', label: 'Sessions', icon: 'vpn_key', adminOnly: true },
      { path: '/languages', label: 'Languages', icon: 'translate', adminOnly: true },
      { path: '/translations', label: 'Translations', icon: 'language', adminOnly: true },
    ],
  },
];

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <mat-sidenav-container class="admin-shell">
      <mat-sidenav #sidenav [mode]="isHandset() ? 'over' : 'side'" [opened]="!isHandset()">
        <div class="side-logo">
          <img src="images/Logo.png" alt="Clothing Store" class="side-logo-img" />
          <span class="side-name">Admin</span>
        </div>
        <mat-nav-list>
          @for (section of visibleSections(); track section.title) {
            <div class="nav-section">{{ section.title }}</div>
            @for (item of section.items; track item.path) {
              <a
                mat-list-item
                [routerLink]="item.path"
                routerLinkActive="active"
                (click)="closeOnHandset()"
              >
                <mat-icon matListItemIcon aria-hidden="true">{{ item.icon }}</mat-icon>
                <span matListItemTitle>{{ item.label }}</span>
              </a>
            }
          }
          @if (visibleSections().length === 0) {
            <p class="nav-empty">No menu matches “{{ query() }}”.</p>
          }
        </mat-nav-list>
      </mat-sidenav>
      <mat-sidenav-content>
        <mat-toolbar>
          <button mat-icon-button (click)="toggleNav()" aria-label="Toggle navigation menu">
            <mat-icon>menu</mat-icon>
          </button>
          <div class="top-search">
            <mat-icon aria-hidden="true">search</mat-icon>
            <input
              type="search"
              placeholder="Search menu..."
              aria-label="Search menu"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
            />
          </div>
          <span class="spacer"></span>
          <a mat-icon-button routerLink="/orders" aria-label="View orders">
            <mat-icon aria-hidden="true">notifications</mat-icon>
          </a>
          <span class="user-chip" title="{{ auth.currentUser()?.email }}">
            <span class="avatar" aria-hidden="true">{{ userInitial() }}</span>
            <span class="user-meta">
              <strong>{{ auth.currentUser()?.email }}</strong>
              <small>{{ auth.currentUser()?.role }}</small>
            </span>
          </span>
          <button mat-button (click)="logout()">
            <mat-icon aria-hidden="true">logout</mat-icon>
            Logout
          </button>
        </mat-toolbar>
        <main id="main-content" class="container" tabindex="-1"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [
    `
      .admin-shell {
        height: 100vh;
      }
      .side-logo {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 18px 20px 6px;
      }
      .side-logo-img {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        object-fit: cover;
        flex: none;
      }
      .side-name {
        color: #fff;
        font-weight: 750;
        font-size: 18px;
        letter-spacing: -0.01em;
      }
      .nav-empty {
        color: #7d8ea0;
        font-size: 13px;
        padding: 8px 20px;
        margin: 0;
      }
      .top-search {
        display: flex;
        align-items: center;
        gap: 8px;
        background: var(--admin-surface-2);
        border: 1px solid var(--admin-border);
        border-radius: 999px;
        padding: 0 16px;
        height: 40px;
        width: min(320px, 40vw);
        margin-left: 8px;
      }
      .top-search mat-icon {
        color: var(--admin-faint);
        font-size: 20px;
        width: 20px;
        height: 20px;
        flex: none;
      }
      .top-search input {
        border: none;
        outline: none;
        background: transparent;
        width: 100%;
        font: inherit;
        font-size: 14px;
        color: var(--admin-text);
      }
      .user-chip {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        margin: 0 4px 0 8px;
        padding: 4px 12px 4px 4px;
        max-width: 280px;
      }
      .avatar {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: #e6f6ef;
        color: var(--admin-accent-strong);
        font-weight: 700;
        flex: none;
      }
      .avatar::after {
        content: '';
        position: absolute;
        right: -1px;
        bottom: -1px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #2ebd85;
        border: 2px solid #fff;
      }
      .user-meta {
        display: flex;
        flex-direction: column;
        line-height: 1.25;
        min-width: 0;
      }
      .user-meta strong {
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 200px;
      }
      .user-meta small {
        color: var(--admin-muted);
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-size: 11px;
      }
      mat-toolbar {
        position: sticky;
        top: 0;
        z-index: 10;
      }
      .active {
        background: var(--admin-sidebar-active-bg);
        color: var(--admin-sidebar-active-fg);
      }
      .active mat-icon {
        color: #34d399;
      }
      @media (max-width: 900px) {
        .user-meta {
          display: none;
        }
        .user-chip {
          padding: 4px;
        }
        .top-search {
          width: 100%;
        }
      }
    `,
  ],
})
export class ShellLayoutComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  @ViewChild('sidenav') private readonly sidenav?: MatSidenav;

  readonly query = signal('');

  private readonly handset$ = inject(BreakpointObserver)
    .observe('(max-width: 900px)')
    .pipe(map((r) => r.matches));
  readonly isHandset = toSignal(this.handset$, { initialValue: false });

  visibleSections(): NavSection[] {
    const q = this.query().trim().toLowerCase();
    return NAV_SECTIONS.map((s) => ({
      ...s,
      items: s.items.filter(
        (i) =>
          (!i.adminOnly || this.auth.isAdmin()) &&
          (q === '' || i.label.toLowerCase().includes(q) || s.title.toLowerCase().includes(q)),
      ),
    })).filter((s) => s.items.length > 0);
  }

  userInitial(): string {
    const email = this.auth.currentUser()?.email ?? '?';
    return email.charAt(0).toUpperCase();
  }

  toggleNav(): void {
    void this.sidenav?.toggle();
  }

  closeOnHandset(): void {
    if (this.isHandset()) {
      void this.sidenav?.close();
    }
  }

  logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigate(['/auth/login']));
  }
}
