import { Component, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LangLinkPipe } from '../pipes/lang-link.pipe';
import { VndPipe } from '../pipes/vnd.pipe';

@Component({
  selector: 'app-product-image-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, TranslatePipe],
  template: `
    <div class="viewer">
      <img [src]="data.src" [alt]="data.alt" />
      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>{{ 'Close' | t }}</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [
    `
      .viewer img {
        display: block;
        width: 100%;
        max-height: 70vh;
        object-fit: contain;
        border-radius: 8px;
        background: #ffffff;
      }
    `,
  ],
})
export class ProductImageDialogComponent {
  readonly data = inject<{ src: string; alt: string }>(MAT_DIALOG_DATA);
}

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatDialogModule, RouterLink, VndPipe, TranslatePipe, LangLinkPipe],
  template: `
    <mat-card>
      <button
        type="button"
        class="img-btn"
        (click)="viewImage()"
        [attr.aria-label]="('View larger image of' | t) + ' ' + product().name"
      >
        <img
          [src]="product().image || product().images[0] || 'https://via.placeholder.com/300x200?text=No+Image'"
          [alt]="product().name"
          loading="lazy"
        />
      </button>
      <mat-card-content>
        <a [routerLink]="['/products', product().slug] | lang" class="card-title">{{ product().name }}</a>
        <p class="card-price">
          <span class="price">{{ product().price | vnd }}</span>
          @if (product().compareAtPrice) {
            <span class="price-old">{{ product().compareAtPrice | vnd }}</span>
            <span class="badge-sale">-{{ discount() }}%</span>
          }
        </p>
        <p class="muted card-stock">
          @if (product().stock > 0) {
            <span class="in-stock">{{ product().stock }} {{ 'in stock' | t }}</span>
          } @else {
            <span class="out-stock">{{ 'Out of stock' | t }}</span>
          }
        </p>
      </mat-card-content>
      <mat-card-actions class="card-actions">
        <button
          mat-raised-button
          color="primary"
          [disabled]="product().stock <= 0"
          (click)="add.emit(product())"
        >
          {{ 'Add to cart' | t }}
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
        transition: box-shadow 0.2s ease, transform 0.2s ease;
      }
      mat-card:hover {
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08), 0 12px 28px rgba(0, 0, 0, 0.1) !important;
        transform: translateY(-2px);
      }
      .img-btn {
        display: block;
        width: 100%;
        padding: 0;
        border: none;
        background: none;
        cursor: zoom-in;
      }
      img {
        display: block;
        width: 100%;
        height: 220px;
        object-fit: cover;
        border-radius: 12px 12px 0 0;
      }
      .card-actions {
        display: flex;
        padding: 0 16px 16px;
      }
      .card-actions button {
        flex: 1;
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
      .card-title:hover {
        text-decoration: underline;
      }
      .card-price {
        margin: 4px 0;
      }
      .card-stock {
        font-size: 13px;
      }
      .in-stock {
        color: var(--color-success);
      }
      .out-stock {
        color: var(--color-danger);
        font-weight: 600;
      }
    `,
  ],
})
export class ProductCardComponent {
  product = input.required<Product>();
  add = output<Product>();
  private readonly dialog = inject(MatDialog);

  viewImage(): void {
    const p = this.product();
    this.dialog.open(ProductImageDialogComponent, {
      data: {
        src: p.image || p.images[0] || 'https://via.placeholder.com/800x600?text=No+Image',
        alt: p.name,
      },
      width: '640px',
      maxWidth: 'calc(100vw - 32px)',
      autoFocus: 'dialog',
    });
  }

  discount(): number {
    const p = this.product();
    if (!p.compareAtPrice || p.compareAtPrice <= p.price) return 0;
    return Math.round((1 - p.price / p.compareAtPrice) * 100);
  }
}
