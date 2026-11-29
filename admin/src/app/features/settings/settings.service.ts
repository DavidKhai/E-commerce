import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface AdminSetting {
  id: string;
  key: string;
  name: string;
  value: string;
  active: boolean;
}

export interface SaveSettingDto {
  name: string;
  value: string;
  active: boolean;
}

function first<T>(obs: Observable<T>): Promise<T> {
  return firstValueFrom(obs);
}

/** Service RIÊNG của module settings (ADMIN only). Khong co chuc nang xoa. */
@Injectable()
export class SettingsApiService {
  private readonly api = inject(ApiService);

  list(): Promise<AdminSetting[]> {
    return first(this.api.get<AdminSetting[]>('/settings'));
  }

  update(id: string, dto: Partial<SaveSettingDto>) {
    return this.api.patch<AdminSetting>(`/settings/${id}`, dto);
  }
}
