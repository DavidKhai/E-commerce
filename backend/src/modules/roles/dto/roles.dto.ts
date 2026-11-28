import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRoleDto {
  @IsString() @IsNotEmpty() @MaxLength(30) name!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
}

export class UpdateRoleDto {
  @IsOptional() @IsString() @MaxLength(30) name?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
}
