import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UpdateSettingDto } from './dto/settings.dto';
import { SettingsService } from './settings.service';

/** Quan ly settings van hanh (ADMIN only). Khong co API xoa. */
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('settings')
  all() {
    return this.settings.listAll();
  }

  @Patch('settings/:id')
  update(@Param('id') id: string, @Body() dto: UpdateSettingDto) {
    return this.settings.update(id, dto);
  }
}
