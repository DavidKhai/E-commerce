import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="empty-wrap">
      <span class="empty-icon-wrap"><mat-icon class="empty-icon" aria-hidden="true">{{ icon() }}</mat-icon></span>
      <p class="empty-message">{{ message() }}</p>
      <ng-content />
    </div>
  `,
  styles: [
    `
      .empty-wrap {
        text-align: center;
        padding: 48px 16px;
        color: var(--admin-muted);
        background: var(--admin-surface);
        border: 1px dashed var(--admin-border-strong);
        border-radius: var(--admin-radius);
      }
      .empty-icon-wrap {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 64px;
        height: 64px;
        border-radius: 20px;
        background: var(--admin-surface-2);
        margin-bottom: 12px;
      }
      .empty-icon {
        font-size: 30px;
        width: 30px;
        height: 30px;
        color: var(--admin-faint);
      }
      .empty-message {
        margin: 0;
      }
    `,
  ],
})
export class EmptyStateComponent {
  icon = input<string>('inbox');
  message = input<string>('No data.');
}
