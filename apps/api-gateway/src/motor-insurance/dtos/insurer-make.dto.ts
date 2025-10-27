import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsArray, ArrayNotEmpty } from 'class-validator';

// ---------------------------- CREATE ----------------------------
export class CreateInsurerMakeDto {
  @ApiProperty({
    example: 'uuid-insurer-1234',
    description: 'Global insurer reference ID (g_insurer_id)',
  })
  @IsString()
  gInsurerId: string;

  @ApiProperty({
    example: 'uuid-make-master-5678',
    description: 'Reference to master make ID (m_make_id)',
  })
  @IsString()
  mMakeId: string;

  @ApiProperty({
    example: 'INS-MK-001',
    description: 'Unique code for insurer make (code)',
  })
  @IsString()
  code: string;

  @ApiProperty({
    example: 'Toyota',
    description: 'Name of the make',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: true,
    description: 'Whether the make is active (is_active)',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}
// ---------------------------- UPDATE ----------------------------
export class UpdateInsurerMakeDto {
  @ApiProperty({
    example: 'uuid-insurer-1234',
    description: 'Global insurer reference ID (g_insurer_id)',
    required: false,
  })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({
    example: 'uuid-make-master-5678',
    description: 'Reference to master make ID (m_make_id)',
    required: false,
  })
  @IsOptional()
  @IsString()
  mMakeId?: string;

  @ApiProperty({
    example: 'INS-MK-001',
    description: 'Unique code for insurer make (code)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({
    example: 'Toyota Updated',
    description: 'Updated make name',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: true,
    description: 'Whether the make is active (is_active)',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class DeleteInsMakeDto {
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