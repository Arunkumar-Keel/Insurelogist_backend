import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

// ---------------------------- CREATE ----------------------------

export class CreateInsurerPreviousInsurerDto {
  @ApiProperty({ example: 'ipl-insurer-123', description: 'Unique IPL Insurer ID' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'ipl-prev-ins-001', description: 'Unique IPL Previous Insurer ID', required: false })
  @IsOptional()
  @IsString()
  iplPrevInsId?: string;

  @ApiProperty({ example: 'LIC Insurance', description: 'Name of the previous insurer' })
  @IsString()
  prevInsurerName: string;

  @ApiProperty({ example: 'prev-ins-001', description: 'Unique Previous Insurer ID' })
  @IsString()
  prevInsId: string;

  @ApiProperty({ example: 'ipl-business-type-001', description: 'Unique IPL Business Type ID' })
  @IsString()
  iplBusinessTypeId: string;

  @ApiProperty({ example: true, description: 'Whether active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, description: 'Whether deleted', default: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({ example: 'USER001', description: 'Created by user', required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

// ---------------------------- UPDATE ----------------------------

export class UpdateInsurerPreviousInsurerDto {
  @ApiProperty({ example: 'Updated insurer name', description: 'Updated name of the previous insurer', required: false })
  @IsOptional()
  @IsString()
  prevInsurerName?: string;

  @ApiProperty({ example: 'prev-ins-002', description: 'Updated Previous Insurer ID', required: false })
  @IsOptional()
  @IsString()
  prevInsId?: string;

  @ApiProperty({ example: 'ipl-business-type-002', description: 'Updated Business Type ID', required: false })
  @IsOptional()
  @IsString()
  iplBusinessTypeId?: string;

  @ApiProperty({ example: true, description: 'Whether active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, description: 'Whether deleted', required: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({ example: 'USER002', description: 'Updated by user', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}
