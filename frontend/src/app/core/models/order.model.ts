export interface Address {
  id: string;
  receiverName: string;
  phone: string;
  address: string;
  province?: string | null;
  district?: string | null;
  ward?: string | null;
  isDefault: boolean;
}

export interface CreateAddressDto {
  receiverName: string;
  phone: string;
  address: string;
  province?: string;
  district?: string;
  ward?: string;
  isDefault?: boolean;
}

export interface UpdateAddressDto extends Partial<CreateAddressDto> {}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface OrderItem {
  id: string;
  productId?: string | null;
  product?: { image?: string | null } | null;
  productNameSnapshot?: string;
  name?: string;
  productPriceSnapshot?: number;
  unitPrice?: number;
  price?: number;
  quantity: number;
  subtotal?: number;
  lineTotal?: number;
}

export interface Order {
  id: string;
  orderCode?: string;
  promoCode?: string | null;
  userId?: string;
  totalAmount?: number;
  total?: number;
  shippingFee: number;
  discountAmount?: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  payment?: { method: string; amount: number; status: PaymentStatus } | null;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateOrderDto {
  addressId: string;
  paymentMethod: 'COD' | 'BANKING';
  note?: string;
  promoCode?: string;
}
