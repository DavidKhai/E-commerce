import { DOCUMENT } from '@angular/common';
import { Component, effect, inject } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { LoadingService } from '../../../core/services/loading.service';

@Component({
  selector: 'app-global-spinner',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  templateUrl: './global-spinner.component.html',
  styleUrl: './global-spinner.component.scss',
})
export class GlobalSpinnerComponent {
  protected readonly loading = inject(LoadingService);
  private readonly doc = inject(DOCUMENT);

  constructor() {
    // Khoa scroll nen khi overlay hien; mo lai ngay khi het load.
    effect(() => {
      try {
        this.doc.body.style.overflow = this.loading.isLoading() ? 'hidden' : '';
      } catch {
        /* bo qua khi khong co DOM */
      }
    });
  }
}
