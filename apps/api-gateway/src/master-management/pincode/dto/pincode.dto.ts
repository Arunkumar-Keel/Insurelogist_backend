import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralPincodeDto {
  @ApiProperty({ example: "CT0001", description: "Unique ID of the City this Pincode belongs to" })
  @IsString()
  cityId: string;



  @ApiProperty({ example: "D0001", description: "Unique ID of the District this Pincode belongs to" })
  @IsString()
  districtId: string;



  @ApiProperty({ example: "S0001", description: "Unique ID of the State this Pincode belongs to" })
  @IsString()
  stateId: string;



  @ApiProperty({ example: "C0001", description: "Unique ID of the Country this Pincode belongs to" })
  @IsString()
  countryId: string;



  @ApiProperty({ example: "600001", description: "The Pincode value" })
  @IsString()
  pincode: string;


}

export class UpdateGeneralPincodeDto {
  @ApiProperty({ example: "CT0001", description: "Updated City ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;



  @ApiProperty({ example: "D0001", description: "Updated District ID", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;



  @ApiProperty({ example: "S0001", description: "Updated State ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;



  @ApiProperty({ example: "C0001", description: "Updated Country ID", required: false })
  @IsOptional()
  @IsString()
  countryId?: string;



  @ApiProperty({ example: "600002", description: "Updated Pincode value", required: false })
  @IsOptional()
  @IsString()
  pincode?: string;

  @ApiProperty({ example: true, description: "Whether the Pincode is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListGeneralPincodeDto {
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

export class SearchGeneralPincodeDto {
  @ApiProperty({ example: "600", description: "Search term for Pincode" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: "Page number" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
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