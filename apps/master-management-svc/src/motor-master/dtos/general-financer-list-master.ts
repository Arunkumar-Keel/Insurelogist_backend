import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength } from 'class-validator';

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




