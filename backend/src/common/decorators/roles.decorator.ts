import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
/** VD: @Roles('ADMIN') — Backend la noi quyet dinh quyen, khong tin role tu client. */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
