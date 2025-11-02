import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  IsInt,
  Min,
  IsUUID,
  IsArray,
  ArrayNotEmpty,
  IsNotEmpty,
  IsNumber,
  IsIn,
} from "class-validator";

export class CreateInsurerCoverageDto {
  @ApiProperty({ example: " c1134688-9032-40e2-bc0e-c5f04fb3b984", description: "Insurer Global ID (g_insurer_id)" })
  @IsString()
  @IsNotEmpty()
  gInsurerId: string;

  @ApiProperty({ example: " c1134688-9032-40e2-bc0e-c5f04fb3b984", description: "Coverage Global ID (g_coverage_id)" })
  @IsString()
  @IsNotEmpty()
  gCoverageId: string;

  @ApiProperty({ example: " c1134688-9032-40e2-bc0e-c5f04fb3b984", description: "Coverage Type Global ID (g_coverage_type_id)" })
  @IsString()
  @IsNotEmpty()
  gCoverageTypeId: string;

  @ApiProperty({ example: "Fire & Theft Protection", description: "Coverage name" })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: "COV12345", description: "Insurer-specific coverage code" })
  @IsString()
  @MaxLength(100)
  code: string;

  @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'general product id'})
  @IsString()
  gProductId : string;

  @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'general policy Type id'})
   @IsString()
  gPolicyTypeId : string;


  @ApiPropertyOptional({ example: true, description: "Whether the coverage is active" })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  isActive?: boolean = true;

  @ApiPropertyOptional({ example: false, description: "Whether the coverage is deleted" })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean = false;

  @ApiPropertyOptional({ example: "uuid-of-user", description: "User ID who created the record" })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class UpdateInsurerCoverageDto extends PartialType(CreateInsurerCoverageDto) {}

export class ListInsurerCoverageDto extends PaginationDto {

  @ApiPropertyOptional({  description: "Filter by Insurer ID" })
  @IsOptional()
  @IsUUID()
  gInsurerId?: string;

  @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'general product id'})
  @IsOptional()
  @IsString()
  gProductId : string;

  @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'general policy Type id'})
  @IsOptional()
   @IsString()
  gPolicyTypeId : string;


}

export class DeleteInsurerCoverageDto {
  @ApiProperty({
    description: "Array of coverage IDs to delete",
    example: ["uuid-1", "uuid-2", "uuid-3"],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}

export class SearchGeneralCoverageDto {
  @ApiProperty({ example: "Ins", description: "Search term for coverage name" })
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
