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
import { SettingsService } from '../settings/settings.service';
import { cookieNames, CookiePair } from './cookies';
import { ChangePasswordDto, LoginDto, RegisterDto } from './dto/auth.dto';

interface RequestLike {
  cookies?: Record<string, string>;
  headers?: Record<string, string | string[] | undefined>;
}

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
    private readonly settings: SettingsService,
  ) {}

  private baseCookies(): CookiePair {
    return {
      access: this.config.get('app.cookieAccess', 'access_token'),
      refresh: this.config.get('app.cookieRefresh', 'refresh_token'),
    };
  }

  /** Chọn cặp cookie theo Origin: admin console dùng cặp riêng, còn lại dùng cặp mặc định. */
  private cookiesFor(origin: string | string[] | undefined): CookiePair {
    return cookieNames(origin, this.baseCookies(), this.config.get<string>('app.adminUrl', ''));
  }

  private static originOf(req: RequestLike): string | string[] | undefined {
    return req.headers?.origin;
  }

  private get cookieSecure(): boolean {
    return this.config.get<boolean>('app.cookieSecure', false);
  }

  private setCookies(
    res: Response,
    access: string,
    refresh: string,
    refreshExp: Date,
    names: CookiePair,
    accessTtlMs: number,
  ) {
    const base = { httpOnly: true, sameSite: 'lax' as const, secure: this.cookieSecure, path: '/' };
    res.cookie(names.access, access, { ...base, maxAge: accessTtlMs });
    res.cookie(names.refresh, refresh, { ...base, path: '/api/auth', expires: refreshExp });
  }

  /**
   * TTL access token (giay). Storefront lay tu setting `timelogin` (phut);
   * admin console giu mac dinh 15 phut. Frontend khong tu refresh nen day
   * chinh la thoi gian login thuc te: het han -> 401 -> client tu dang xuat.
   */
  private async sessionTtlSec(origin: string | string[] | undefined): Promise<number> {
    const names = this.cookiesFor(origin);
    if (names.access !== this.baseCookies().access) return 15 * 60; // admin console
    const minutes = await this.settings.loginMinutes();
    return minutes * 60;
  }

  private clearCookies(res: Response, names: CookiePair) {
    res.clearCookie(names.access, { path: '/' });
    res.clearCookie(names.refresh, { path: '/api/auth' });
  }

  /** jti = id cua refresh-token session cap kem: revoke session -> access token het hieu luc ngay. */
  private signAccess(userId: string, email: string, roles: string[], jti: string, expiresInSec: number) {
    return this.jwt.sign(
      { sub: userId, email, roles, jti },
      { secret: this.config.getOrThrow('app.accessSecret'), expiresIn: expiresInSec },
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

  async register(dto: RegisterDto, res: Response, origin?: string | string[]) {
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
    const ttl = await this.sessionTtlSec(origin);
    const refresh = await this.issueRefresh(user.id);
    const access = this.signAccess(user.id, user.email, roles, refresh.record.id, ttl);
    this.setCookies(res, access, refresh.token, refresh.expiresAt, this.cookiesFor(origin), ttl * 1000);
    return { user: toAuthUser(user) };
  }

  async login(dto: LoginDto, res: Response, origin?: string | string[]) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { userRoles: { include: { role: true } } },
    });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException('Email hoac mat khau khong dung.');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Email hoac mat khau khong dung.');
    const roles = user.userRoles.map((ur) => ur.role.name);
    const ttl = await this.sessionTtlSec(origin);
    const refresh = await this.issueRefresh(user.id);
    const access = this.signAccess(user.id, user.email, roles, refresh.record.id, ttl);
    this.setCookies(res, access, refresh.token, refresh.expiresAt, this.cookiesFor(origin), ttl * 1000);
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
  async refresh(req: RequestLike, res: Response) {
    const names = this.cookiesFor(AuthService.originOf(req));
    const raw = req.cookies?.[names.refresh];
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
      this.clearCookies(res, names);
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
    const ttl = await this.sessionTtlSec(AuthService.originOf(req));
    const access = this.signAccess(user.id, user.email, roles, next.record.id, ttl);
    this.setCookies(res, access, next.token, next.expiresAt, names, ttl * 1000);
    return { user: toAuthUser(user) };
  }

  async logout(req: RequestLike, res: Response) {
    const names = this.cookiesFor(AuthService.originOf(req));
    const raw = req.cookies?.[names.refresh];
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
    this.clearCookies(res, names);
    return { message: 'Da dang xuat.' };
  }

  /** Admin: liệt kê refresh tokens (kèm chủ sở hữu) để giám sát/thu hồi. */
  async listRefreshTokens(query: { page?: number; limit?: number }) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const [total, data] = await Promise.all([
      this.prisma.refreshToken.count(),
      this.prisma.refreshToken.findMany({
        include: { user: { select: { id: true, email: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  /** Admin: thu hồi 1 refresh token (đăng xuất phiên đó). */
  async revokeRefreshToken(id: string) {
    await this.prisma.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'Da thu hoi token.' };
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
