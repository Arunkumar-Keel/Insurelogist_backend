import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength, Min } from 'class-validator';

export class CreateGeneralFinancerListDto {
  @ApiProperty({ example: 'HDFC Bank Finance', description: 'Name of the financer' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 1, description: 'Sorting order of the financer' })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the financer is active' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: 'system-user', description: 'Creator ID' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}
export class UpdateGeneralFinancerListDto extends PartialType(CreateGeneralFinancerListDto) {}

export class SearchGeneralFinancerListDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for addon' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}





