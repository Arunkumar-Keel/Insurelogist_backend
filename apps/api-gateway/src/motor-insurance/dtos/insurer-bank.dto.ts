import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

// ---------------------------- CREATE ----------------------------

export class CreateInsurerBankDto {
  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Global insurer reference ID (g_insurer_id)' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-bank-1234', description: 'Global bank reference ID (g_bank_id)' })
  @IsString()
  gBankId: string;

  @ApiProperty({ example: 'BNK001', description: 'Unique code for insurer bank (must be unique per insurer)' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'HDFC Bank', description: 'Name of the insurer bank' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: true, description: 'Active status', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

// ---------------------------- UPDATE ----------------------------

export class UpdateInsurerBankDto {
  @ApiProperty({ example: 'uuid-bank-entity-1234', description: 'Primary ID of insurer bank record' })
  @IsString()
  id: string;

  @ApiPropertyOptional({ example: 'uuid-insurer-1234', description: 'Updated general insurer ID' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ example: 'uuid-bank-1234', description: 'Updated general bank ID (g_bank_id)' })
  @IsOptional()
  @IsString()
  gBankId?: string;

  @ApiPropertyOptional({ example: 'BNK001', description: 'Updated unique code for insurer bank' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: 'HDFC Premier Bank', description: 'Updated bank name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: true, description: 'Updated active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class InsurerBankListDto  extends PaginationDto{
  @ApiPropertyOptional({  description: 'filter by general insurer ID ' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ description: 'filter by general bank ID' })
  @IsOptional()
  @IsString()
  gBankId?: string;
}

export class DeleteInsBankDto {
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