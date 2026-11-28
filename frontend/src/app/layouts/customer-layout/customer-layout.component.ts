import { Component } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from '../../shared/components/footer.component';
import { HeaderComponent } from '../../shared/components/header.component';

@Component({
  selector: 'app-customer-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, MatDialogModule],
  template: `
    <app-header />
    <main class="container"><router-outlet /></main>
    <app-footer />
  `,
})
export class CustomerLayoutComponent {}
