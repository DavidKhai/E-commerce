import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/** Tab trinh duyet: "Clothing Store - {Ten trang}" (ten trang = route title). */
@Injectable()
export class StoreTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `Clothing Store - ${page}` : 'Clothing Store');
  }
}
