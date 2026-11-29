import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { Address } from '../../core/models/order.model';
import { AddressService } from '../../core/services/address.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { PromoPreview, PromoService } from '../../core/services/promo.service';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';
import { I18nService } from '../../core/services/i18n.service';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
    LoadingComponent,
    VndPipe,
    TranslatePipe,
    LangLinkPipe,
  ],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
})
export class CheckoutComponent {
  private readonly addressesApi = inject(AddressService);
  private readonly orders = inject(OrderService);
  private readonly promos = inject(PromoService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly cartService = inject(CartService);

  readonly loading = signal(true);
  readonly placing = signal(false);
  readonly error = signal<string | null>(null);
  readonly addresses = signal<Address[]>([]);
  readonly done = signal<string | null>(null);
  readonly promoCode = signal('');
  readonly promoApplying = signal(false);
  readonly promoError = signal<string | null>(null);
  readonly promo = signal<PromoPreview | null>(null);
  readonly promoEnabled = signal(true);
  selectedAddressId: string | null = null;
  paymentMethod: 'COD' | 'BANKING' = 'COD';

  private readonly i18n = inject(I18nService);

  readonly addressForm = this.fb.nonNullable.group({
    receiverName: ['', Validators.required],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    address: ['', Validators.required],
    province: [''],
    district: [''],
    ward: [''],
  });

  constructor() {
    this.addressesApi.list().subscribe({
      next: (list) => {
        this.addresses.set(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def) {
          this.selectedAddressId = def.id;
          this.addressForm.patchValue({
            receiverName: def.receiverName,
            phone: def.phone,
            address: def.address,
            province: def.province ?? '',
            district: def.district ?? '',
            ward: def.ward ?? '',
          });
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    if (!this.cartService.cart()) {
      this.cartService.load().subscribe({ error: () => undefined });
    }
    this.promos.enabled().subscribe({
      next: (f) => this.promoEnabled.set(!!f.promoEnabled),
      error: () => this.promoEnabled.set(true),
    });
  }

  canPlace(): boolean {
    const c = this.cartService.cart();
    return !!c && c.items.length > 0 && (this.selectedAddressId !== null || this.addressForm.valid);
  }

  applyPromo(): void {
    const code = this.promoCode().trim();
    if (!code) return;
    this.promoApplying.set(true);
    this.promoError.set(null);
    this.promos.preview(code).subscribe({
      next: (p) => {
        this.promo.set(p);
        this.promoApplying.set(false);
      },
      error: (err) => {
        this.promo.set(null);
        this.promoApplying.set(false);
        this.promoError.set(err?.error?.error?.message ?? 'Invalid promo code.');
      },
    });
  }

  removePromo(): void {
    this.promo.set(null);
    this.promoCode.set('');
    this.promoError.set(null);
  }

  placeOrder(): void {
    const saveAddress = this.selectedAddressId
      ? null
      : this.addressesApi.create(this.addressForm.getRawValue());
    this.placing.set(true);
    this.error.set(null);
    const proceed = (addressId: string) => {
      const promo = this.promoEnabled() ? this.promo() : null;
      this.orders
        .create({
          addressId,
          paymentMethod: this.paymentMethod,
          ...(promo ? { promoCode: promo.code } : {}),
        })
        .subscribe({
        next: (order) => {
          this.placing.set(false);
          this.cartService.clearLocal();
          this.done.set(order.id);
          void this.router.navigate(this.i18n.route(['orders', order.id]));
        },
        error: (err) => {
          this.placing.set(false);
          this.error.set(err?.error?.error?.message ?? 'Failed to place the order.');
        },
      });
    };
    if (this.selectedAddressId) {
      proceed(this.selectedAddressId);
    } else if (saveAddress) {
      saveAddress.subscribe({
        next: (a) => proceed(a.id),
        error: (err) => {
          this.placing.set(false);
          this.error.set(err?.error?.error?.message ?? 'Failed to save the address.');
        },
      });
    }
  }
}
