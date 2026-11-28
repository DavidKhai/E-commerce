import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <app-empty-state icon="search_off" message="Trang bạn tìm không tồn tại.">
      <a routerLink="/home">Về trang chủ</a>
    </app-empty-state>
  `,
})
export class NotFoundComponent {}
