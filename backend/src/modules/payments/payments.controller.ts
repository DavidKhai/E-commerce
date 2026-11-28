import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { PaymentsService } from './payments.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('payments')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'STAFF')
  findAll(@Query() query: { page?: number; limit?: number; status?: string }) {
    return this.payments.findAll(query);
  }

  @Get('orders/:id/payment')
  getStatus(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.payments.getStatus(id, user.id, user.roles);
  }

  /** Chi ADMIN/STAFF: xac nhan da thu tien (COD) / doi soat (BANKING). */
  @Patch('payments/:orderId/paid')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'STAFF')
  markPaid(@Param('orderId') orderId: string, @Body() body: { transactionCode?: string }) {
    return this.payments.markPaid(orderId, body?.transactionCode);
  }
}
