import { Injectable, computed, signal } from '@angular/core';

/**
 * Dem API dang chay de hien spinner overlay chan tuong tac.
 * Hien NGAY khi co call (ke ca call chi mat vai chuc ms), va giu toi thieu
 * MIN_VISIBLE_MS de mat thuong luon nhin thay, khong chop tat.
 */
const MIN_VISIBLE_MS = 400;

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendingCount = signal(0);
  private readonly shown = signal(false);
  private shownAt = 0;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  readonly isLoading = computed(() => this.shown());

  startRequest(): void {
    this.pendingCount.update((n) => n + 1);
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    if (!this.shown()) {
      this.shownAt = Date.now();
      this.shown.set(true);
    }
  }

  endRequest(): void {
    this.pendingCount.update((n) => Math.max(0, n - 1));
    if (this.pendingCount() !== 0 || !this.shown()) return;
    const remain = MIN_VISIBLE_MS - (Date.now() - this.shownAt);
    if (remain <= 0) {
      this.shown.set(false);
    } else if (!this.hideTimer) {
      this.hideTimer = setTimeout(() => {
        this.hideTimer = null;
        if (this.pendingCount() === 0) this.shown.set(false);
      }, remain);
    }
  }
}
