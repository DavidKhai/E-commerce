import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateLanguageDto, SetTranslationDto, UpdateLanguageDto } from './dto/languages.dto';
import { LanguagesService } from './languages.service';

@Controller()
export class LanguagesController {
  constructor(private readonly languages: LanguagesService) {}

  /** Public: danh sach ngon ngu dang active cho language switcher. */
  @Get('languages/active')
  active() {
    return this.languages.listActive();
  }

  /** Public: bundle JSON { key: value } cho frontend. */
  @Get('i18n/:lang')
  bundle(@Param('lang') lang: string) {
    return this.languages.bundle(lang);
  }

  @Get('languages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  all() {
    return this.languages.listAll();
  }

  @Post('languages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  create(@Body() dto: CreateLanguageDto) {
    return this.languages.create(dto);
  }

  @Patch('languages/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() dto: UpdateLanguageDto) {
    return this.languages.update(id, dto);
  }

  @Delete('languages/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.languages.remove(id);
  }

  @Get('translations/keys')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  keys() {
    return this.languages.keys();
  }

  @Get('translations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  values(@Query('languageCode') languageCode: string) {
    return this.languages.values(languageCode);
  }

  @Put('translations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  set(@Body() dto: SetTranslationDto) {
    return this.languages.setTranslation(dto);
  }

  @Delete('translations/:key')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  removeKey(@Param('key') key: string) {
    return this.languages.removeKey(key);
  }
}
