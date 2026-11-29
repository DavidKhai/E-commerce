import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product } from '../../../core/models/product.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { LoginPromptService } from '../../../shared/services/login-prompt.service';
import { ProductService } from '../../../core/services/product.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../../shared/pipes/lang-link.pipe';
import { I18nService } from '../../../core/services/i18n.service';
import { VndPipe } from '../../../shared/pipes/vnd.pipe';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    LoadingComponent,
    EmptyStateComponent,
    VndPipe,
    TranslatePipe,
    LangLinkPipe,
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
})
export class ProductDetailComponent {
  private readonly products = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly loginPrompt = inject(LoginPromptService);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly product = signal<Product | null>(null);
  readonly photoIndex = signal(0);
  readonly rotX = signal(0);
  readonly rotY = signal(0);
  readonly tilting = signal(false);
  private lastX = 0;
  private lastY = 0;
  qty = 1;

  constructor() {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.products.detail(slug).subscribe({
      next: (p) => {
        this.product.set(p);
        this.photoIndex.set(0);
        this.rotX.set(0);
        this.rotY.set(0);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error?.message ?? 'Product not found.');
        this.loading.set(false);
      },
    });
  }

  /** Tat ca anh cua san pham (anh chinh + anh phu, bo trung). */
  photos(p: Product): string[] {
    const all = [p.image, ...(p.images ?? [])].filter((s): s is string => !!s);
    return [...new Set(all)];
  }

  selectPhoto(i: number): void {
    this.photoIndex.set(i);
    this.rotX.set(0);
    this.rotY.set(0);
  }

  onTiltStart(event: PointerEvent): void {
    this.tilting.set(true);
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
  }

  onTiltMove(event: PointerEvent): void {
    if (!this.tilting()) return;
    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.rotY.set(this.rotY() + dx * 0.45);
    this.rotX.set(Math.max(-22, Math.min(22, this.rotX() - dy * 0.3)));
  }

  onTiltEnd(): void {
    this.tilting.set(false);
  }

  resetTilt(): void {
    this.rotX.set(0);
    this.rotY.set(0);
  }

  onViewerKey(event: KeyboardEvent, count: number): void {
    if (event.key === 'ArrowRight') this.selectPhoto((this.photoIndex() + 1) % count);
    else if (event.key === 'ArrowLeft') this.selectPhoto((this.photoIndex() - 1 + count) % count);
    else if (event.key === '0') this.resetTilt();
    else return;
    event.preventDefault();
  }

  async addToCart(p: Product): Promise<void> {
    const q = Math.max(1, Math.min(this.qty, p.stock));
    if (!this.auth.isLoggedIn()) {
      if (!(await this.loginPrompt.ensureLogin())) return;
      this.cart.add(p.id, q, true)?.subscribe({
        next: () => void this.router.navigate(this.i18n.route(['cart'])),
        error: () => undefined,
      });
      return;
    }
    const obs = this.cart.add(p.id, q, true);
    if (obs) obs.subscribe({ next: () => undefined, error: () => undefined });
    void this.router.navigate(this.i18n.route(['cart']));
  }
}
