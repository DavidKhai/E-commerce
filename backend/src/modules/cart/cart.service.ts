import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

function effectivePrice(price: unknown, salePrice: unknown) {
  const base = Number(price);
  return salePrice == null ? base : Number(salePrice);
}

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreateCart(userId: string) {
    return this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  /** GET /api/cart — gia lay tu DB, khong tin gia tu client. */
  async getCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    const items = await this.prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { product: { select: { id: true, name: true, slug: true, price: true, salePrice: true, image: true, stock: true, status: true } } },
      orderBy: { cartId: 'asc' },
    });
    const lines = items.map((it) => {
      const unit = effectivePrice(it.product.price, it.product.salePrice);
      return {
        id: it.id,
        productId: it.productId,
        product: {
          id: it.product.id,
          name: it.product.name,
          slug: it.product.slug,
          price: unit,
          image: it.product.image,
        },
        quantity: it.quantity,
        lineTotal: unit * it.quantity,
        available: it.product.status === 'ACTIVE' ? it.product.stock : 0,
      };
    });
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    return { id: cart.id, userId, items: lines, subtotal, itemCount: lines.reduce((s, l) => s + l.quantity, 0) };
  }

  async addItem(userId: string, productId: string, quantity: number) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.status !== 'ACTIVE') throw new NotFoundException('San pham khong kha dung.');
    if (product.stock < quantity) throw new BadRequestException(`Chi con ${product.stock} san pham trong kho.`);
    const cart = await this.getOrCreateCart(userId);
    const existing = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });
    const nextQty = (existing?.quantity ?? 0) + quantity;
    if (product.stock < nextQty) throw new BadRequestException(`Chi con ${product.stock} san pham trong kho.`);
    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { quantity: nextQty },
      create: { cartId: cart.id, productId, quantity },
    });
    return this.getCart(userId);
  }

  async updateItem(userId: string, itemId: string, quantity: number) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id } });
    if (!item) throw new NotFoundException('Khong tim thay dong hang.');
    if (quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id: itemId } });
    } else {
      const product = await this.prisma.product.findUniqueOrThrow({ where: { id: item.productId } });
      if (product.stock < quantity) throw new BadRequestException(`Chi con ${product.stock} san pham trong kho.`);
      await this.prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
    }
    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreateCart(userId);
    await this.prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
    return this.getCart(userId);
  }

  async clear(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return { message: 'Da xoa gio hang.' };
  }

  /** Admin: liệt kê toàn bộ giỏ hàng (kèm món + chủ sở hữu). */
  async findAllAdmin(query: { page?: number; limit?: number }) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const [total, data] = await Promise.all([
      this.prisma.cart.count(),
      this.prisma.cart.findMany({
        include: {
          user: { select: { id: true, email: true, fullName: true } },
          items: { include: { product: { select: { id: true, name: true, price: true, salePrice: true } } } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }
}
