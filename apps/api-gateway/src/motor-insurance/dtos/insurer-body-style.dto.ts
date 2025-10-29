import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateInsVehBodyStyleDto {
  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Global insurer reference ID (g_insurer_id)' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-bodystyle-master-1234', description: 'Reference to master body style ID (m_body_style_id)' })
  @IsString()
  mBodyStyleId: string;

  @ApiProperty({ example: 'BS0001', description: 'Unique code for insurer body style' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'Coupe', description: 'Name of the body style' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'uuid-bodytype-1234', description: 'Foreign key reference to insurer body type (i_body_type_id)' })
  @IsString()
  iBodyTypeId: string;

  @ApiPropertyOptional({ example: true, description: 'Whether active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateInsVehBodyStyleDto {
  @ApiProperty({ example: 'uuid-bodystyle-1234', description: 'Primary ID of the body style' })
  @IsString()
  id: string;

  @ApiPropertyOptional({ example: 'uuid-insurer-1234', description: 'Updated insurer reference ID (g_insurer_id)' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ example: 'uuid-bodystyle-master-1234', description: 'Updated master body style ID (m_body_style_id)' })
  @IsOptional()
  @IsString()
  mBodyStyleId?: string;

  @ApiPropertyOptional({ example: 'BS0001', description: 'Updated unique code for insurer body style' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: 'Coupe Deluxe', description: 'Updated name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'uuid-bodytype-1234', description: 'Updated reference to insurer body type (i_body_type_id)' })
  @IsOptional()
  @IsString()
  iBodyTypeId?: string;

  @ApiPropertyOptional({ example: true, description: 'Updated active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

}

export class insurerBodyStyleList extends PaginationDto {
  @ApiPropertyOptional({  description: ' filter by insurer Id ' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

@ApiPropertyOptional({ description: 'filter by motor body style id' })
  @IsOptional()
  @IsString()
  mBodyStyleId?: string;

  @ApiPropertyOptional({description :'filter by insurer body type id'})
   @IsOptional()
  @IsString()
  iBodyTypeId?: string;
}

export class DeleteInsVehBodyStyleDto {
   @ApiProperty({
    description: 'List of IDs to delete',
    example: ['id1', 'id2', 'id3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}