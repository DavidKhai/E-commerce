import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { CreatePromoDto, ListPromosQuery, UpdatePromoDto } from './dto/promos.dto';

export interface PricedLine {
  productId: string;
  unit: number;
  quantity: number;
}

/** Nhan ca PrismaService lan transaction client (tx) cua Prisma. */
type Db = Pick<PrismaService, 'promo' | 'promoUsage' | 'cart'>;

function normCode(code: string): string {
  return code.trim().toUpperCase();
}

/** Tinh giam theo Q1/Q2: % tren dong thuoc danh sach, FIXED tru tong don khi co hang hop le. */
export function calcPromoDiscount(
  promo: { type: string; percent: number | null; amount: unknown; maxDiscount: unknown },
  lines: PricedLine[],
  eligibleIds: Set<string> | null,
): { discount: number; eligibleSubtotal: number } {
  let eligibleSubtotal = 0;
  for (const l of lines) {
    if (eligibleIds && !eligibleIds.has(l.productId)) continue;
    eligibleSubtotal += l.unit * l.quantity;
  }
  if (eligibleSubtotal <= 0) return { discount: 0, eligibleSubtotal: 0 };
  if (promo.type === 'PERCENT') {
    const pct = promo.percent ?? 0;
    let d = (eligibleSubtotal * pct) / 100;
    if (promo.maxDiscount != null) d = Math.min(d, Number(promo.maxDiscount));
    return { discount: Math.min(d, eligibleSubtotal), eligibleSubtotal };
  }
  const d = Math.min(Number(promo.amount ?? 0), eligibleSubtotal);
  return { discount: Math.max(0, d), eligibleSubtotal };
}

