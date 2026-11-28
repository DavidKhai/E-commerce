import { Component, effect, inject } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatToolbarModule, MatButtonModule, MatIconModule, MatBadgeModule, MatMenuModule, RouterLink],
  template: `
    <mat-toolbar color="primary">
      <a mat-button routerLink="/home" class="brand">E-Commerce</a>
      <a mat-button routerLink="/products">Sản phẩm</a>
      <a mat-button routerLink="/orders">Đơn hàng</a>
      <span class="spacer"></span>
      <button mat-icon-button routerLink="/cart" aria-label="Giỏ hàng">
        <mat-icon [matBadge]="cart.itemCount()" matBadgeColor="accent">shopping_cart</mat-icon>
      </button>
      @if (auth.isLoggedIn()) {
        <button mat-button [matMenuTriggerFor]="menu">{{ auth.currentUser()?.name }}</button>
        <mat-menu #menu="matMenu">
          <button mat-menu-item routerLink="/profile">Tài khoản</button>
          @if (auth.isAdmin()) {
            <button mat-menu-item routerLink="/admin">Quản trị</button>
          }
          <button mat-menu-item (click)="logout()">Đăng xuất</button>
        </mat-menu>
      } @else {
        <a mat-button routerLink="/auth/login">Đăng nhập</a>
        <a mat-button routerLink="/auth/register">Đăng ký</a>
      }
    </mat-toolbar>
  `,
  styles: [
    `
      .brand {
        font-size: 18px;
        font-weight: 700;
      }
    `,
  ],
})
export class HeaderComponent {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn()) {
        this.cart.load().subscribe({ error: () => undefined });
      }
    });
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.cart.clearLocal();
      void this.router.navigate(['/']);
    });
  }
}
