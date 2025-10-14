import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateInsurerModelDto {
  @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'MD00001', description: 'Unique ID of the make' })
  @IsString()
  iplModelId: string;

  @ApiProperty({ example: 'INS-MK-001', description: 'Unique ID of the insurer make' })
  @IsString()
  insurerModelId: string;

  @ApiProperty({ example: 'Toyota', description: 'Name of the make' })
  @IsString()
  name: string;

    @ApiProperty({ example: 'INS-MK-001', description: 'Unique ID of the insurer make' })
  @IsString()
  insurerMakeId: string;

  @ApiProperty({ example: true, description: 'Whether the make is active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}


export class UpdateInsurerModelDto {
  @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'MK00001', description: 'Unique ID of the make' })
  @IsString()
  iplMakeId: string;

  @ApiProperty({ example: 'INS-MK-001', description: 'Unique ID of the insurer make' })
  @IsString()
  insurerModelId: string;

  @ApiProperty({ example: '2015-v', description: 'Updated name of the make', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: true, description: 'Whether the make is active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}


export class ListInsurerVehModelDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'b7a02953-1aa8-44a6-8269-73a01169e92c', description: 'Filter by Bank ID associated with branch' })
  @IsOptional()
  @IsString()
  iplInsurerId?: string;

  @ApiPropertyOptional({ example: '1', description: 'Filter by Entity Type ID (from GeneralAddressMapping)' })
  @IsOptional()
  @IsString()
  iplMakeId?: string;

}