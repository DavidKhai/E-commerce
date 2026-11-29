import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LangLinkPipe } from '../pipes/lang-link.pipe';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [MatIconModule, RouterLink, TranslatePipe, LangLinkPipe],
  template: `
    <footer class="footer">
      <div class="container footer-grid">
        <div>
          <strong class="footer-brand">{{ 'E-Commerce' | t }}</strong>
          <p class="muted">{{ 'Shop online — great prices, fast delivery.' | t }}</p>
          <nav class="footer-links" [attr.aria-label]="'Quick links' | t">
            <a [routerLink]="'/home' | lang">{{ 'Home' | t }}</a>
            <a [routerLink]="'/products' | lang">{{ 'Products' | t }}</a>
            <a [routerLink]="'/cart' | lang">{{ 'Cart' | t }}</a>
          </nav>
        </div>
        <div>
          <strong class="footer-heading">{{ 'Contact' | t }}</strong>
          <ul class="contact-list">
            <li>
              <mat-icon aria-hidden="true">location_on</mat-icon>
              <span>{{ 'Binh Thanh, Ho Chi Minh City' | t }}</span>
            </li>
            <li>
              <mat-icon aria-hidden="true">email</mat-icon>
              <a href="mailto:admin@gmail.com">admin@gmail.com</a>
            </li>
            <li>
              <mat-icon aria-hidden="true">phone</mat-icon>
              <a href="tel:12345678">12345678</a>
            </li>
          </ul>
        </div>
        <div>
          <strong class="footer-heading">{{ 'Store location' | t }}</strong>
          <iframe
            class="shop-map"
            [attr.title]="'Store map in Binh Thanh' | t"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            src="https://www.google.com/maps?q=Binh+Thanh,+Ho+Chi+Minh+City&output=embed"
          ></iframe>
        </div>
      </div>
      <div class="copyright">
        <div class="container">{{ '© 2026 E-Commerce. All rights reserved.' | t }}</div>
      </div>
    </footer>
  `,
  styles: [
    `
      .footer {
        border-top: 1px solid rgba(0, 0, 0, 0.12);
        margin-top: 40px;
        background: #fff;
      }
      .footer-grid {
        display: grid;
        grid-template-columns: 1fr 1fr 1.2fr;
        gap: 32px;
        padding-top: 32px;
        padding-bottom: 32px;
      }
      .footer-brand {
        font-size: 18px;
      }
      .footer-heading {
        display: block;
        margin-bottom: 12px;
      }
      .footer-links {
        display: flex;
        gap: 16px;
        flex-wrap: wrap;
        margin-top: 12px;
      }
      .footer-links a {
        color: inherit;
        text-decoration: none;
      }
      .footer-links a:hover {
        text-decoration: underline;
      }
      .contact-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .contact-list li {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .contact-list mat-icon {
        color: var(--color-muted);
        font-size: 20px;
        width: 20px;
        height: 20px;
        flex: none;
      }
      .contact-list a {
        color: inherit;
      }
      .shop-map {
        width: 100%;
        height: 220px;
        border: 1px solid rgba(0, 0, 0, 0.12);
        border-radius: var(--radius-md);
      }
      .copyright {
        border-top: 1px solid rgba(0, 0, 0, 0.08);
        padding: 12px 0;
        font-size: 13px;
        color: var(--color-muted);
        text-align: center;
      }
      @media (max-width: 800px) {
        .footer-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class FooterComponent {}
