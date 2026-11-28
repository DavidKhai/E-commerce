export interface CartProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  image?: string | null;
}

export interface CartItem {
  id: string;
  productId: string;
  product: CartProduct;
  quantity: number;
  lineTotal: number;
  /** Tồn kho còn lại (0 khi sản phẩm ngừng kinh doanh). */
  available?: number;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}
