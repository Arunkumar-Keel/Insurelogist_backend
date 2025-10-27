import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateInsVehBodyTypeDto {
  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Global insurer reference ID (g_insurer_id)' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-bodytype-master-1234', description: 'Reference to master body type ID (m_body_type_id)' })
  @IsString()
  mBodyTypeId: string;

  @ApiProperty({ example: 'BT0001', description: 'Unique code for insurer body type' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'Sedan', description: 'Name of the body type' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: true, description: 'Whether active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateInsVehBodyTypeDto {
  @ApiProperty({ example: 'uuid-bodytype-1234', description: 'Primary ID of the body type' })
  @IsString()
  id: string;

  @ApiPropertyOptional({ example: 'uuid-insurer-1234', description: 'Updated insurer reference ID (g_insurer_id)' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ example: 'uuid-bodytype-master-1234', description: 'Updated master body type ID (m_body_type_id)' })
  @IsOptional()
  @IsString()
  mBodyTypeId?: string;

  @ApiPropertyOptional({ example: 'BT0001', description: 'Updated unique code for insurer body type' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: 'Sedan Premium', description: 'Updated name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: true, description: 'Updated active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class DeleteInsVehBodyTypeDto {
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