import { PartialType } from "@nestjs/mapped-types";

export class CreateInsurerCountryDto {
  gInsurerId: string;
  gCountryId: string;
  code: string;
  name: string;
  countryCode: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}

export class UpdateInsurerCountryDto extends PartialType(CreateInsurerCountryDto) {}




