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
  ],
  template: `
    <h1 class="page-title">Thanh toán</h1>
    @if (loading()) {
      <app-loading message="Đang chuẩn bị đơn hàng..." />
    } @else if (done(); as orderId) {
      <mat-card class="card-narrow">
        <mat-card-title>Đặt hàng thành công!</mat-card-title>
        <mat-card-content>
          <p>Cảm ơn bạn đã mua hàng. Mã đơn của bạn đã được ghi nhận.</p>
          <a mat-raised-button color="primary" [routerLink]="['/orders', orderId]">Xem chi tiết đơn hàng</a>
        </mat-card-content>
      </mat-card>
    } @else {
      <div class="checkout-grid">
        <mat-card>
          <mat-card-title>Địa chỉ nhận hàng</mat-card-title>
          <mat-card-content>
            @if (addresses().length > 0) {
              <mat-form-field appearance="outline">
                <mat-label>Chọn địa chỉ đã lưu</mat-label>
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
                <mat-label>Người nhận</mat-label>
                <input matInput formControlName="receiverName" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Điện thoại</mat-label>
                <input matInput formControlName="phone" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Địa chỉ</mat-label>
                <input matInput formControlName="address" />
              </mat-form-field>
              <div class="toolbar-row">
                <mat-form-field appearance="outline">
                  <mat-label>Tỉnh/Thành</mat-label>
                  <input matInput formControlName="province" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Quận/Huyện</mat-label>
                  <input matInput formControlName="district" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Phường/Xã</mat-label>
                  <input matInput formControlName="ward" />
                </mat-form-field>
              </div>
            </form>
            <mat-radio-group [value]="paymentMethod" (change)="paymentMethod = $event.value" aria-label="Phương thức thanh toán">
              <mat-radio-button value="COD">Thanh toán khi nhận hàng (COD)</mat-radio-button>
              <mat-radio-button value="BANKING">Chuyển khoản ngân hàng</mat-radio-button>
            </mat-radio-group>
            @if (error()) {
              <p class="error-text">{{ error() }}</p>
            }
            <div class="toolbar-row">
              <button mat-raised-button color="primary" [disabled]="placing() || !canPlace()" (click)="placeOrder()">
                {{ placing() ? 'Đang đặt hàng...' : 'Xác nhận đặt hàng' }}
              </button>
            </div>
          </mat-card-content>
        </mat-card>
        <mat-card>
          <mat-card-title>Tóm tắt</mat-card-title>
          <mat-card-content>
            @if (cartService.cart(); as c) {
              <p>{{ c.itemCount }} món</p>
              <p>
                Tổng: <span class="price">{{ c.subtotal | vnd }}</span>
              </p>
              <p class="muted">Phí ship: tính khi xác nhận (hiện tại miễn phí).</p>
            }
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: [
    `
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
          void this.router.navigate(['/orders', order.id]);
        },
        error: (err) => {
          this.placing.set(false);
          this.error.set(err?.error?.error?.message ?? 'Đặt hàng thất bại.');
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
          this.error.set(err?.error?.error?.message ?? 'Lưu địa chỉ thất bại.');
        },
      });
    }
  }
}
