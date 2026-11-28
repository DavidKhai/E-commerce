import { Injectable, inject } from '@angular/core';
import { Address, CreateAddressDto, UpdateAddressDto } from '../models/order.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly api = inject(ApiService);

  list() {
    return this.api.get<Address[]>('/addresses');
  }

  create(dto: CreateAddressDto) {
    return this.api.post<Address>('/addresses', dto);
  }

  update(id: string, dto: UpdateAddressDto) {
    return this.api.patch<Address>(`/addresses/${id}`, dto);
  }

  remove(id: string) {
    return this.api.delete<{ message: string }>(`/addresses/${id}`);
  }
}
