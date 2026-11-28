import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { toAuthUser } from '../auth/auth.service';
import { AdminUpdateUserDto, ListUsersQuery, UpdateUserDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Thong tin ca nhan (CUSTOMER): chi sua duoc ho ten/phone/avatar. */
  async updateMe(userId: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { fullName: dto.fullName, phone: dto.phone, avatarUrl: dto.avatarUrl },
      include: { userRoles: { include: { role: true } } },
    });
    return { user: toAuthUser(user) };
  }

  async findAll(query: ListUsersQuery) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where = query.search
      ? { OR: [{ email: { contains: query.search } }, { fullName: { contains: query.search } }] }
      : {};
    const [total, rows] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        include: { userRoles: { include: { role: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      // toAuthUser chi lay cac truong an toan (khong bao gom passwordHash).
      data: rows.map((u) => ({ ...toAuthUser(u), status: u.status })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { userRoles: { include: { role: true } }, addresses: true },
    });
    if (!user) throw new NotFoundException('Khong tim thay nguoi dung.');
    const { user: safe } = { user: toAuthUser(user) };
    return { ...safe, status: user.status, addresses: user.addresses };
  }

  async adminUpdate(id: string, dto: AdminUpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { fullName: dto.fullName, phone: dto.phone, avatarUrl: dto.avatarUrl, email: dto.email },
      include: { userRoles: { include: { role: true } } },
    }).catch(() => {
      throw new NotFoundException('Khong tim thay nguoi dung.');
    });
    return { user: toAuthUser(user) };
  }

  /** Khoa/mo tai khoan + thu hoi refresh tokens khi khoa. */
  async setLocked(id: string, locked: boolean, actorId: string, actorRoles: string[]) {
    if (id === actorId) throw new ForbiddenException('Khong the tu khoa tai khoan cua minh.');
    if (locked && !actorRoles.includes('ADMIN')) throw new ForbiddenException('Chi ADMIN duoc khoa tai khoan.');
    const user = await this.prisma.user.update({
      where: { id },
      data: { status: locked ? 'LOCKED' : 'ACTIVE' },
      include: { userRoles: { include: { role: true } } },
    }).catch(() => {
      throw new NotFoundException('Khong tim thay nguoi dung.');
    });
    if (locked) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { user: toAuthUser(user), status: user.status };
  }

  /** Phan quyen (ADMIN). Khong cho phep tu go quyen ADMIN cua minh. */
  async setRoles(id: string, roles: string[], actorId: string) {
    if (id === actorId && !roles.includes('ADMIN'))
      throw new ForbiddenException('Khong the tu go quyen ADMIN cua minh.');
    const dbRoles = await this.prisma.role.findMany({ where: { name: { in: roles } } });
    if (dbRoles.length !== roles.length) throw new NotFoundException('Role khong ton tai.');
    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId: id } }),
      this.prisma.userRole.createMany({ data: dbRoles.map((r) => ({ userId: id, roleId: r.id })) }),
    ]);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      include: { userRoles: { include: { role: true } } },
    });
    return { user: toAuthUser(user) };
  }

  async remove(id: string, actorId: string) {
    if (id === actorId) throw new ForbiddenException('Khong the xoa chinh minh.');
    await this.prisma.user.delete({ where: { id } }).catch(() => {
      throw new NotFoundException('Khong tim thay nguoi dung.');
    });
    return { message: 'Da xoa nguoi dung.' };
  }
}
