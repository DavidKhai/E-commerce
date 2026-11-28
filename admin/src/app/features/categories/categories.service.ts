import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  status: boolean;
  parentId?: string | null;
}

/** Service RIÊNG của module categories: CRUD danh mục. */
@Injectable()
export class CategoriesApiService {
  private readonly api = inject(ApiService);

  list() {
    return this.api.get<AdminCategory[]>('/categories');
  }

  create(dto: { name: string; description?: string; status?: boolean }) {
    return this.api.post<AdminCategory>('/categories', dto);
  }

  update(id: string, dto: { name?: string; slug?: string; description?: string; status?: boolean }) {
    return this.api.patch<AdminCategory>(`/categories/${id}`, dto);
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/categories/${id}`);
  }
}
