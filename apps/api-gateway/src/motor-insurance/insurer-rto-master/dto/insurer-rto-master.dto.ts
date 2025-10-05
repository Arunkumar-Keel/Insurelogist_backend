import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class InsurerRtoDto {
  
  @ApiProperty({ example: 'INS001', description: 'Insurer ID' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'RTO001', description: 'RTO ID (Internal)' })
  @IsOptional()
  @IsString()
  iplRtoId?: string;

  @ApiProperty({ example: 'IRTO001', description: 'Insurer RTO ID' })
  @IsString()
  insurerRtoId: string;

  @ApiProperty({ example: 'TN01', description: 'RTO Code' })
  @IsString()
  rtoCode: string;

  @ApiProperty({ example: 'Chennai Central', description: 'RTO Name' })
  @IsString()
  rtoName: string;

  @ApiProperty({ example: 'REG001', description: 'Insurer RTO Region ID' })
  @IsString()
  insurerRtoRegionId: string;

  @ApiProperty({ example: 'uuid', description: 'RTO Region ID' })
  @IsString()
  rtoRegionId: string;

  @ApiProperty({ example: 'ZONE001', description: 'Insurer RTO Zone ID' })
  @IsString()
  insurerZoneId: string;

  @ApiProperty({ example: 'uuid', description: 'RTO Zone ID' })
  @IsString()
  rtoZoneId: string;

  @ApiProperty({ example: 'uuid', description: 'Insurer City ID' })
  @IsString()
  insurerCityId: string;

  @ApiProperty({ example: 'uuid', description: 'City ID' })
  @IsString()
  cityId: string;

  @ApiProperty({ example: 'uuid', description: 'Insurer District ID' })
  @IsString()
  insurerDistrictId: string;

  @ApiProperty({ example: 'uuid', description: 'District ID' })
  @IsString()
  districtId: string;

  @ApiProperty({ example: 'uuid', description: 'Insurer State ID' })
  @IsString()
  insurerStateId: string;

  @ApiProperty({ example: 'uuid', description: 'State ID' })
  @IsString()
  stateId: string;

}

export class CreateInsurerRtoDto extends InsurerRtoDto {}

export class UpdateInsurerRtoDto extends PartialType(CreateInsurerRtoDto) {}

export class PaginationDto {
  @ApiProperty({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)  
  @IsInt({ message: 'page must be an integer number' })
  @Min(1, { message: 'page must not be less than 1' })
  page?: number;

  @ApiProperty({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number) 
  @IsInt({ message: 'limit must be an integer number' })
  @Min(1, { message: 'limit must not be less than 1' })
  limit?: number;
}
