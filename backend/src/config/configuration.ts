import { Type, plainToInstance } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Min, validateSync } from 'class-validator';
import { registerAs } from '@nestjs/config';

class EnvVars {
  @IsNotEmpty() @IsString() DATABASE_URL!: string;
  @IsNotEmpty() @IsString() JWT_ACCESS_SECRET!: string;
  @IsNotEmpty() @IsString() JWT_REFRESH_SECRET!: string;
  @Type(() => Number) @IsInt() @Min(60) JWT_ACCESS_EXPIRES_IN = 900;
  @Type(() => Number) @IsInt() @Min(3600) JWT_REFRESH_EXPIRES_IN = 604800;
}

export function validateEnv(config: Record<string, unknown>) {
  const vars = plainToInstance(EnvVars, config, { enableImplicitConversion: true });
  const errors = validateSync(vars, { skipMissingProperties: false });
  if (errors.length > 0) throw new Error(`Thieu/sai bien moi truong: ${errors.toString()}`);
  return vars;
}

export default registerAs('app', () => ({
  port: Number(process.env.PORT ?? 3000),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:4200',
  adminUrl: process.env.ADMIN_FRONTEND_URL ?? 'http://localhost:4201',
  accessSecret: process.env.JWT_ACCESS_SECRET as string,
  refreshSecret: process.env.JWT_REFRESH_SECRET as string,
  accessExpiresIn: Number(process.env.JWT_ACCESS_EXPIRES_IN ?? 900),
  refreshExpiresIn: Number(process.env.JWT_REFRESH_EXPIRES_IN ?? 604800),
  cookieAccess: process.env.AUTH_COOKIE_ACCESS ?? 'access_token',
  cookieRefresh: process.env.AUTH_COOKIE_REFRESH ?? 'refresh_token',
  cookieSecure: (process.env.COOKIE_SECURE ?? 'false') === 'true',
}));
