import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/addresses.dto';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  findMine(userId: string) {
    return this.prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] });
  }

  /** Admin: liệt kê toàn bộ địa chỉ (kèm chủ sở hữu). */
  async findAllAdmin(query: { page?: number; limit?: number; search?: string }) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where = query.search
      ? {
          OR: [
            { receiverName: { contains: query.search, mode: 'insensitive' as const } },
            { phone: { contains: query.search } },
            { address: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [total, data] = await Promise.all([
      this.prisma.address.count({ where }),
      this.prisma.address.findMany({
        where,
        include: { user: { select: { id: true, email: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async create(userId: string, dto: CreateAddressDto) {
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      const count = await tx.address.count({ where: { userId } });
      return tx.address.create({
        data: { ...dto, userId, isDefault: dto.isDefault ?? count === 0 },
      });
    });
  }

  async update(userId: string, id: string, dto: UpdateAddressDto) {
    const existing = await this.prisma.address.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Khong tim thay dia chi.');
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.update({ where: { id }, data: dto });
    });
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.address.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Khong tim thay dia chi.');
    const used = await this.prisma.order.count({ where: { addressId: id } });
    if (used > 0) throw new ForbiddenException('Dia chi da dung trong don hang, khong the xoa.');
    await this.prisma.address.delete({ where: { id } });
    return { message: 'Da xoa dia chi.' };
  }
}
