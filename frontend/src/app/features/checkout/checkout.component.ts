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
import { LoadingComponent } from '../../shared/components/loading.component';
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
  template: `
    <h1 class="page-title">{{ 'Checkout' | t }}</h1>
    @if (loading()) {
      <app-loading message="Preparing your order..." />
    } @else if (done(); as orderId) {
      <mat-card class="card-narrow">
        <mat-card-title>{{ 'Order placed successfully!' | t }}</mat-card-title>
        <mat-card-content>
          <p>{{ 'Thank you for shopping with us. Your order has been recorded.' | t }}</p>
          <a mat-raised-button color="primary" [routerLink]="['/orders', orderId] | lang">
            {{ 'View order details' | t }}
          </a>
        </mat-card-content>
      </mat-card>
    } @else {
      <div class="checkout-grid">
        <mat-card>
          <mat-card-title>{{ 'Shipping address' | t }}</mat-card-title>
          <mat-card-content>
            @if (addresses().length > 0) {
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Choose a saved address' | t }}</mat-label>
                <mat-select [(value)]="selectedAddressId">
                  @for (a of addresses(); track a.id) {
                    <mat-option [value]="a.id">
                      {{ a.receiverName }} — {{ a.address }}
                    </mat-option>
                  }
                </mat-select>
              </mat-form-field>
            }
            <form [formGroup]="addressForm" class="form-stack">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Recipient' | t }}</mat-label>
                <input matInput formControlName="receiverName" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Phone' | t }}</mat-label>
                <input matInput formControlName="phone" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'Address' | t }}</mat-label>
                <input matInput formControlName="address" />
              </mat-form-field>
              <div class="toolbar-row">
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Province/City' | t }}</mat-label>
                  <input matInput formControlName="province" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'District' | t }}</mat-label>
                  <input matInput formControlName="district" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Ward' | t }}</mat-label>
                  <input matInput formControlName="ward" />
                </mat-form-field>
              </div>
            </form>
            <mat-radio-group
              [value]="paymentMethod"
              (change)="paymentMethod = $event.value"
              [attr.aria-label]="'Payment method' | t"
            >
              <mat-radio-button value="COD">{{ 'Cash on delivery (COD)' | t }}</mat-radio-button>
              <mat-radio-button value="BANKING">{{ 'Bank transfer' | t }}</mat-radio-button>
            </mat-radio-group>
            @if (error()) {
              <p class="error-text" role="alert">{{ (error() ?? '') | t }}</p>
            }
            <div class="toolbar-row">
              <button mat-raised-button color="primary" [disabled]="placing() || !canPlace()" (click)="placeOrder()">
                {{ (placing() ? 'Placing order...' : 'Confirm order') | t }}
              </button>
            </div>
          </mat-card-content>
        </mat-card>
        <mat-card>
          <mat-card-title>{{ 'Summary' | t }}</mat-card-title>
          <mat-card-content>
            @if (cartService.cart(); as c) {
              <p>{{ c.itemCount }} {{ 'items' | t }}</p>
              <p>
                {{ 'Total' | t }}: <span class="price">{{ c.subtotal | vnd }}</span>
              </p>
              <p class="muted">{{ 'Shipping fee is calculated at confirmation (currently free).' | t }}</p>
            }
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: [
    `
      mat-card {
        padding: 24px;
      }
      mat-card-title {
        display: block;
        line-height: 1.35;
        padding-bottom: 16px;
      }
      .checkout-grid {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: var(--gap-lg);
      }
      mat-radio-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 12px 0;
      }
      @media (max-width: 900px) {
        .checkout-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class CheckoutComponent {
  private readonly addressesApi = inject(AddressService);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly cartService = inject(CartService);

  readonly loading = signal(true);
  readonly placing = signal(false);
  readonly error = signal<string | null>(null);
  readonly addresses = signal<Address[]>([]);
  readonly done = signal<string | null>(null);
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
  }

  canPlace(): boolean {
    const c = this.cartService.cart();
    return !!c && c.items.length > 0 && (this.selectedAddressId !== null || this.addressForm.valid);
  }

  placeOrder(): void {
    const saveAddress = this.selectedAddressId
      ? null
      : this.addressesApi.create(this.addressForm.getRawValue());
    this.placing.set(true);
    this.error.set(null);
    const proceed = (addressId: string) => {
      this.orders.create({ addressId, paymentMethod: this.paymentMethod }).subscribe({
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
