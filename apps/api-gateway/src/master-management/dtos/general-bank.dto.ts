import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateGeneralBankDto {
  @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the ' })
  @IsString()
  iplBankId: string;

  @ApiProperty({ example: 'ABC', description: 'Name of the bank' })
  @IsString()
  name: string;

  @ApiProperty({ example: true, description: 'Whether the bank is active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, description: 'Whether the bank is deleted', default: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({ example: 'USER001', description: 'Created by user', required: false })
  @IsString()
  createdBy: string;
}

export class UpdateGeneralBankDto {
  @ApiProperty({ example: 'Abc Bank', description: 'Updated name of the bank', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'user123', description: 'Updated by user', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, description: 'Mark as deleted', required: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;
}
