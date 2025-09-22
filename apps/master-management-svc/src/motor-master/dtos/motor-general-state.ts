import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, IsNotEmpty, IsInt, Min } from "class-validator";

export class CreateGeneralStateDto {
  @ApiProperty({
    example: '4e1fa1b1-2c79-42db-98a2-20eb0ac1694b',
    description: 'Country UUID (Foreign key to GeneralCountry)',
  })
  @IsString()
  @IsNotEmpty()
  countryId: string;

  @ApiProperty({
    example: 'IPLST0001',
    description: 'IPL Country ID',
  })
  @IsString()
  @IsNotEmpty()
  iplCountryId: string;

  @ApiProperty({
    example: 'IPLST0001',
    description: 'IPL State ID',
  })
  @IsString()
  @IsNotEmpty()
  iplStateId: string;

  @ApiProperty({ example: 'Tamil Nadu', description: 'State name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'TN', description: 'Unique state code' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    example: 'Tamil Nadu',
    description: 'Display name of the state',
  })
  @IsString()
  @IsNotEmpty()
  displayName: string;

  @ApiProperty({
    example: true,
    description: 'Is state active?',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({
    example: 'system-admin',
    description: 'User who created this record',
    required: false,
  })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class UpdateGeneralStateDto extends PartialType(CreateGeneralStateDto) {}

export class SearchGeneralStateDto {
  @ApiProperty({ example: 'Tamil', description: 'Search term for state name' })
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