@Injectable()
export class PromosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  /** Chan khi setting promo_enabled tat (ap dung cho ca preview lan tao don). */
  async assertPromoEnabled() {
    if (!(await this.settings.promoEnabled()))
      throw new BadRequestException('Chuc nang promo dang tat.');
  }

  private shape(p: Record<string, unknown>) {
    const products = (p['products'] as { productId: string }[] | undefined) ?? [];
    return { ...p, productIds: products.map((x) => x.productId) };
  }

  async list(query: ListPromosQuery) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where = query.search
      ? { code: { contains: normCode(query.search), mode: 'insensitive' as const } }
      : {};
    const [total, rows] = await Promise.all([
      this.prisma.promo.count({ where }),
      this.prisma.promo.findMany({
        where,
        include: { products: true, _count: { select: { usages: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      data: rows.map((r) => this.shape(r as unknown as Record<string, unknown>)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const promo = await this.prisma.promo.findUnique({
      where: { id },
      include: { products: true, _count: { select: { usages: true } } },
    });
    if (!promo) throw new NotFoundException('Khong tim thay ma giam gia.');
    return this.shape(promo as unknown as Record<string, unknown>);
  }

  private assertPayload(type: string, percent?: number, amount?: number) {
    if (type === 'PERCENT' && (percent == null || percent < 1 || percent > 100))
      throw new BadRequestException('Giam % can percent tu 1 den 100.');
    if (type === 'FIXED' && (amount == null || amount <= 0))
      throw new BadRequestException('Giam tien can amount > 0.');
  }

  async create(dto: CreatePromoDto) {
    const code = normCode(dto.code);
    this.assertPayload(dto.type, dto.percent, dto.amount);
    try {
      const promo = await this.prisma.promo.create({
        data: {
          code,
          type: dto.type,
          percent: dto.type === 'PERCENT' ? dto.percent : null,
          amount: dto.type === 'FIXED' ? dto.amount : null,
          maxDiscount: dto.maxDiscount,
          minOrderAmount: dto.minOrderAmount ?? 0,
          startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
          endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
          active: dto.active ?? true,
          totalLimit: dto.totalLimit,
          perUserLimit: dto.perUserLimit ?? 1,
          products:
            dto.productIds?.length
              ? { create: dto.productIds.map((productId) => ({ productId })) }
              : undefined,
        },
        include: { products: true },
      });
      return this.shape(promo as unknown as Record<string, unknown>);
    } catch {
      throw new ConflictException('Ma giam gia da ton tai hoac san pham khong hop le.');
    }
  }

  async update(id: string, dto: UpdatePromoDto) {
    const existing = await this.prisma.promo.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Khong tim thay ma giam gia.');
    const type = dto.type ?? existing.type;
    this.assertPayload(
      type,
      dto.percent ?? existing.percent ?? undefined,
      dto.amount != null ? Number(dto.amount) : existing.amount != null ? Number(existing.amount) : undefined,
    );
    try {
      const promo = await this.prisma.promo.update({
        where: { id },
        data: {
          type,
          percent: type === 'PERCENT' ? (dto.percent ?? existing.percent) : null,
          amount: type === 'FIXED' ? (dto.amount ?? existing.amount) : null,
          maxDiscount: dto.maxDiscount,
          minOrderAmount: dto.minOrderAmount,
          startsAt: dto.startsAt ? new Date(dto.startsAt) : dto.startsAt === null ? null : undefined,
          endsAt: dto.endsAt ? new Date(dto.endsAt) : dto.endsAt === null ? null : undefined,
          active: dto.active,
          totalLimit: dto.totalLimit,
          perUserLimit: dto.perUserLimit,
          ...(dto.productIds
            ? {
                products: {
                  deleteMany: {},
                  create: dto.productIds.map((productId) => ({ productId })),
                },
              }
            : {}),
        },
        include: { products: true },
      });
      return this.shape(promo as unknown as Record<string, unknown>);
    } catch {
      throw new ConflictException('Cap nhat that bai: san pham khong hop le.');
    }
  }

  async remove(id: string) {
    await this.prisma.promo.delete({ where: { id } }).catch(() => {
      throw new NotFoundException('Khong tim thay ma giam gia.');
    });
    return { message: 'Da xoa ma giam gia.' };
  }

  /** Tai promo kem danh sach product, dung chung cho preview va tao don. */
  async loadForUse(db: Db, code: string) {
    const promo = await db.promo.findUnique({
      where: { code: normCode(code) },
      include: { products: true },
    });
    if (!promo) throw new BadRequestException('Ma giam gia khong hop le.');
    return promo as {
      id: string;
      code: string;
      type: string;
      percent: number | null;
      amount: unknown;
      maxDiscount: unknown;
      minOrderAmount: unknown;
      startsAt: Date | null;
      endsAt: Date | null;
      active: boolean;
      totalLimit: number | null;
      perUserLimit: number | null;
      products: { productId: string }[];
    };
  }

  async assertUsable(
    db: Db,
    promo: { id: string; active: boolean; startsAt: Date | null; endsAt: Date | null; totalLimit: number | null; perUserLimit: number | null },
    userId: string,
  ) {
    const now = new Date();
    if (!promo.active) throw new BadRequestException('Ma giam gia da tat.');
    if (promo.startsAt && now < promo.startsAt) throw new BadRequestException('Ma giam gia chua co hieu luc.');
    if (promo.endsAt && now > promo.endsAt) throw new BadRequestException('Ma giam gia da het han.');
    const [totalUsed, userUsed] = await Promise.all([
      db.promoUsage.count({ where: { promoId: promo.id } }),
      db.promoUsage.count({ where: { promoId: promo.id, userId } }),
    ]);
    if (promo.totalLimit != null && totalUsed >= promo.totalLimit)
      throw new BadRequestException('Ma giam gia da het luot su dung.');
    if (promo.perUserLimit != null && userUsed >= promo.perUserLimit)
      throw new BadRequestException('Ban da dung het luot cho ma nay.');
  }

  /** Preview cho checkout: doc gio, tinh tam gia tri giam (chua tru tien). */
  async preview(userId: string, code: string) {
    await this.assertPromoEnabled();
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });
    if (!cart || cart.items.length === 0) throw new BadRequestException('Gio hang trong.');
    const promo = await this.loadForUse(this.prisma, code);
    await this.assertUsable(this.prisma, promo, userId);
    const lines: PricedLine[] = cart.items.map((i) => ({
      productId: i.productId,
      unit: i.product.salePrice != null ? Number(i.product.salePrice) : Number(i.product.price),
      quantity: i.quantity,
    }));
    const eligibleIds = promo.products.length ? new Set(promo.products.map((p) => p.productId)) : null;
    const { discount, eligibleSubtotal } = calcPromoDiscount(promo, lines, eligibleIds);
    if (discount <= 0) throw new BadRequestException('Gio hang khong co san pham ap dung ma nay.');
    const minOrder = Number(promo.minOrderAmount ?? 0);
    if (eligibleSubtotal < minOrder)
      throw new BadRequestException(`Don chua dat toi thieu ${minOrder} cho ma nay.`);
    const subtotal = lines.reduce((s, l) => s + l.unit * l.quantity, 0);
    return {
      code: promo.code,
      type: promo.type,
      subtotal,
      eligibleSubtotal,
      discount,
      total: Math.max(0, subtotal - discount),
      minOrderAmount: minOrder,
    };
  }
}
