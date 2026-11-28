export type UserRole = 'ADMIN' | 'STAFF' | 'CUSTOMER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  avatarUrl?: string | null;
  status?: 'ACTIVE' | 'LOCKED';
  createdAt: string;
  updatedAt: string;
}

/** Backend đặt session/refresh trong HttpOnly cookie; body chỉ trả về user. */
export interface AuthUserResponse {
  user: User;
}
