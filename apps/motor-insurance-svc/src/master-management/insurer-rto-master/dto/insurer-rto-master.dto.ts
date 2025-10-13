import { PartialType } from '@nestjs/mapped-types';

export class CreateInsurerRtoDto {  
  iplInsurerId: string;
  iplRtoId?: string;
  insurerRtoId: string;
  rtoCode: string;
  rtoName: string;
  insurerRtoRegionId: string;
  rtoRegionId: string;
  insurerZoneId: string;
  rtoZoneId: string;
  insurerCityId: string;
  cityId: string;
  insurerDistrictId: string;
  districtId: string;
  insurerStateId: string;
  stateId: string;
}


export class UpdateInsurerRtoDto extends PartialType(CreateInsurerRtoDto) {}

