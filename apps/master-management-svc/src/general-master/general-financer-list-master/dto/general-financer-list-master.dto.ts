import { PartialType } from '@nestjs/mapped-types';

export class CreateGeneralFinancerListDto {
  name: string;
  logo ?: string;
  sortOrder?: number;
  isActive?: boolean;
  createdBy?: string;
}
export class UpdateGeneralFinancerListDto extends PartialType(CreateGeneralFinancerListDto) {}

export class SearchGeneralFinancerListDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
export class ListGeneralFinancerListMasterDto{
    page?: number;
    limit?: number;
    name?: string;
    isActive?: boolean;
    isDeleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
}





