import { Injectable, inject } from '@angular/core';
import { Category, CreateCategoryDto, UpdateCategoryDto } from '../models/category.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly api = inject(ApiService);

  list() {
    return this.api.get<Category[]>('/categories');
  }

  detail(id: string) {
    return this.api.get<Category>(`/categories/${id}`);
  }

  create(dto: CreateCategoryDto) {
    return this.api.post<Category>('/categories', dto);
  }

  update(id: string, dto: UpdateCategoryDto) {
    return this.api.patch<Category>(`/categories/${id}`, dto);
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/categories/${id}`);
  }
}
