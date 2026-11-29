import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';

/** Tab trinh duyet: "Clothing Store - {Ten trang}" (ten trang dich theo ngon ngu hien tai). */
@Injectable()
export class I18nTitleStrategy extends TitleStrategy {
  private readonly i18n = inject(I18nService);
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const t = this.buildTitle(snapshot);
    const page = t !== undefined ? this.i18n.t(t) : '';
    this.title.setTitle(page ? `Clothing Store - ${page}` : 'Clothing Store');
  }
}
