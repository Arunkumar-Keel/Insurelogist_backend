import { PartialType } from '@nestjs/mapped-types';

export class CreateAddonsDto {
  iplInsurerId: string;
  iplAddonId: string;
  name: string;
  insAddonId: string;
  active?: boolean;
  
}
 
export class UpdateAddonsDto extends PartialType(CreateAddonsDto) { }

export class ListAddonsDto {
  page: number = 1;
  limit: number = 10;
  name?: string;
  active?: boolean;
  sortOrder?: 'asc' | 'desc';
}

export class SearchAddonsDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
