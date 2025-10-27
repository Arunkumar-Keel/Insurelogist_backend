import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

// ---------------------------- CREATE ----------------------------
export class CreateInsurerPreviousInsurerDto {
  @ApiProperty({
    example: 'uuid-insurer-1234',
    description: 'Global insurer reference ID (g_insurer_id)',
  })
  @IsString()
  gInsurerId: string;

  @ApiProperty({
    example: 'uuid-previns-master-5678',
    description: 'Global previous insurer reference ID (g_prev_ins_id)',
  })
  @IsString()
  gPrevInsId: string;

  @ApiProperty({
    example: 'INS-PI-001',
    description: 'Unique code for insurer previous insurer (code)',
  })
  @IsString()
  code: string;

  @ApiProperty({
    example: 'LIC Insurance',
    description: 'Name of the previous insurer (prev_insurer_name)',
  })
  @IsString()
  prevInsurerName: string;

  @ApiProperty({
    example: 'MOTOR',
    description: 'Business type associated (business_type)',
  })
  @IsString()
  businessType: string;

  @ApiProperty({
    example: true,
    description: 'Whether the record is active (is_active)',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

// ---------------------------- UPDATE ----------------------------
export class UpdateInsurerPreviousInsurerDto {
  @ApiProperty({
    example: 'uuid-insurer-1234',
    description: 'Global insurer reference ID (g_insurer_id)',
    required: false,
  })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({
    example: 'uuid-previns-master-5678',
    description: 'Global previous insurer reference ID (g_prev_ins_id)',
    required: false,
  })
  @IsOptional()
  @IsString()
  gPrevInsId?: string;

  @ApiProperty({
    example: 'INS-PI-001',
    description: 'Unique code for insurer previous insurer (code)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({
    example: 'LIC Insurance Updated',
    description: 'Updated previous insurer name (prev_insurer_name)',
    required: false,
  })
  @IsOptional()
  @IsString()
  prevInsurerName?: string;

  @ApiProperty({
    example: 'HEALTH',
    description: 'Updated business type (business_type)',
    required: false,
  })
  @IsOptional()
  @IsString()
  businessType?: string;

  @ApiProperty({
    example: true,
    description: 'Whether active (is_active)',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
export class DeleteprevInsMasterDto {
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