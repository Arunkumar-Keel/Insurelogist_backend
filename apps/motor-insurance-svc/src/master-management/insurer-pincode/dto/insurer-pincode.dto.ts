import { PartialType } from "@nestjs/mapped-types";

export class CreateInsurerPincodeDto {
  gInsurerId: string;
  gPincodeId: string;
  code: string;        
  pinCode: string;   
  iCityId: string;     
  isActive?: boolean;
  isDeleted?: boolean;
}

export class UpdateInsurerPincodeDto extends PartialType(CreateInsurerPincodeDto) {
  updatedBy?: string;
  deletedBy?: string;
}
