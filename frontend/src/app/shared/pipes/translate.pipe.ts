import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';

/**
 * Quy uoc key = text tieng Anh goc, vd: {{ 'Add to cart' | t }}.
 * Khi thieu ban dich, pipe tra ve chinh key (= text EN) nen UI khong bao gio trang.
 * Pipe impure nen tu ve lai ngay khi dict doi (pure pipe giu text cu den khi reload).
 */
@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(key: string): string {
    // Doc signal truc tiep de Angular track + ve lai moi chu ky CD.
    const dict = this.i18n.dict();
    return dict[key] ?? key;
  }
}
