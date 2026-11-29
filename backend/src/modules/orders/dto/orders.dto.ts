import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CheckoutAddressDto {
  @IsString() receiverName!: string;
  @IsString() phone!: string;
  @IsString() address!: string;
  @IsOptional() @IsString() province?: string;
  @IsOptional() @IsString() district?: string;
  @IsOptional() @IsString() ward?: string;
}

export class CreateOrderDto {
  @IsString() addressId!: string;
  @IsIn(['COD', 'BANKING']) paymentMethod!: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsString() @MaxLength(30) promoCode?: string;
}

export class ListOrdersQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number = 20;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() scope?: string;
}

export class UpdateOrderStatusDto {
  @IsIn(['CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'])
  status!: 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
}
