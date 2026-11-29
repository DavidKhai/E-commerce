import { Component, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Product } from '../../../core/models/product.model';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LangLinkPipe } from '../../pipes/lang-link.pipe';
import { VndPipe } from '../../pipes/vnd.pipe';

@Component({
  selector: 'app-product-image-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, TranslatePipe],
  templateUrl: './product-image-dialog.component.html',
  styleUrl: './product-image-dialog.component.scss',
})
export class ProductImageDialogComponent {
  readonly data = inject<{ src: string; alt: string }>(MAT_DIALOG_DATA);
}

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatDialogModule, RouterLink, VndPipe, TranslatePipe, LangLinkPipe],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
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
