import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateInsurerFinancerDto {
  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Global insurer reference ID (g_insurer_id)' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-financer-master-1234', description: 'Global financer reference ID (g_financer_id)' })
  @IsString()
  gFinancerId: string;

  @ApiProperty({ example: 'FIN001', description: 'Unique code for insurer financer' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'HDFC Finance', description: 'Name of the financer' })
  @IsString()
  name: string;

  @ApiProperty({ example: true, description: 'Whether active', default: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ---------------------------- UPDATE ----------------------------

export class UpdateInsurerFinancerDto {
  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Global insurer reference ID (g_insurer_id)' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({ example: 'uuid-financer-master-1234', description: 'Global financer reference ID (g_financer_id)' })
  @IsOptional()
  @IsString()
  gFinancerId?: string;

  @ApiProperty({ example: 'FIN001', description: 'Unique code for insurer financer', required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: 'Updated financer name', description: 'Updated name of the financer', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: true, description: 'Whether active', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class InsurerFinancerListDto  extends PaginationDto{
    @ApiPropertyOptional({  description: 'Global insurer reference ID (g_insurer_id)' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ description: 'Global financer reference ID (g_financer_id)' })
  @IsOptional()
  @IsString()
  gFinancerId?: string;
}

export class DeleteInsFinancerDto {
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