import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <strong>E-Commerce</strong>
          <p class="muted">Mua sắm trực tuyến — giá tốt, giao hàng nhanh.</p>
        </div>
        <div class="muted">API: /api → http://localhost:3000 · Web: http://localhost:4200</div>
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
      .footer-inner {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
        padding-top: 16px;
        padding-bottom: 16px;
      }
    `,
  ],
})
export class FooterComponent {}
