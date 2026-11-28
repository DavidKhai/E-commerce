import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <main class="auth-page">
      <div class="bg-overlay" aria-hidden="true"></div>
      <div class="auth-content">
        <router-outlet />
      </div>
    </main>
  `,
  styles: [
    `
      .auth-page {
        position: relative;
        isolation: isolate;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px 16px;
        overflow: hidden;
        background:
          #0a1633 url('/images/hinh-nen-background-cuc-dep.jpg') center / cover no-repeat;
      }
      .bg-overlay {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background: linear-gradient(180deg, rgba(6, 12, 30, 0.18) 0%, rgba(6, 12, 30, 0) 40%, rgba(6, 12, 30, 0.28) 100%);
      }
      .auth-content {
        position: relative;
        z-index: 1;
        width: 100%;
        display: flex;
        justify-content: center;
      }
    `,
  ],
})
export class AuthLayoutComponent {}
