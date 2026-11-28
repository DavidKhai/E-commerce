import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

/**
 * Giai doan dau: COD + mo phong noi bo (BANKING danh dau PAID thu cong/webhook noi bo).
 * KHONG mo phong giao dich ngan hang that.
 */
@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOwned(orderId: string, userId: string, roles: string[]) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });
    if (!order) throw new NotFoundException('Khong tim thay don hang.');
    const staff = roles.includes('ADMIN') || roles.includes('STAFF');
    if (!staff && order.userId !== userId) throw new ForbiddenException('Khong co quyen.');
    if (!order.payment) throw new NotFoundException('Don hang chua co thong tin thanh toan.');
    return order;
  }

  getStatus(orderId: string, userId: string, roles: string[]) {
    return this.getOwned(orderId, userId, roles).then((o) => o.payment);
  }

  /** Admin: liệt kê thanh toán (lọc theo trạng thái). */
  async findAll(query: { page?: number; limit?: number; status?: string }) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where = query.status ? { status: query.status as never } : {};
    const [total, data] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        include: { order: { select: { id: true, orderCode: true, totalAmount: true, userId: true } } },
        orderBy: { order: { createdAt: 'desc' } },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  /** Webhook/confirm noi bo: chi ADMIN/STAFF duoc danh dau PAID (COD thu tien / doi soat BANKING). */
  async markPaid(orderId: string, transactionCode?: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { payment: true } });
    if (!order?.payment) throw new NotFoundException('Khong tim thay thanh toan.');
    if (order.payment.status === 'PAID') return order.payment;
    if (transactionCode) {
      const dup = await this.prisma.payment.findUnique({ where: { transactionCode } });
      if (dup && dup.orderId !== orderId) throw new BadRequestException('Ma giao dich da duoc su dung.');
    }
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.update({
        where: { orderId },
        data: { status: 'PAID', paidAt: new Date(), ...(transactionCode ? { transactionCode } : {}) },
      });
      await tx.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID' } });
      return payment;
    });
  }
}
