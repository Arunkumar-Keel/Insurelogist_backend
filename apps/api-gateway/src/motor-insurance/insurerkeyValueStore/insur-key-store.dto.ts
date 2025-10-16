import { Transform } from "class-transformer";
import { IsBoolean, IsOptional, IsString } from "class-validator";
import { PaginationDto } from "../dtos/pagination.dto";
import { ApiPropertyOptional } from "@nestjs/swagger/dist";

export class InsurerkeyvaluestoreList extends PaginationDto {
  @ApiPropertyOptional({ example: 'uuid-category-id', description: 'Filter by category ID' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'uuid-parent-key-id', description: 'Filter by parent key ID' })
  @IsOptional()
  @IsString()
  parentKeyId?: string;

  @ApiPropertyOptional({ example: false, description: 'Include only parent categories' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  parent?: boolean = false;
}