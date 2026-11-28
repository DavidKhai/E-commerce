import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatButtonModule,
  ],
  template: `
    <mat-toolbar color="primary">
      <span>Quản trị</span>
      <span class="spacer"></span>
      <a mat-button routerLink="/">Về trang bán hàng</a>
      <button mat-button (click)="logout()">Đăng xuất</button>
    </mat-toolbar>
    <mat-sidenav-container class="admin-shell">
      <mat-sidenav mode="side" opened>
        <mat-nav-list>
          <a mat-list-item routerLink="/admin/dashboard" routerLinkActive="active">Tổng quan</a>
          <a mat-list-item routerLink="/admin/products" routerLinkActive="active">Sản phẩm</a>
          <a mat-list-item routerLink="/admin/categories" routerLinkActive="active">Danh mục</a>
          <a mat-list-item routerLink="/admin/orders" routerLinkActive="active">Đơn hàng</a>
          @if (auth.role() === 'ADMIN') {
            <a mat-list-item routerLink="/admin/users" routerLinkActive="active">Người dùng</a>
          }
        </mat-nav-list>
      </mat-sidenav>
      <mat-sidenav-content>
        <main class="container"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [
    `
      .admin-shell {
        height: calc(100vh - 64px);
      }
      .active {
        background: rgba(0, 0, 0, 0.08);
      }
    `,
  ],
})
export class AdminLayoutComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigate(['/']));
  }
}
