import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, IsNotEmpty, IsInt, Min } from "class-validator";

export class CreateGeneralCountryDto {
  @IsString()
  @IsNotEmpty()
  name: string;           

  @IsString()
  @IsOptional()
  code?: string;         

  @IsString()
  @IsNotEmpty()
  displayName: string;

  @IsBoolean()
  @IsOptional()
  active?: boolean = true;
}

export class UpdateGeneralCountryDto extends PartialType(CreateGeneralCountryDto) {}

export class SearchGeneralCountryDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for category name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
