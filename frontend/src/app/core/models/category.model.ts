export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  status: boolean;
  parentId?: string | null;
}

export interface CreateCategoryDto {
  name: string;
  slug?: string;
  description?: string;
  status?: boolean;
  parentId?: string;
}

export interface UpdateCategoryDto extends Partial<CreateCategoryDto> {}
