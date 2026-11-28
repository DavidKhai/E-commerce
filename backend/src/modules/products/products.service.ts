import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { slugify } from '../categories/dto/categories.dto';
import { CreateProductDto, ListProductsQuery, UpdateProductDto } from './dto/products.dto';

/** Map DB -> response khop frontend (price/salePrice/images/isActive) + field MASTER. */
export function toProductDto(p: {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: unknown;
  salePrice: unknown;
  sku: string | null;
  image: string | null;
  stock: number;
  status: string;
  isSaleDay: boolean;
  categoryId: string;
  createdAt: Date;
  updatedAt: Date;
  category?: { id: string; name: string; slug: string } | null;
}) {
  const basePrice = Number(p.price);
  const salePrice = p.salePrice == null ? null : Number(p.salePrice);
  const price = salePrice ?? basePrice;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price,
    compareAtPrice: salePrice == null ? null : basePrice,
    salePrice,
    effectivePrice: price,
    sku: p.sku,
    image: p.image,
    images: p.image ? [p.image] : [],
    stock: p.stock,
    isActive: p.status === 'ACTIVE',
    status: p.status,
    isSaleDay: p.isSaleDay,
    categoryId: p.categoryId,
    category: p.category ?? undefined,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListProductsQuery, onlyActive = true) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where: Prisma.ProductWhereInput = {};
    if (onlyActive) {
      where.status = 'ACTIVE';
      where.category = { status: true };
    }
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.minPrice != null || query.maxPrice != null) {
      where.price = {
        ...(query.minPrice != null ? { gte: query.minPrice } : {}),
        ...(query.maxPrice != null ? { lte: query.maxPrice } : {}),
      };
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { sku: { contains: query.search } },
      ];
    }
    if (query.isSaleDay != null) where.isSaleDay = query.isSaleDay;
    if (query.sort === 'bestselling') return this.findBestselling(query, where);
    const orderBy: Prisma.ProductOrderByWithRelationInput =
      query.sort === 'price_asc'
        ? { price: 'asc' }
        : query.sort === 'price_desc'
          ? { price: 'desc' }
          : { createdAt: 'desc' };
    const [total, rows] = await Promise.all([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        include: { category: { select: { id: true, name: true, slug: true } } },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      data: rows.map(toProductDto),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Top san pham ban chay: xep theo tong so luong da ban (tru don CANCELLED).
   * Thieu hang thi bu bang san pham moi nhat cho du limit.
   */
  private async findBestselling(query: ListProductsQuery, where: Prisma.ProductWhereInput) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const ranked = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      where: { productId: { not: null }, order: { status: { not: 'CANCELLED' } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: page * limit,
    });
    const rankedIds = ranked.map((r) => r.productId).filter((id): id is string => !!id);
    const rows = rankedIds.length
      ? await this.prisma.product.findMany({
          where: { ...where, id: { in: rankedIds } },
          include: { category: { select: { id: true, name: true, slug: true } } },
        })
      : [];
    const byId = new Map(rows.map((r) => [r.id, r]));
    const ordered = rankedIds.map((id) => byId.get(id)).filter((r) => r !== undefined);
    if (ordered.length < limit) {
      const extraWhere: Prisma.ProductWhereInput = rankedIds.length
        ? { ...where, id: { notIn: rankedIds } }
        : where;
      const extra = await this.prisma.product.findMany({
        where: extraWhere,
        include: { category: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
        take: limit - ordered.length,
      });
      ordered.push(...extra);
    }
    const [total, paged] = [
      await this.prisma.product.count({ where }),
      ordered.slice((page - 1) * limit, page * limit),
    ];
    return {
      data: paged.map(toProductDto),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(idOrSlug: string) {
    const product = await this.prisma.product.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: { category: { select: { id: true, name: true, slug: true, status: true } } },
    });
    if (!product || product.status !== 'ACTIVE' || product.category?.status === false) {
      throw new NotFoundException('Khong tim thay san pham.');
    }
    return toProductDto(product);
  }

  async create(dto: CreateProductDto) {
    const slug = dto.slug?.trim() || slugify(dto.name);
    try {
      const product = await this.prisma.product.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description,
          price: dto.price,
          salePrice: dto.salePrice,
          sku: dto.sku,
          image: dto.image,
          stock: dto.stock ?? 0,
          categoryId: dto.categoryId,
          status: 'ACTIVE',
        },
        include: { category: { select: { id: true, name: true, slug: true } } },
      });
      return toProductDto(product);
    } catch {
      throw new ConflictException('Slug hoac SKU da ton tai, hoac danh muc khong hop le.');
    }
  }

  async update(id: string, dto: UpdateProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Khong tim thay san pham.');
    const slug = dto.slug?.trim() || (dto.name ? slugify(dto.name) : undefined);
    const { isActive, ...rest } = dto;
    try {
      const product = await this.prisma.product.update({
        where: { id },
        data: {
          ...rest,
          ...(slug ? { slug } : {}),
          ...(isActive != null ? { status: isActive ? 'ACTIVE' : 'INACTIVE' } : {}),
        },
        include: { category: { select: { id: true, name: true, slug: true } } },
      });
      return toProductDto(product);
    } catch {
      throw new ConflictException('Slug hoac SKU da ton tai.');
    }
  }

  async remove(id: string) {
    await this.prisma.product.update({ where: { id }, data: { status: 'INACTIVE' } }).catch(() => {
      throw new NotFoundException('Khong tim thay san pham.');
    });
    return { message: 'Da an san pham (soft delete).' };
  }
}
