import { PartialType } from "@nestjs/mapped-types";

export class CreateInsurerDistrictDto {
  iplDistrictId: string;
  stateId: string;
  insurerStateId: string;
  insurerDistrictId: string;
  name: string;
  active?: boolean;
}

export class UpdateInsurerDistrictDto extends PartialType(CreateInsurerDistrictDto) {}