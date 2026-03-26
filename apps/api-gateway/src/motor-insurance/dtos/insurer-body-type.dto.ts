import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

export class CreateInsVehBodyTypeDto extends PaginationDto {
  @ApiProperty({ description: 'Global insurer reference ID (g_insurer_id)', required:false })
  @IsOptional()
  @IsString()
  gInsurerId: string;

  @ApiProperty({ description: 'Reference to master body type ID (m_body_type_id)', required:false})
  @IsOptional()
  @IsString()
  mBodyTypeId: string;

  @ApiProperty({  description: 'Unique code for insurer body type',required:false })
  @IsOptional()
  @IsString()
  code: string;


}

export class UpdateInsVehBodyTypeDto {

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