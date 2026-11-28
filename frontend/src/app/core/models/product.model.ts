import { Category } from './category.model';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  /** Giá bán hiện tại (đã trừ khuyến mãi nếu có). */
  price: number;
  /** Giá gốc gạch ngang khi có khuyến mãi. */
  compareAtPrice?: number | null;
  salePrice?: number | null;
  effectivePrice?: number;
  sku?: string | null;
  image?: string | null;
  images: string[];
  stock: number;
  isActive: boolean;
  status?: string;
  isSaleDay?: boolean;
  categoryId: string;
  category?: Pick<Category, 'id' | 'name' | 'slug'>;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQuery {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'bestselling';
  page?: number;
  limit?: number;
  isSaleDay?: boolean;
}

export interface CreateProductDto {
  name: string;
  slug?: string;
  description?: string;
  price: number;
  salePrice?: number;
  sku?: string;
  image?: string;
  stock?: number;
  categoryId: string;
}

export interface UpdateProductDto extends Partial<CreateProductDto> {
  isActive?: boolean;
}
