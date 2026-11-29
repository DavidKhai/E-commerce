import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface AdminLanguage {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

export interface SaveLanguageDto {
  code: string;
  name: string;
  isActive: boolean;
}

export interface TranslationRow {
  key: string;
  value: string;
}

function first<T>(obs: Observable<T>): Promise<T> {
  return firstValueFrom(obs);
}

/** Service RIÊNG của module languages/translations (ADMIN only). */
@Injectable()
export class LanguagesApiService {
  private readonly api = inject(ApiService);

  list(): Promise<AdminLanguage[]> {
    return first(this.api.get<AdminLanguage[]>('/languages'));
  }

  create(dto: SaveLanguageDto) {
    return this.api.post<AdminLanguage>('/languages', dto);
  }

  update(id: string, dto: Partial<SaveLanguageDto>) {
    return this.api.patch<AdminLanguage>(`/languages/${id}`, dto);
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/languages/${id}`);
  }

  keys(): Promise<string[]> {
    return first(this.api.get<string[]>('/translations/keys'));
  }

  values(languageCode: string): Promise<TranslationRow[]> {
    return first(this.api.get<TranslationRow[]>('/translations', { languageCode }));
  }

  setValue(key: string, languageCode: string, value: string) {
    return this.api.put<unknown>('/translations', { key, languageCode, value });
  }

  removeKey(key: string) {
    return this.api.delete<{ message: string }>(`/translations/${encodeURIComponent(key)}`);
  }
}
