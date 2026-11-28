import { Body, Controller, ForbiddenException, Get, Headers, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateOrderDto, ListOrdersQuery, UpdateOrderStatusDto } from './dto/orders.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.orders.create(user.id, dto, idempotencyKey);
  }

  @Get()
  findMine(@CurrentUser() user: RequestUser, @Query() query: ListOrdersQuery) {
    // scope=all: admin liệt kê toàn bộ đơn (quyền kiểm tra tại đây, service không tin client).
    if (query.scope === 'all') {
      const staff = user.roles.includes('ADMIN') || user.roles.includes('STAFF');
      if (!staff) throw new ForbiddenException('Khong co quyen xem toan bo don hang.');
      return this.orders.findAllAdmin(query);
    }
    return this.orders.findMine(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.findOne(user.id, user.roles, id);
  }

  @Post(':id/cancel')
  cancelMine(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.cancelMine(user.id, id);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'STAFF')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orders.updateStatus(id, dto.status);
  }
}
