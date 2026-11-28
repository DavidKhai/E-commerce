import { Component, input } from '@angular/core';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/**
 * Huy hiệu trạng thái dùng chung: luôn có CHỮ kèm tone màu
 * (không truyền nghĩa bằng mỗi màu), chữ rõ trên mọi nền.
 */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge badge-{{ tone() }}"><span class="dot" aria-hidden="true"></span>{{ label() }}</span>`,
})
export class StatusBadgeComponent {
  tone = input<BadgeTone>('neutral');
  label = input.required<string>();
}
