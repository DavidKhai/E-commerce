import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /** GET /api/dashboard/overview — ADMIN/STAFF. */
  async overview() {
    const [revenue, ordersCount, usersCount, productsCount, lowStock] = await Promise.all([
      this.prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { in: ['CONFIRMED', 'SHIPPING', 'COMPLETED'] } },
      }),
      this.prisma.order.count(),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.product.count({ where: { status: 'ACTIVE' } }),
      this.prisma.product.count({ where: { status: 'ACTIVE', stock: { lt: 10 } } }),
    ]);
    const byStatus = await this.prisma.order.groupBy({ by: ['status'], _count: true });
    const topProducts = await this.prisma.orderItem.groupBy({
      by: ['productId', 'productNameSnapshot'],
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    });
    const recentOrders = await this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { items: true },
    });
    return {
      revenue: Number(revenue._sum.totalAmount ?? 0),
      ordersCount,
      usersCount,
      productsCount,
      lowStockCount: lowStock,
      ordersByStatus: byStatus.map((b) => ({ status: b.status, count: b._count })),
      topProducts: topProducts.map((t) => ({
        productId: t.productId,
        name: t.productNameSnapshot,
        quantity: t._sum.quantity ?? 0,
        revenue: Number(t._sum.subtotal ?? 0),
      })),
      recentOrders,
    };
  }

  /** GET /api/dashboard/revenue?from=&to= — doanh thu theo ngay. */
  async revenue(from?: string, to?: string) {
    const gte = from ? new Date(from) : new Date(Date.now() - 30 * 86400_000);
    const lte = to ? new Date(to) : new Date();
    const orders = await this.prisma.order.findMany({
      where: {
        createdAt: { gte, lte },
        status: { in: ['CONFIRMED', 'SHIPPING', 'COMPLETED'] },
      },
      select: { createdAt: true, totalAmount: true },
    });
    const byDay = new Map<string, { revenue: number; orders: number }>();
    for (const o of orders) {
      const day = o.createdAt.toISOString().slice(0, 10);
      const cur = byDay.get(day) ?? { revenue: 0, orders: 0 };
      cur.revenue += Number(o.totalAmount);
      cur.orders += 1;
      byDay.set(day, cur);
    }
    return {
      points: [...byDay.entries()]
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([date, v]) => ({ date, ...v })),
    };
  }
}
