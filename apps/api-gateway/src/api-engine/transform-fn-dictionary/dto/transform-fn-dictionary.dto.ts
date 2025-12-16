import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiPropertyOptional } from "@nestjs/swagger/dist";
import { IsOptional, IsString } from "class-validator";

export class ListTransformFnDictionaryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'category', required: false })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ description: 'code', required: false })
  @IsString()
  @IsOptional()
  code?: string;
   
}