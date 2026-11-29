import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UpdateSettingDto } from './dto/settings.dto';

/** Key dac biet: thoi gian login storefront (phut). Khong duoc xoa, khong duoc tat. */
export const LOGIN_TIME_KEY = 'timelogin';
export const DEFAULT_LOGIN_MINUTES = 15;

/** Bat/tat chuc nang promo tren storefront. Mac dinh BAT (thieu row -> tu tao). */
export const PROMO_ENABLED_KEY = 'promo_enabled';
export const PROMO_ENABLED_NAME = 'Bật promo (storefront)';

function assertLoginMinutes(value: string): number {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n) || n < 1) throw new BadRequestException('Thoi gian login phai la so phut >= 1.');
  return n;
}

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  listAll() {
    return this.prisma.setting.findMany({ orderBy: { key: 'asc' } });
  }

  async update(id: string, dto: UpdateSettingDto) {
    const existing = await this.prisma.setting.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Setting not found.');
    if (existing.key === LOGIN_TIME_KEY) {
      if (dto.active === false) throw new BadRequestException('Khong the tat setting timelogin.');
      if (dto.value !== undefined) assertLoginMinutes(dto.value);
    }
    return this.prisma.setting.update({ where: { id }, data: dto });
  }

  /** So phut login cho storefront (mac dinh 15). Setting tat hoac gia tri sai -> dung mac dinh. */
  async loginMinutes(): Promise<number> {
    const s = await this.prisma.setting.findUnique({ where: { key: LOGIN_TIME_KEY } });
    if (!s || !s.active) return DEFAULT_LOGIN_MINUTES;
    const n = Number.parseInt(s.value, 10);
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_LOGIN_MINUTES;
  }

  /** Promo co dang bat khong. Thieu row (DB cu) -> tu tao mac dinh BAT. */
  async promoEnabled(): Promise<boolean> {
    const s = await this.prisma.setting.findUnique({ where: { key: PROMO_ENABLED_KEY } });
    if (!s) {
      await this.prisma.setting.create({
        data: { key: PROMO_ENABLED_KEY, name: PROMO_ENABLED_NAME, value: 'true', active: true },
      });
      return true;
    }
    return s.active;
  }

  /** Co public cho storefront (khong lo thong tin nhay cam). */
  async publicFlags() {
    return { promoEnabled: await this.promoEnabled() };
  }
}
