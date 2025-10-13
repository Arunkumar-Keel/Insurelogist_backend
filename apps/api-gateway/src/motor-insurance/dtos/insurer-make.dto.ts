import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateInsurerMakeDto {
  @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'MK00001', description: 'Unique ID of the make' })
  @IsString()
  iplMakeId: string;

  @ApiProperty({ example: 'INS-MK-001', description: 'Unique ID of the insurer make' })
  @IsString()
  insurerMakeId: string;

  @ApiProperty({ example: 'Toyota', description: 'Name of the make' })
  @IsString()
  name: string;

  @ApiProperty({ example: true, description: 'Whether the make is active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}


export class UpdateInsurerMakeDto {
  @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'MK00001', description: 'Unique ID of the make' })
  @IsString()
  iplMakeId: string;

  @ApiProperty({ example: 'INS-MK-001', description: 'Unique ID of the insurer make' })
  @IsString()
  insurerMakeId: string;

  @ApiProperty({ example: 'Toyota Updated', description: 'Updated name of the make', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'USER002', description: 'Updated by user', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiProperty({ example: true, description: 'Whether the make is active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, description: 'Mark as deleted', required: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;
}