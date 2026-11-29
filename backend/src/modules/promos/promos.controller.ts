import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreatePromoDto, ListPromosQuery, PreviewPromoDto, UpdatePromoDto } from './dto/promos.dto';
import { PromosService } from './promos.service';

@Controller('promos')
@UseGuards(JwtAuthGuard)
export class PromosController {
  constructor(private readonly promos: PromosService) {}

  @Post('preview')
  preview(@CurrentUser() user: RequestUser, @Body() dto: PreviewPromoDto) {
    return this.promos.preview(user.id, dto.code);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'STAFF')
  list(@Query() query: ListPromosQuery) {
    return this.promos.list(query);
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'STAFF')
  findOne(@Param('id') id: string) {
    return this.promos.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'STAFF')
  create(@Body() dto: CreatePromoDto) {
    return this.promos.create(dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'STAFF')
  update(@Param('id') id: string, @Body() dto: UpdatePromoDto) {
    return this.promos.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.promos.remove(id);
  }
}
