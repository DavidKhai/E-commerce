import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import { Cart } from '../models/cart.model';
import { ApiService } from './api.service';

const GUEST_KEY = 'guest_cart';

export interface GuestItem {
  productId: string;
  quantity: number;
}

/**
 * Giỏ hàng server cho user đã login; khách vãng lai lưu localStorage
 * và gộp vào server sau khi đăng nhập (BE không có endpoint merge).
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly api = inject(ApiService);

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly cartSignal = signal<Cart | null>(null);
  readonly cart = this.cartSignal.asReadonly();
  readonly itemCount = computed(() => this.cartSignal()?.itemCount ?? this.guestCount());

  private guestCount(): number {
    return this.readGuest().reduce((s, i) => s + i.quantity, 0);
  }

  private readGuest(): GuestItem[] {
    // SSR: server không có localStorage → trả giỏ rỗng, client hydrate lại sau.
    if (!this.isBrowser) return [];
    try {
      return JSON.parse(localStorage.getItem(GUEST_KEY) ?? '[]') as GuestItem[];
    } catch {
      return [];
    }
  }

  private writeGuest(items: GuestItem[]): void {
    if (!this.isBrowser) return;
    localStorage.setItem(GUEST_KEY, JSON.stringify(items));
  }

  load() {
    return this.api.get<Cart>('/cart').pipe(tap((cart) => this.cartSignal.set(cart)));
  }

  clearLocal(): void {
    this.cartSignal.set(null);
    localStorage.removeItem(GUEST_KEY);
  }

  add(productId: string, quantity: number, loggedIn: boolean) {
    if (!loggedIn) {
      const items = this.readGuest();
      const found = items.find((i) => i.productId === productId);
      if (found) found.quantity += quantity;
      else items.push({ productId, quantity });
      this.writeGuest(items);
      this.cartSignal.set(null);
      return null;
    }
    return this.api.post<Cart>('/cart/items', { productId, quantity }).pipe(
      tap((cart) => this.cartSignal.set(cart)),
    );
  }

  /** Gộp giỏ guest vào server sau login: thêm từng món rồi xóa local. */
  mergeGuest() {
    const items = this.readGuest();
    if (items.length === 0) return this.load();
    const posts = items.map((i) => this.api.post<Cart>('/cart/items', i));
    const last = posts[posts.length - 1];
    posts.slice(0, -1).forEach((p) => p.subscribe());
    return last.pipe(
      tap((cart) => {
        this.cartSignal.set(cart);
        localStorage.removeItem(GUEST_KEY);
      }),
    );
  }

  updateQty(itemId: string, quantity: number) {
    return this.api.patch<Cart>(`/cart/items/${itemId}`, { quantity }).pipe(
      tap((cart) => this.cartSignal.set(cart)),
    );
  }

  removeItem(itemId: string) {
    return this.api.delete<Cart>(`/cart/items/${itemId}`).pipe(
      tap((cart) => this.cartSignal.set(cart)),
    );
  }

  clear() {
    return this.api.delete<{ message: string }>('/cart').pipe(
      tap(() => this.cartSignal.set(null)),
    );
  }
}
