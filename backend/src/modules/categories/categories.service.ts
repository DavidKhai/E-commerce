import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto, slugify } from './dto/categories.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(onlyActive = true) {
    return this.prisma.category.findMany({
      where: onlyActive ? { status: true } : {},
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { children: true, _count: { select: { products: true } } },
    });
    if (!category) throw new NotFoundException('Khong tim thay danh muc.');
    return category;
  }

  async create(dto: CreateCategoryDto) {
    const slug = dto.slug?.trim() || slugify(dto.name);
    try {
      return await this.prisma.category.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description,
          status: dto.status ?? true,
          parentId: dto.parentId,
        },
      });
    } catch {
      throw new ConflictException('Ten hoac slug danh muc da ton tai.');
    }
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.findOne(id);
    const slug = dto.slug?.trim() || (dto.name ? slugify(dto.name) : undefined);
    try {
      return await this.prisma.category.update({ where: { id }, data: { ...dto, slug } });
    } catch {
      throw new ConflictException('Ten hoac slug danh muc da ton tai.');
    }
  }

  async remove(id: string) {
    const count = await this.prisma.product.count({ where: { categoryId: id } });
    if (count > 0) throw new ConflictException('Danh muc con san pham, khong the xoa.');
    await this.prisma.category.delete({ where: { id } }).catch(() => {
      throw new NotFoundException('Khong tim thay danh muc.');
    });
    return { message: 'Da xoa danh muc.' };
  }
}
