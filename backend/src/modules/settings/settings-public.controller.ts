import { Controller, Get } from '@nestjs/common';
import { SettingsService } from './settings.service';

/** Co public cho storefront (khong can dang nhap). */
@Controller('settings')
export class SettingsPublicController {
  constructor(private readonly settings: SettingsService) {}

  @Get('public')
  publicFlags() {
    return this.settings.publicFlags();
  }
}
