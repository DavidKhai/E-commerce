import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../database/prisma.service';
import { cookieNames } from '../cookies';

export interface JwtPayload {
  sub: string;
  email: string;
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
    return { id: user.id, email: user.email, roles: user.userRoles.map((ur) => ur.role.name) };
  }
}
