import { PartialType } from '@nestjs/mapped-types';

export class CreateGeneralFinancerListDto {
  name: string;
  sortOrder?: number;
  active?: boolean;
  createdBy?: string;
}
export class UpdateGeneralFinancerListDto extends PartialType(CreateGeneralFinancerListDto) {}

export class SearchGeneralFinancerListDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}





