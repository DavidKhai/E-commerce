import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from '../../shared/components/footer.component';
import { HeaderComponent } from '../../shared/components/header.component';

@Component({
  selector: 'app-customer-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  template: `
    <app-header />
    <main class="container"><router-outlet /></main>
    <app-footer />
  `,
})
export class CustomerLayoutComponent {}
