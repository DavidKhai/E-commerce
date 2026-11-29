import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent, TranslatePipe, LangLinkPipe],
  template: `
    <app-empty-state icon="search_off" message="The page you are looking for does not exist.">
      <a [routerLink]="'/home' | lang">{{ 'Back to home' | t }}</a>
    </app-empty-state>
  `,
})
export class NotFoundComponent {}
