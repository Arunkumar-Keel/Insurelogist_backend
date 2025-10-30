import { PartialType } from '@nestjs/mapped-types';

export class CreateAddonsDto {
  gInsurerId: string;
  gAddonId: string;
  name: string;
  code : string;
  active?: boolean;
  gProductId:string;
  gPolicyTypeId: string;
  createdBy?: string;
  updatedBy?: string;
}
 
export class UpdateAddonsDto extends PartialType(CreateAddonsDto) { }

export class ListAddonsDto {
  page: number = 1;
  limit: number = 10;
  name?: string;
  active?: boolean;
  sortOrder?: 'asc' | 'desc';
  gProductId?:string;
  gPolicyTypeId?: string;
}

export class SearchAddonsDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
