export interface CookiePair {
  access: string;
  refresh: string;
}

/** Hậu tố phân biệt cookie của admin console với storefront (tránh lẫn session). */
export const ADMIN_COOKIE_SUFFIX = '_admin';

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Chọn cặp cookie theo Origin của request:
 * - Origin đúng admin console -> cặp cookie riêng (access_token_admin, ...).
 * - Còn lại (storefront, curl không Origin, ...) -> cặp mặc định.
 * Browser luôn gửi header Origin với mọi fetch/XHR cross-origin (4200/4201 -> :3000),
 * nên mỗi app chỉ đọc đúng session của mình dù chung host localhost.
 */
export function cookieNames(
  origin: string | string[] | undefined,
  base: CookiePair,
  adminOrigin: string,
): CookiePair {
  const o = firstHeader(origin);
  if (o && adminOrigin && o === adminOrigin) {
    return { access: `${base.access}${ADMIN_COOKIE_SUFFIX}`, refresh: `${base.refresh}${ADMIN_COOKIE_SUFFIX}` };
  }
  return base;
}
