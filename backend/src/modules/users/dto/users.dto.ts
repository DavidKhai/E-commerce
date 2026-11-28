import { IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateUserDto {
  @IsOptional() @IsString() @MaxLength(100) fullName?: string;
  @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @IsOptional() @IsString() @MaxLength(500) avatarUrl?: string;
}

export class LockUserDto {
  @IsBoolean() locked!: boolean;
}

export class SetRolesDto {
  @IsArray() @IsIn(['ADMIN', 'STAFF', 'CUSTOMER'], { each: true }) roles!: string[];
}

export class ListUsersQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number = 20;
  @IsOptional() @IsString() search?: string;
}

export class AdminUpdateUserDto extends UpdateUserDto {
  @IsOptional() @IsEmail() email?: string;
}
