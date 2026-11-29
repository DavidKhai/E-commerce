import { Injectable, effect, inject } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { I18nService } from '../../core/services/i18n.service';

/**
 * Nhan paginator Material theo ngon ngu dang chon.
 * Key = text tieng Anh goc nhu moi cho khac (vd 'Next page').
 */
@Injectable()
export class I18nPaginatorIntl extends MatPaginatorIntl {
  private readonly i18n = inject(I18nService);

  constructor() {
    super();
    effect(() => {
      const dict = this.i18n.dict();
      const t = (key: string): string => dict[key] ?? key;
      this.itemsPerPageLabel = t('Items per page:');
      this.nextPageLabel = t('Next page');
      this.previousPageLabel = t('Previous page');
      this.firstPageLabel = t('First page');
      this.lastPageLabel = t('Last page');
      const of = t('of');
      this.getRangeLabel = (page: number, pageSize: number, length: number): string => {
        if (length === 0) return `0 ${of} 0`;
        const start = page * pageSize + 1;
        const end = Math.min((page + 1) * pageSize, length);
        return `${start} – ${end} ${of} ${length}`;
      };
      this.changes.next();
    });
  }
}
