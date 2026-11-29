import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '../pipes/translate.pipe';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [MatIconModule, TranslatePipe],
  template: `
    <div class="empty-wrap">
      <mat-icon class="empty-icon">{{ icon() }}</mat-icon>
      <p class="muted">{{ message() | t }}</p>
      <ng-content />
    </div>
  `,
  styles: [
    `
      .empty-wrap {
        text-align: center;
        padding: 40px 16px;
      }
      .empty-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
        color: rgba(0, 0, 0, 0.38);
      }
    `,
  ],
})
export class EmptyStateComponent {
  icon = input<string>('inbox');
  message = input<string>('No data yet.');
}
