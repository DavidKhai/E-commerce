import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma.service';
import { ChangePasswordDto, LoginDto, RegisterDto } from './dto/auth.dto';

const ROLE_RANK: Record<string, number> = { CUSTOMER: 1, STAFF: 2, ADMIN: 3 };

/** Hien thi cho frontend cookie-based: { user } (khong bao gio tra token/hash). */
export function toAuthUser(raw: {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  userRoles: { role: { name: string } }[];
}) {
  const roles = raw.userRoles.map((ur) => ur.role.name);
  const role = roles.sort((a, b) => (ROLE_RANK[b] ?? 0) - (ROLE_RANK[a] ?? 0))[0] ?? 'CUSTOMER';
  return {
    id: raw.id,
    name: raw.fullName,
    email: raw.email,
    role,
    phone: raw.phone,
    avatarUrl: raw.avatarUrl,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private get cookieAccess(): string {
    return this.config.get('app.cookieAccess', 'access_token');
  }
  private get cookieRefresh(): string {
    return this.config.get('app.cookieRefresh', 'refresh_token');
  }
  private get cookieSecure(): boolean {
    return this.config.get<boolean>('app.cookieSecure', false);
  }

  private setCookies(res: Response, access: string, refresh: string, refreshExp: Date) {
    const base = { httpOnly: true, sameSite: 'lax' as const, secure: this.cookieSecure, path: '/' };
    res.cookie(this.cookieAccess, access, { ...base, maxAge: 15 * 60 * 1000 });
    res.cookie(this.cookieRefresh, refresh, { ...base, path: '/api/auth', expires: refreshExp });
  }

  private clearCookies(res: Response) {
    res.clearCookie(this.cookieAccess, { path: '/' });
    res.clearCookie(this.cookieRefresh, { path: '/api/auth' });
  }

  private signAccess(userId: string, email: string, roles: string[]) {
    return this.jwt.sign(
      { sub: userId, email, roles },
      { secret: this.config.getOrThrow('app.accessSecret'), expiresIn: 900 },
    );
  }

  private async issueRefresh(userId: string) {
    const raw = randomBytes(48).toString('hex');
    const tokenHash = createHash('sha256').update(raw).digest('hex');
    const expiresAt = new Date(Date.now() + Number(this.config.get('app.refreshExpiresIn', 604800)) * 1000);
    const record = await this.prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
    const token = this.jwt.sign(
      { sub: userId, jti: record.id },
      { secret: this.config.getOrThrow('app.refreshSecret'), expiresIn: Number(this.config.get('app.refreshExpiresIn', 604800)) },
    );
    return { token, record, expiresAt };
  }

  async register(dto: RegisterDto, res: Response) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email da duoc su dung.');
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const customer = await this.prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
    const user = await this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        passwordHash,
        phone: dto.phone,
        userRoles: { create: { roleId: customer.id } },
      },
      include: { userRoles: { include: { role: true } } },
    });
    const roles = user.userRoles.map((ur) => ur.role.name);
    const access = this.signAccess(user.id, user.email, roles);
    const refresh = await this.issueRefresh(user.id);
    this.setCookies(res, access, refresh.token, refresh.expiresAt);
    return { user: toAuthUser(user) };
  }

  async login(dto: LoginDto, res: Response) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { userRoles: { include: { role: true } } },
    });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException('Email hoac mat khau khong dung.');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Email hoac mat khau khong dung.');
    const roles = user.userRoles.map((ur) => ur.role.name);
    const access = this.signAccess(user.id, user.email, roles);
    const refresh = await this.issueRefresh(user.id);
    this.setCookies(res, access, refresh.token, refresh.expiresAt);
    return { user: toAuthUser(user) };
  }

  /** GET /auth/profile — tra user hien tai tu cookie. */
  async profile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { userRoles: { include: { role: true } } },
    });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException('Phien dang nhap het han.');
    return { user: toAuthUser(user) };
  }

  /** Rotation: thu hoi token cu, cap moi. Phat hien tai su dung -> thu hoi ca chuoi. */
  async refresh(req: { cookies?: Record<string, string> }, res: Response) {
    const raw = req.cookies?.[this.cookieRefresh];
    if (!raw) throw new UnauthorizedException('Thieu refresh token.');
    let payload: { sub: string; jti: string };
    try {
      payload = this.jwt.verify(raw, { secret: this.config.getOrThrow('app.refreshSecret') });
    } catch {
      throw new UnauthorizedException('Refresh token khong hop le.');
    }
    // Tim ban ghi theo jti, doi chieu hash de chong gia mao.
    const stored = await this.prisma.refreshToken.findUnique({
      where: { id: payload.jti },
      include: { user: { include: { userRoles: { include: { role: true } } } } },
    });
    const tokenHash = createHash('sha256').update(raw).digest('hex');
    if (!stored || stored.userId !== payload.sub || stored.tokenHash !== tokenHash)
      throw new UnauthorizedException('Refresh token khong hop le.');
    if (stored.revokedAt || stored.expiresAt < new Date()) {
      // Tai su dung token da thu hoi/het han: thu hoi toan bo chuoi cua user.
      await this.prisma.refreshToken.updateMany({
        where: { userId: payload.sub, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      this.clearCookies(res);
      throw new UnauthorizedException('Refresh token da bi thu hoi. Vui long dang nhap lai.');
    }
    const user = stored.user;
    if (user.status !== 'ACTIVE') throw new UnauthorizedException('Tai khoan da bi khoa.');
    const roles = user.userRoles.map((ur) => ur.role.name);
    const next = await this.issueRefresh(user.id);
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date(), replacedById: next.record.id },
    });
    const access = this.signAccess(user.id, user.email, roles);
    this.setCookies(res, access, next.token, next.expiresAt);
    return { user: toAuthUser(user) };
  }

  async logout(req: { cookies?: Record<string, string> }, res: Response) {
    const raw = req.cookies?.[this.cookieRefresh];
    if (raw) {
      try {
        const payload = this.jwt.verify<{ sub: string; jti: string }>(raw, {
          secret: this.config.getOrThrow('app.refreshSecret'),
        });
        await this.prisma.refreshToken.updateMany({
          where: { id: payload.jti, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      } catch {
        // Token hong van xoa cookie de client sach.
      }
    }
    this.clearCookies(res);
    return { message: 'Da dang xuat.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const ok = await bcrypt.compare(dto.oldPassword, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Mat khau cu khong dung.');
    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    // Doi mat khau -> thu hoi toan bo refresh tokens (dang nhap lai tren moi thiet bi).
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'Doi mat khau thanh cong. Vui long dang nhap lai.' };
  }
}
