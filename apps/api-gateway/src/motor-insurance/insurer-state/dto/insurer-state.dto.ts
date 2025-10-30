import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";

export class CreateInsurerStateDto {
  @ApiProperty({ example: "UUID-GINSURER-001", description: "Global Insurer ID (foreign key)" })
  @IsString()
  @IsNotEmpty()
  gInsurerId: string;

  @ApiProperty({ example: "UUID-GSTATE-001", description: "Global State ID (foreign key)" })
  @IsString()
  @IsNotEmpty()
  gStateId: string;

  @ApiProperty({ example: "IN001", description: "Insurer-specific code or identifier" })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: "Maharashtra", description: "Name of the state" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: "MH", description: "Short state code (e.g., MH, KA, DL)" })
  @IsString()
  @IsNotEmpty()
  stateCode: string;

  @ApiProperty({ example: "UUID-COUNTRY-001", description: "Insurer Country ID (foreign key)" })
  @IsString()
  @IsNotEmpty()
  iCountryId: string;

  @ApiPropertyOptional({ example: true, description: "Whether the state is active" })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: false, description: "Whether the state is deleted (soft delete)" })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;

  @ApiPropertyOptional({ example: "admin-user", description: "Record created by user" })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiPropertyOptional({ example: "editor-user", description: "Record last updated by user" })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiPropertyOptional({ example: "deleter-user", description: "Record deleted by user" })
  @IsOptional()
  @IsString()
  deletedBy?: string;
}


export class UpdateInsurerStateDto extends PartialType(CreateInsurerStateDto) {}

/**
 * BULK DELETE DTO
 */
export class DeleteInsurerStateDto {
  @ApiProperty({
    description: "Array of Insurer State IDs to delete (soft delete)",
    example: ["uuid-1", "uuid-2", "uuid-3"],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}

export class insurerStateListDto extends PaginationDto{
@ApiPropertyOptional({description : "filter data by country ID"})
@IsOptional()
@IsString()
iCountryId : string
}