import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";
 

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
    @Type(() => Number)
    @IsNumber()
    page?: number = 0;
  
    @ApiProperty({ example: 10, description: "Items per page", required: false })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    limit?: number = 0;
    @ApiProperty({
      example: 'uuid-or-id-of-country',
      description: 'Filter by Country ID',
      required: false,
    })
  
    @IsOptional()
    @IsString()
    countryId?: string;
  
    @ApiProperty({
      example: 'uuid-or-id-of-state',
      description: 'Filter by State ID',
      required: false,
    })
    @IsOptional()
    @IsString()
    stateId?: string;
     @ApiProperty({
      example: 'uuid-or-id-of-district',
      description: 'Filter by district ID',
      required: false,
    })
    @IsOptional()
    @IsString()
    districtId?: string;
  @ApiProperty({ example: 'createdAt', description: 'Sort by field', required: false })
    @IsOptional()
    @IsString()
    sortBy?: string = "createdAt";
  
    @ApiProperty({ example: 'desc', description: 'Sort order', required: false })
    @IsOptional()
    @IsString()
    sortOrder?: 'asc' | 'desc' = 'desc';
  
    @ApiProperty({ example: 'search text', description: 'Search term', required: false })
    @IsOptional()
    @IsString()
    searchTerm?: string;
    @ApiProperty({ example: true, description: 'Filter by active status', required: false })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    active?: boolean;
     @ApiProperty({ example: false, description: 'Dropdown flag',required: false })
      @IsOptional()
      @Transform(({ value }) => value === 'true' || value === true)
      @IsBoolean()
      dropdown?: boolean;
  }

  export class DeletePincodeDto {
    @ApiProperty({
      description: 'Array of pincode IDs to delete',
      example: ['uuid-1', 'uuid-2', 'uuid-3'],
      type: [String],
    })
    @IsArray()
    @ArrayNotEmpty()
    @IsString({ each: true })
    @IsNotEmpty({ each: true })
    ids: string[];
  }