import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateRoleDto, UpdateRoleDto } from './dto/roles.dto';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.role.findMany({
      orderBy: { id: 'asc' },
      include: { _count: { select: { users: true } } },
    });
  }

  async create(dto: CreateRoleDto) {
    try {
      return await this.prisma.role.create({ data: dto });
    } catch {
      throw new ConflictException('Role da ton tai.');
    }
  }

  async update(id: number, dto: UpdateRoleDto) {
    try {
      return await this.prisma.role.update({ where: { id }, data: dto });
    } catch {
      throw new NotFoundException('Khong tim thay role.');
    }
  }

  async remove(id: number) {
    const used = await this.prisma.userRole.count({ where: { roleId: id } });
    if (used > 0) throw new ConflictException('Role dang gan cho nguoi dung, khong the xoa.');
    await this.prisma.role.delete({ where: { id } }).catch(() => {
      throw new NotFoundException('Khong tim thay role.');
    });
    return { message: 'Da xoa role.' };
  }
}
