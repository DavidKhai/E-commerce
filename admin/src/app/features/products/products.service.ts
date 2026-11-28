import { Injectable, inject } from '@angular/core';
import { ApiService, Page } from '../../core/services/api.service';

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  compareAtPrice?: number | null;
  salePrice?: number | null;
  sku?: string | null;
  image?: string | null;
  stock: number;
  isActive: boolean;
  isSaleDay: boolean;
  categoryId: string;
  category?: { id: string; name: string; slug: string };
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductQuery {
  search?: string;
  categoryId?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface ProductCategoryOption {
  id: string;
  name: string;
}

export interface SaveProductDto {
  name: string;
  categoryId: string;
  description?: string;
  price: number;
  salePrice?: number;
  sku?: string;
  image?: string;
  stock: number;
  isActive?: boolean;
  isSaleDay?: boolean;
}

/** Service RIÊNG của module products: CRUD sản phẩm (không share với module khác). */
@Injectable()
export class ProductsApiService {
  private readonly api = inject(ApiService);

  list(query: AdminProductQuery = {}) {
    return this.api.get<Page<AdminProduct>>('/products', { ...query });
  }

  /** Danh sách danh mục cho dropdown (tự gọi API, không dùng service module khác). */
  listCategories() {
    return this.api.get<ProductCategoryOption[]>('/categories');
  }

  create(dto: SaveProductDto) {
    return this.api.post<AdminProduct>('/products', dto);
  }

  update(id: string, dto: Partial<SaveProductDto>) {
    return this.api.patch<AdminProduct>(`/products/${id}`, dto);
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/products/${id}`);
  }
}
