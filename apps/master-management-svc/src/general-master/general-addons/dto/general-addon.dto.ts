import { PartialType } from '@nestjs/mapped-types';

export class CreateAddonsDto {
  name: string;
  description: string;
  autoApply: boolean;
  mandatory: boolean;
  active?: boolean;
  productId: string;
  policyTypeId: string;
  iplPolicyTypeId: string;
}

export class UpdateAddonsDto extends PartialType(CreateAddonsDto) { }

export class ListAddonsDto {
  page: number = 1;
  limit: number = 10;
  name?: string;
  active?: boolean;
  mandatory?: boolean;
  productId?: string;
  policyTypeId?: string;
  iplPolicyTypeId?: string;
  sortOrder?: 'asc' | 'desc';
}

export class SearchAddonsDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
