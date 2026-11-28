import { Injectable } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * Nhu JwtAuthGuard nhung cho phep anonymous: khong co hoac sai JWT
 * thi req.user = null thay vi nem 401. Dung cho cac endpoint public
 * nhung muon hien thi day du hon khi nguoi goi la staff.
 */
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  override handleRequest<TUser>(err: unknown, user: TUser | false): TUser {
    if (err) throw err;
    // null luc runtime cho anonymous; controller doc req.user?.roles nen an toan.
    return (user || null) as TUser;
  }
}
