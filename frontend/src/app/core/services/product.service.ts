import { Injectable, inject } from '@angular/core';
import { Page } from '../models/api.model';
import { CreateProductDto, Product, ProductQuery, UpdateProductDto } from '../models/product.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly api = inject(ApiService);

  list(query: ProductQuery = {}) {
    return this.api.get<Page<Product>>('/products', { ...query });
  }

  featured(limit = 8) {
    return this.list({ limit, sort: 'bestselling' });
  }

  newest(limit = 8) {
    return this.list({ limit, sort: 'newest' });
  }

  onSale(limit = 10) {
    return this.list({ limit, sort: 'newest', isSaleDay: true });
  }

  detail(idOrSlug: string) {
    return this.api.get<Product>(`/products/${idOrSlug}`);
  }

  create(dto: CreateProductDto) {
    return this.api.post<Product>('/products', dto);
  }

  update(id: string, dto: UpdateProductDto) {
    return this.api.patch<Product>(`/products/${id}`, dto);
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/products/${id}`);
  }
}
