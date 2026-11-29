import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../database/prisma.service';
import { cookieNames } from '../cookies';

export interface JwtPayload {
  sub: string;
  email: string;
  /** Id cua refresh-token session cap kem access token (co tu ban phat hanh moi). */
  jti?: string;
}

/** Doc access JWT tu HttpOnly cookie. Nap roles that tu DB (khong tin client). */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          const base = {
            access: config.get('app.cookieAccess', 'access_token'),
            refresh: config.get('app.cookieRefresh', 'refresh_token'),
          };
          const names = cookieNames(
            req?.headers?.origin,
            base,
            config.get<string>('app.adminUrl', ''),
          );
          return req?.cookies?.[names.access] ?? null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('app.accessSecret'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { userRoles: { include: { role: true } } },
    });
    if (!user || user.status !== 'ACTIVE') return null;
    // Revoke co hieu luc ngay ca khi access token chua het han: access token gan
    // voi 1 refresh-token session (jti). Session bi thu hoi/het han -> 401 de
    // client tu dang xuat (F5 hay goi API tiep theo deu bi day ve trang login).
    if (payload.jti) {
      const session = await this.prisma.refreshToken.findUnique({ where: { id: payload.jti } });
      if (!session || session.userId !== user.id || session.revokedAt || session.expiresAt < new Date()) {
        throw new UnauthorizedException('Phien dang nhap het han.');
      }
    } else {
      // Access token cu (cap truoc khi co jti): chap nhan neu user con it nhat 1 refresh token kha dung.
      const usable = await this.prisma.refreshToken.count({
        where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
      });
      if (usable === 0) throw new UnauthorizedException('Phien dang nhap het han.');
    }
    return {
      id: user.id,
      email: user.email,
      roles: user.userRoles.map((ur) => ur.role.name),
      ...(payload.jti ? { jti: payload.jti } : {}),
    };
  }
}
