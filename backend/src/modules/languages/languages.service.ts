import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateLanguageDto, SetTranslationDto, UpdateLanguageDto } from './dto/languages.dto';

/**
 * Quan ly ngon ngu + chuoi dich (i18n runtime cho frontend).
 * Luat bat bien: LUON co it nhat 1 language dang active.
 */
@Injectable()
export class LanguagesService {
  constructor(private readonly prisma: PrismaService) {}

  listAll() {
    return this.prisma.language.findMany({ orderBy: { code: 'asc' } });
  }

  listActive() {
    return this.prisma.language.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } });
  }

  async create(dto: CreateLanguageDto) {
    const code = dto.code.trim().toLowerCase();
    try {
      return await this.prisma.language.create({ data: { code, name: dto.name, isActive: dto.isActive } });
    } catch {
      throw new ConflictException('Language code already exists.');
    }
  }

  async update(id: string, dto: UpdateLanguageDto) {
    const existing = await this.prisma.language.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Language not found.');
    if (dto.isActive === false && existing.isActive) {
      const others = await this.prisma.language.count({ where: { isActive: true, id: { not: id } } });
      if (others === 0) throw new ConflictException('At least one language must stay active.');
    }
    const code = dto.code?.trim().toLowerCase();
    try {
      return await this.prisma.language.update({ where: { id }, data: { ...dto, ...(code ? { code } : {}) } });
    } catch {
      throw new ConflictException('Language code already exists.');
    }
  }

  async remove(id: string) {
    const existing = await this.prisma.language.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Language not found.');
    if (existing.isActive) {
      const others = await this.prisma.language.count({ where: { isActive: true, id: { not: id } } });
      if (others === 0) throw new ConflictException('At least one language must stay active.');
    }
    await this.prisma.language.delete({ where: { id } });
    return { message: 'Language deleted.' };
  }

  async keys(): Promise<string[]> {
    const rows = await this.prisma.translation.findMany({ select: { key: true }, distinct: ['key'] });
    return rows.map((r) => r.key).sort();
  }

  async values(languageCode: string): Promise<{ key: string; value: string }[]> {
    if (!languageCode) throw new NotFoundException('Language not found.');
    const lang = await this.prisma.language.findUnique({ where: { code: languageCode } });
    if (!lang) throw new NotFoundException('Language not found.');
    const rows = await this.prisma.translation.findMany({
      where: { languageId: lang.id },
      select: { key: true, value: true },
    });
    return rows;
  }

  async setTranslation(dto: SetTranslationDto) {
    const lang = await this.prisma.language.findUnique({ where: { code: dto.languageCode } });
    if (!lang) throw new NotFoundException('Language not found.');
    return this.prisma.translation.upsert({
      where: { key_languageId: { key: dto.key.trim(), languageId: lang.id } },
      update: { value: dto.value },
      create: { key: dto.key.trim(), languageId: lang.id, value: dto.value },
    });
  }

  async removeKey(key: string) {
    await this.prisma.translation.deleteMany({ where: { key } });
    return { message: 'Key deleted.' };
  }

  /** Bundle JSON public cho frontend: { key: value }. Chi ngon ngu dang active. */
  async bundle(languageCode: string): Promise<Record<string, string>> {
    const lang = await this.prisma.language.findUnique({ where: { code: languageCode } });
    if (!lang || !lang.isActive) throw new NotFoundException('Language not available.');
    const rows = await this.prisma.translation.findMany({ where: { languageId: lang.id } });
    const dict: Record<string, string> = {};
    for (const r of rows) dict[r.key] = r.value;
    return dict;
  }
}
