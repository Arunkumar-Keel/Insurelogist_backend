import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralPincodeDto {
  @ApiProperty({ example: "CT0001", description: "Unique ID of the City this Pincode belongs to" })
  @IsString()
  cityId: string;


  @ApiProperty({ example: "600001", description: "The Pincode value" })
  @IsString()
  pincode: string;

   @ApiProperty({
    example: true,
    description: 'Whether the pincode is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

}

export class UpdateGeneralPincodeDto {
  @ApiProperty({ example: "CT0001", description: "Updated City ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;



  @ApiProperty({ example: "600002", description: "Updated Pincode value", required: false })
  @IsOptional()
  @IsString()
  pincode?: string;

  @ApiProperty({ example: true, description: "Whether the Pincode is active", required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListGeneralPincodeDto extends PaginationDto {
  
  @ApiProperty({
    description: 'Filter by Country ID',
    required: false,
  })

  @IsOptional()
  @IsString()
  countryId?: string;

  @ApiProperty({
    description: 'Filter by State ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stateId?: string;
   @ApiProperty({
    description: 'Filter by district ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  districtId?: string;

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