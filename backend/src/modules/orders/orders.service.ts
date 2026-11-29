import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { calcPromoDiscount, PromosService } from '../promos/promos.service';
import { CreateOrderDto, ListOrdersQuery } from './dto/orders.dto';

function orderCode() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `OD${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${rand}`;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promos: PromosService,
  ) {}

  /**
   * Checkout tu gio hang hien tai. Moi tinh toan (gia/tong/kho) thuc hien o Backend
   * trong transaction: lock san pham -> check kho -> tru kho -> tao order+items+payment
   * -> xoa cart. Idempotency-Key chong tao trung don khi retry.
   */
  async create(userId: string, dto: CreateOrderDto, idempotencyKey?: string) {
    if (idempotencyKey) {
      const dup = await this.prisma.order.findUnique({
        where: { idempotencyKey },
        include: { items: true, payment: true },
      });
      if (dup) {
        if (dup.userId !== userId) throw new ForbiddenException('Idempotency key da duoc su dung.');
        return dup;
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: { include: { product: true } } },
      });
      if (!cart || cart.items.length === 0) throw new BadRequestException('Gio hang trong.');

      const address = await tx.address.findFirst({
        where: { id: dto.addressId, userId },
      });
      if (!address) throw new NotFoundException('Dia chi nhan hang khong hop le.');

      let subtotal = 0;
      const lines: {
        productId: string;
        productNameSnapshot: string;
        productPriceSnapshot: number;
        quantity: number;
        subtotal: number;
      }[] = [];

      for (const item of cart.items) {
        const p = item.product;
        if (p.status !== 'ACTIVE') throw new BadRequestException(`San pham "${p.name}" da ngung kinh doanh.`);
        if (p.stock < item.quantity)
          throw new BadRequestException(`San pham "${p.name}" chi con ${p.stock} trong kho.`);
        const unit = p.salePrice != null ? Number(p.salePrice) : Number(p.price);
        const lineTotal = unit * item.quantity;
        subtotal += lineTotal;
        lines.push({
          productId: p.id,
          productNameSnapshot: p.name,
          productPriceSnapshot: unit,
          quantity: item.quantity,
          subtotal: lineTotal,
        });
        await tx.product.update({ where: { id: p.id }, data: { stock: { decrement: item.quantity } } });
      }

      // Promo: 1 don 1 ma, tinh tren gia DB (salePrice neu co), cong don voi sale.
      let discountAmount = 0;
      let promoId: string | null = null;
      let promoCodeSnapshot: string | null = null;
      const rawCode = dto.promoCode?.trim();
      if (rawCode) {
        await this.promos.assertPromoEnabled();
        const promo = await this.promos.loadForUse(tx, rawCode);
        await this.promos.assertUsable(tx, promo, userId);
        const priced = lines.map((l) => ({ productId: l.productId, unit: l.productPriceSnapshot, quantity: l.quantity }));
        const eligibleIds = promo.products.length ? new Set(promo.products.map((p) => p.productId)) : null;
        const calc = calcPromoDiscount(promo, priced, eligibleIds);
        if (calc.discount <= 0) throw new BadRequestException('Gio hang khong co san pham ap dung ma nay.');
        const minOrder = Number(promo.minOrderAmount ?? 0);
        if (calc.eligibleSubtotal < minOrder)
          throw new BadRequestException(`Don chua dat toi thieu ${minOrder} cho ma nay.`);
        discountAmount = Math.min(calc.discount, subtotal);
        promoId = promo.id;
        promoCodeSnapshot = promo.code;
      }

      const shippingFee = 0;
      const total = subtotal + shippingFee - discountAmount;
      const order = await tx.order.create({
        data: {
          orderCode: orderCode(),
          userId,
          addressId: address.id,
          totalAmount: total,
          shippingFee,
          discountAmount,
          promoId,
          promoCode: promoCodeSnapshot,
          status: 'PENDING',
          paymentStatus: 'UNPAID',
          idempotencyKey,
          shippingAddressSnapshot: {
            receiverName: address.receiverName,
            phone: address.phone,
            address: address.address,
            province: address.province,
            district: address.district,
            ward: address.ward,
            note: dto.note,
          },
          items: { create: lines },
          payment: { create: { method: dto.paymentMethod, amount: total, status: 'UNPAID' } },
        },
        include: { items: true, payment: true },
      });
      if (promoId) {
        await tx.promoUsage.create({ data: { promoId, userId, orderId: order.id } });
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    });
  }

  async findMine(userId: string, query: ListOrdersQuery) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where = { userId, ...(query.status ? { status: query.status as never } : {}) };
    const [total, data] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: { items: true, payment: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(userId: string, roles: string[], id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: { include: { product: { select: { image: true } } } }, payment: true },
    });
    if (!order) throw new NotFoundException('Khong tim thay don hang.');
    const staff = roles.includes('ADMIN') || roles.includes('STAFF');
    if (!staff && order.userId !== userId) throw new ForbiddenException('Khong co quyen xem don hang nay.');
    return order;
  }

  async findAllAdmin(query: ListOrdersQuery) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where = query.status ? { status: query.status as never } : {};
    const [total, data] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: { items: true, payment: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  /** Chuyen trang thai xuoi. Huy don -> hoan kho trong transaction (idempotent). */
  async updateStatus(id: string, status: 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED') {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: { include: { product: { select: { image: true } } } } },
      });
      if (!order) throw new NotFoundException('Khong tim thay don hang.');
      if (order.status === 'CANCELLED') return order; // idempotent: huy 2 lan van 1 ket qua
      const flow: Record<string, string[]> = {
        PENDING: ['CONFIRMED', 'CANCELLED'],
        CONFIRMED: ['SHIPPING', 'CANCELLED'],
        SHIPPING: ['COMPLETED'],
        COMPLETED: [],
        CANCELLED: [],
      };
      if (!flow[order.status].includes(status))
        throw new BadRequestException(`Khong the chuyen tu ${order.status} sang ${status}.`);
      if (status === 'CANCELLED') {
        for (const item of order.items) {
          if (item.productId) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
        // Huy don hoan 1 luot promo (idempotent: xoa theo orderId).
        await tx.promoUsage.deleteMany({ where: { orderId: id } });
      }
      return tx.order.update({
        where: { id },
        data: { status },
        include: {
          items: { include: { product: { select: { image: true } } } },
          payment: true,
        },
      });
    });
  }

  /** Customer huy don cua minh (chi PENDING/CONFIRMED) + hoan kho. */
  async cancelMine(userId: string, id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Khong tim thay don hang.');
    if (order.userId !== userId) throw new ForbiddenException('Khong co quyen huy don hang nay.');
    return this.updateStatus(id, 'CANCELLED');
  }
}
