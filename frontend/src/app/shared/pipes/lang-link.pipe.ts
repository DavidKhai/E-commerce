import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';

/**
 * Gan prefix ngon ngu cho link tuyet doi, vd:
 *   [routerLink]="'/products' | lang"            => ['/', 'vi', 'products']
 *   [routerLink]="['/products', slug] | lang"    => ['/', 'vi', 'products', slug]
 * Tu ve lai khi doi ngon ngu (giong pipe | t).
 */
@Pipe({ name: 'lang', standalone: true, pure: false })
export class LangLinkPipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(commands: string | (string | number)[]): string[] {
    this.i18n.lang(); // doc signal de Angular track + ve lai moi chu ky CD
    const parts = (Array.isArray(commands) ? commands : [commands]).flatMap((c) =>
      String(c)
        .split('/')
        .filter(Boolean),
    );
    return ['/', this.i18n.lang(), ...parts];
  }
}
