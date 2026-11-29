import { Component, input } from '@angular/core';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/**
 * Huy hiệu trạng thái dùng chung: luôn có CHỮ kèm tone màu
 * (không truyền nghĩa bằng mỗi màu), chữ rõ trên mọi nền.
 */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
})
export class StatusBadgeComponent {
  tone = input<BadgeTone>('neutral');
  label = input.required<string>();
}
