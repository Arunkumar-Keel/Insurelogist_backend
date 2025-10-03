import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralDistrictDto {
  stateId: string;
  iplStateId: string;
  name: string;
  displayName: string;
  active?: boolean;
  createdBy?: string;
}

export class UpdateGeneralDistrictDto extends PartialType(CreateGeneralDistrictDto) { }

export class SearchGeneralDistrictDto {
 
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
