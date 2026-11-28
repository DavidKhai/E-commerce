import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @IsNotEmpty() @MaxLength(100) fullName!: string;
  @IsEmail() @MaxLength(255) email!: string;
  @IsString() @MinLength(6) @MaxLength(100) password!: string;
  @IsOptional() @IsString() @MaxLength(20) phone?: string;
}

export class LoginDto {
  @IsEmail() @MaxLength(255) email!: string;
  @IsString() @IsNotEmpty() @MaxLength(100) password!: string;
}

export class ChangePasswordDto {
  @IsString() @IsNotEmpty() oldPassword!: string;
  @IsString() @MinLength(6) @MaxLength(100) newPassword!: string;
}
