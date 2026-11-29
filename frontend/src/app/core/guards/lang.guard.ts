import { inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { CanActivateFn, Router, UrlSegment } from '@angular/router';
import { I18nService } from '../services/i18n.service';

const FALLBACK_LANG = 'en';

/**
 * Chi nhan segment 2-3 ky tu chu (en, vi...) lam prefix ngon ngu.
 * Path cu khong prefix (/home, /products/abc) se khong khop -> roi xuong
 * legacyLangRedirectGuard de gan prefix.
 */
export function langMatcher(segments: UrlSegment[]) {
  if (segments.length > 0 && /^[a-z]{2,3}$/i.test(segments[0].path)) {
    return { consumed: [segments[0]], posParams: { lang: segments[0] } };
  }
  return null;
}

function activeCodes(i18n: I18nService): string[] {
  const langs = i18n.languages();
  return langs.length ? langs.map((l) => l.code) : [FALLBACK_LANG, 'vi'];
}

function fallbackLang(i18n: I18nService, codes: string[]): string {
  return codes.includes(i18n.lang()) ? i18n.lang() : (codes[0] ?? FALLBACK_LANG);
}

/**
 * Dong bo ngon ngu tu :lang truoc khi vao trang (paste link /vi/home
 * se tu dich sang tieng Viet, khong chop man hinh tieng Anh).
 * Ma la (vd /xx/home) thi doi ve ngon ngu hien tai, giu nguyen phan con lai.
 */
export const langGuard: CanActivateFn = async (route, state) => {
  const i18n = inject(I18nService);
  const router = inject(Router);
  const doc = inject(DOCUMENT);
  const raw = (route.paramMap.get('lang') ?? '').toLowerCase();
  const codes = activeCodes(i18n);
  if (!codes.includes(raw)) {
    const fb = fallbackLang(i18n, codes);
    const tree = router.parseUrl(state.url);
    const rest = (tree.root.children['primary']?.segments ?? [])
      .slice(1)
      .map((s) => s.path)
      .filter(Boolean)
      .join('/');
    return router.createUrlTree([`/${fb}${rest ? `/${rest}` : ''}`], { queryParams: tree.queryParams });
  }
  if (i18n.lang() !== raw) await i18n.setLang(raw);
  try {
    doc.documentElement.lang = raw;
  } catch {
    /* bo qua khi SSR/khong co DOM */
  }
  return true;
};

/** Path cu khong prefix (/home, /products/abc?x=1) -> them prefix ngon ngu hien tai, giu query. */
export const legacyLangRedirectGuard: CanActivateFn = (_route, state) => {
  const i18n = inject(I18nService);
  const router = inject(Router);
  const lang = fallbackLang(i18n, activeCodes(i18n));
  const tree = router.parseUrl(state.url);
  const path = (tree.root.children['primary']?.segments ?? [])
    .map((s) => s.path)
    .filter(Boolean)
    .join('/');
  return router.createUrlTree([`/${lang}${path ? `/${path}` : ''}`], { queryParams: tree.queryParams });
};
