import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { VndPipe } from '../pipes/vnd.pipe';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, RouterLink, VndPipe],
  template: `
    <mat-card>
      <a [routerLink]="['/products', product().slug]">
        <img
          mat-card-image
          [src]="product().image || product().images[0] || 'https://via.placeholder.com/300x200?text=No+Image'"
          [alt]="product().name"
          loading="lazy"
        />
      </a>
      <mat-card-content>
        <a [routerLink]="['/products', product().slug]" class="card-title">{{ product().name }}</a>
        <p class="card-price">
          <span class="price">{{ product().price | vnd }}</span>
          @if (product().compareAtPrice) {
            <span class="price-old">{{ product().compareAtPrice | vnd }}</span>
            <span class="badge-sale">-{{ discount() }}%</span>
          }
        </p>
        <p class="muted card-stock">
          @if (product().stock > 0) {
            Còn {{ product().stock }} sản phẩm
          } @else {
            Hết hàng
          }
        </p>
      </mat-card-content>
      <mat-card-actions>
        <button mat-raised-button color="primary" [disabled]="product().stock <= 0" (click)="add.emit(product())">
          Thêm vào giỏ
        </button>
      </mat-card-actions>
    </mat-card>
  `,
  styles: [
    `
      mat-card {
        height: 100%;
        display: flex;
        flex-direction: column;
      }
      img {
        height: 180px;
        object-fit: cover;
        cursor: pointer;
      }
      mat-card-content {
        flex: 1;
      }
      .card-title {
        font-weight: 500;
        text-decoration: none;
        color: inherit;
        display: block;
        margin: 8px 0;
      }
      .card-price {
        margin: 4px 0;
      }
      .card-stock {
        font-size: 13px;
      }
    `,
  ],
})
export class ProductCardComponent {
  product = input.required<Product>();
  add = output<Product>();

  discount(): number {
    const p = this.product();
    if (!p.compareAtPrice || p.compareAtPrice <= p.price) return 0;
    return Math.round((1 - p.price / p.compareAtPrice) * 100);
  }
}
