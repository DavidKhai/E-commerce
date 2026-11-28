import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <app-empty-state icon="search_off" message="The page you are looking for does not exist.">
      <a routerLink="/home">Back to home</a>
    </app-empty-state>
  `,
})
export class NotFoundComponent {}
