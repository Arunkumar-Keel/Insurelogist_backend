import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsBoolean, IsNumber, IsOptional, IsString } from "class-validator";
 

export class CreateInsurerPincodeDto {

  @ApiProperty({ example: "IPC001", description: "Unique Insurer City ID" })
  @IsString()
  insurerCityId: string;
 @ApiProperty({ example: "CT0001", description: "IPL Pincode ID" })
  @IsString()
   iplPincodeId:string;   
    @ApiProperty({ example: "CT0001", description: "IPL Insurer ID" })
  @IsString()
  iplInsurerId: string; 
  @ApiProperty({ example: "CT001", description: "Relational City ID" })
  @IsString()
  cityId: string;

  @ApiProperty({ example: "IPD001", description: "Unique Insurer District ID" })
  @IsString()
  insurerDistrictId: string;

  @ApiProperty({ example: "D001", description: "Relational District ID" })
  @IsString()
  districtId: string;

  @ApiProperty({ example: "IPS001", description: "Unique Insurer State ID" })
  @IsString()
  insurerStateId: string;

  @ApiProperty({ example: "S001", description: "Relational State ID" })
  @IsString()
  stateId: string;

  @ApiProperty({ example: "IPC001", description: "Unique Insurer Country ID" })
  @IsString()
  insurerCountryId: string;

  @ApiProperty({ example: "C001", description: "Relational Country ID" })
  @IsString()
  countryId: string;

  @ApiProperty({ example: "600001", description: "The Pincode value" })
  @IsString()
  pinCode: string;

  @ApiProperty({ example: true, description: "Whether the Pincode is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateInsurerPincodeDto extends PartialType(CreateInsurerPincodeDto) { }
export class ListInsurerPincodeDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @IsNumber()
  limit?: number = 10;
}

