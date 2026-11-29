import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateProductDto, ListProductsQuery, UpdateProductDto } from './dto/products.dto';
import { ProductsService } from './products.service';

interface StaffRequest {
  user?: { roles?: string[] } | null;
}

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  /**
   * Public: chi thay ACTIVE. Staff (ADMIN/STAFF, nhan qua cookie + roles tu DB)
   * thay tat ca ke ca INACTIVE de quan ly (tat status khong lam mat record).
   */
  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  findAll(@Query() query: ListProductsQuery, @Req() req: StaffRequest) {
    const roles = req.user?.roles ?? [];
    const isStaff = roles.includes('ADMIN') || roles.includes('STAFF');
    return this.products.findAll(query, !isStaff);
  }

  /**
   * Proxy anh san pham hotlink ngoai (tranh CORS khi load truc tiep tu browser).
   * Public, chi cho phep http/https, chan host noi bo, gioi han 8MB, cache 1 ngay.
   * Dat truoc ':idOrSlug' de khong bi route param nuot.
   */
  @Get('image-proxy')
  async imageProxy(@Query('url') url: string, @Res() res: Response) {
    let target: URL;
    try {
      target = new URL(url);
    } catch {
      throw new BadRequestException('URL anh khong hop le.');
    }
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      throw new BadRequestException('Chi ho tro anh http/https.');
    }
    const host = target.hostname.toLowerCase();
    const blocked = /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|169\.254\.)/.test(host)
      || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    if (blocked) throw new BadRequestException('Host anh khong duoc phep.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const upstream = await fetch(target.toString(), {
        signal: controller.signal,
        headers: { 'User-Agent': 'ClothingStore/1.0' },
      });
      const contentType = upstream.headers.get('content-type') ?? '';
      if (!upstream.ok || !contentType.startsWith('image/')) {
        throw new BadRequestException('Khong tai duoc anh san pham.');
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
        throw new BadRequestException('Anh qua lon hoac rong.');
      }
      res.setHeader('Content-Type', contentType.split(';')[0]);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException('Khong tai duoc anh san pham.');
    } finally {
      clearTimeout(timer);
    }
  }

  @Get(':idOrSlug')
  findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.products.findOne(idOrSlug);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'STAFF')
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'STAFF')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto);
  }

  /** Soft delete: chuyen INACTIVE (khong xoa cung de giu lich su don hang). */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.products.remove(id);
  }
}
