import { Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-loading',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="loading-wrap">
      <mat-spinner diameter="40" />
      @if (message()) {
        <p class="muted">{{ message() }}</p>
      }
    </div>
  `,
  styles: [
    `
      .loading-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 32px 0;
      }
    `,
  ],
})
export class LoadingComponent {
  message = input<string>('');
}
