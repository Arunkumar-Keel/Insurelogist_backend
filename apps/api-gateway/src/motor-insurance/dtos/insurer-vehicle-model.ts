import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsArray, ArrayNotEmpty } from 'class-validator';

// ---------------------------- CREATE ----------------------------
export class CreateInsurerModelDto {
  @ApiProperty({
    example: 'uuid-insurer-1234',
    description: 'Global insurer reference ID (g_insurer_id)',
  })
  @IsString()
  gInsurerId: string;

  @ApiProperty({
    example: 'uuid-model-master-5678',
    description: 'Reference to master model ID (m_model_id)',
  })
  @IsString()
  mModelId: string;

  @ApiProperty({
    example: 'INS-MD-001',
    description: 'Unique code for insurer model (code)',
  })
  @IsString()
  code: string;

  @ApiProperty({
    example: 'Corolla Altis',
    description: 'Name of the model',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'uuid-insurer-make-9012',
    description: 'Reference to insurer make ID (i_make_id)',
  })
  @IsString()
  iMakeId: string;

  @ApiProperty({
    example: true,
    description: 'Whether the model is active (is_active)',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @ApiProperty({
    example: false,
    description: 'Whether the model is deleted (is_deleted)',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean = false;

  @ApiProperty({
    example: 'admin',
    description: 'User who created this record (created_by)',
    required: false,
  })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({
    example: 'admin',
    description: 'User who last updated this record (updated_by)',
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiProperty({
    example: 'admin',
    description: 'User who deleted this record (deleted_by)',
    required: false,
  })
  @IsOptional()
  @IsString()
  deletedBy?: string;
}

// ---------------------------- UPDATE ----------------------------
export class UpdateInsurerModelDto {
  @ApiProperty({
    example: 'uuid-insurer-1234',
    description: 'Global insurer reference ID (g_insurer_id)',
    required: false,
  })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({
    example: 'uuid-model-master-5678',
    description: 'Reference to master model ID (m_model_id)',
    required: false,
  })
  @IsOptional()
  @IsString()
  mModelId?: string;

  @ApiProperty({
    example: 'INS-MD-001',
    description: 'Unique code for insurer model (code)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({
    example: 'Corolla Altis 2025',
    description: 'Updated model name',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: 'uuid-insurer-make-9012',
    description: 'Updated reference to insurer make ID (i_make_id)',
    required: false,
  })
  @IsOptional()
  @IsString()
  iMakeId?: string;

  @ApiProperty({
    example: true,
    description: 'Whether the model is active (is_active)',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
export class DeleteInsModelDto {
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

export class InsurervehicleModelListDto extends PaginationDto{
    @ApiPropertyOptional({ 
      description: 'filter by general insurer',
    })
    @IsOptional()
    gInsurerId?: string;
}