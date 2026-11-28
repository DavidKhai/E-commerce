import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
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
