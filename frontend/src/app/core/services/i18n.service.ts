import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from './api.service';

export interface SiteLanguage {
  code: string;
  name: string;
  isActive: boolean;
}

const STORAGE_KEY = 'site-lang';
const FALLBACK_LANG = 'en';

/**
 * Runtime i18n: tai bundle JSON { key: value } tu backend theo ngon ngu dang chon.
 * Quy uoc: key CHINH LA text tieng Anh goc (vd 'Add to cart'), value la ban dich
 * theo tung language. Thieu ban dich -> hien key (= EN). Doi ngon ngu khong can
 * rebuild — admin quan ly key truc tiep trong DB.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly api = inject(ApiService);

  readonly lang = signal<string>(this.readStored() ?? FALLBACK_LANG);
  readonly languages = signal<SiteLanguage[]>([]);
  readonly dict = signal<Record<string, string>>({});
  readonly ready = signal(false);

  private readonly cache = new Map<string, Record<string, string>>();
  private requestId = 0;

  async init(): Promise<void> {
    try {
      const langs = await this.api.get<SiteLanguage[]>('/languages/active').toPromise();
      if (langs?.length) this.languages.set(langs);
    } catch {
      /* offline: dung fallback */
    }
    if (!this.languages().some((l) => l.code === this.lang())) {
      this.lang.set(this.languages()[0]?.code ?? FALLBACK_LANG);
    }
    await this.load(this.lang());
  }

  async setLang(code: string): Promise<void> {
    if (code === this.lang() && this.ready()) return;
    // Da co trong cache -> apply dong bo, UI doi tuc thi, khong cho fetch.
    const hit = this.cache.get(code);
    if (hit) {
      this.requestId++;
      this.persist(code);
      this.dict.set(hit);
      this.lang.set(code);
      this.ready.set(true);
      return;
    }
    await this.load(code);
  }

  t(key: string): string {
    return this.dict()[key] ?? key;
  }

  /**
   * Ghep prefix ngon ngu hien tai cho dieu huong, vd route(['products', slug])
   * => ['/', 'vi', 'products', slug]. Moi navigate()/routerLink phai qua day
   * de URL luon mang prefix :lang.
   */
  route(commands: string[]): string[] {
    return ['/', this.lang(), ...commands];
  }

  private async load(code: string): Promise<void> {
    const id = ++this.requestId;
    const prev = this.lang();
    // Update label + tick chon ngay lap tuc; giu dict cu de khong nhap nhay key tran.
    this.persist(code);
    this.lang.set(code);
    this.ready.set(false);
    try {
      const dict = await this.api.get<Record<string, string>>(`/i18n/${code}`).toPromise();
      if (id !== this.requestId) return; // da co request moi hon, bo ket qua cu
      const next = dict ?? {};
      this.cache.set(code, next);
      this.dict.set(next);
    } catch {
      if (id !== this.requestId) return;
      // Fetch loi: revert ve ngon ngu cu de dict/lang khong lech nhau.
      this.persist(prev);
      this.lang.set(prev);
    } finally {
      if (id === this.requestId) this.ready.set(true);
    }
  }

  private persist(code: string): void {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* bo qua */
    }
  }

  private readStored(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }
}
