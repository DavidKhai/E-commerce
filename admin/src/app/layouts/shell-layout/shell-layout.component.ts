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
import { AuthService } from '../../core/services/auth.service';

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
      { path: '/promos', label: 'Promos', icon: 'discount' },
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
      { path: '/settings', label: 'Settings', icon: 'settings', adminOnly: true },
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
  templateUrl: './shell-layout.component.html',
  styleUrl: './shell-layout.component.scss',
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
