import { Transform } from "class-transformer";
import { IsBoolean, IsOptional, IsString } from "class-validator";
import { ApiPropertyOptional , ApiProperty } from "@nestjs/swagger/dist";
import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ArrayNotEmpty, IsArray } from 'class-validator';

export class InsurerkeyvaluestoreList extends PaginationDto {
   @ApiPropertyOptional({  description: 'Filter by insurer ID' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;


  @ApiPropertyOptional({ description: 'Filter by category ID' })
  @IsOptional()
  @IsString()
  categoryId?: string;
@ApiPropertyOptional({ description: 'Filter by parentKeyId ' })
  @IsOptional()
  @IsString()
  parentKeyId?: string;

  @ApiPropertyOptional({  description: 'Filter by code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: false, description: 'Include only parent categories' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  parent?: boolean = false;
}
export class BulkDeleteDto {
  @ApiProperty({
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    description: 'List of IDs to delete in bulk',
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty({ message: 'At least one ID is required for bulk delete' })
  @IsString({ each: true })
  ids: string[];
}