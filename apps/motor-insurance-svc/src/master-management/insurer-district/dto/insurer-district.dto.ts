import { PartialType } from "@nestjs/mapped-types";

export class CreateInsurerDistrictDto {
  gInsurerId: string;
  gDistrictId: string;
  code: string;
  name: string;
  iStateId: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}

export class UpdateInsurerDistrictDto extends PartialType(CreateInsurerDistrictDto) {}
