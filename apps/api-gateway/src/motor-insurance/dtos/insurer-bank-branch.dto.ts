import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

// ---------------------------- CREATE ----------------------------

export class CreateInsurerBankBranchDto {
  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Global insurer reference ID (g_insurer_id)' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-bankbranch-1234', description: 'Global bank branch reference ID (g_bank_branch_id)' })
  @IsString()
  gBankBranchId: string;

  @ApiProperty({ example: 'BR001', description: 'Unique code for insurer bank branch' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'HDFC Bank - Andheri Branch', description: 'Name of the bank branch' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'ANDH1234', description: 'Optional branch code identifier' })
  @IsOptional()
  @IsString()
  branchCode?: string;

  @ApiProperty({ example: 'uuid-insurerbank-1234', description: 'Reference to insurer bank (i_bank_id)' })
  @IsString()
  iBankId: string;

  @ApiPropertyOptional({ example: true, description: 'active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

}

// ---------------------------- UPDATE ----------------------------

export class UpdateInsurerBankBranchDto {

  @ApiPropertyOptional({ example: 'uuid-insurer-1234', description: 'Updated global insurer ID (g_insurer_id)' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ example: 'uuid-bankbranch-1234', description: 'Updated global bank branch ID (g_bank_branch_id)' })
  @IsOptional()
  @IsString()
  gBankBranchId?: string;

  @ApiPropertyOptional({ example: 'BR001', description: 'Updated unique code for insurer bank branch' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: 'HDFC Bank - Andheri Branch Updated', description: 'Updated name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'ANDH1234', description: 'Updated branch code identifier' })
  @IsOptional()
  @IsString()
  branchCode?: string;

  @ApiPropertyOptional({ example: 'uuid-insurerbank-1234', description: 'Updated reference to insurer bank (i_bank_id)' })
  @IsOptional()
  @IsString()
  iBankId?: string;

  @ApiPropertyOptional({ example: true, description: 'Updated active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class DeleteInsBankBranchDto {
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



export class ListInsurerBankBranchDto extends PaginationDto {
  @ApiProperty({ description: 'Global insurer reference ID (g_insurer_id)', required: false })
  @IsOptional()
  @IsString()
  gInsurerId: string;

  @ApiProperty({ description: 'Global bank branch reference ID (g_bank_branch_id)', required: false })
  @IsOptional()
  @IsString()
  gBankBranchId: string;

  @ApiProperty({ description: 'Unique code for insurer bank branch', required: false })
  @IsOptional()
  @IsString()
  code: string;



  @ApiPropertyOptional({ description: 'Optional branch code identifier' })
  @IsOptional()
  @IsString()
  branchCode?: string;

  @ApiProperty({ description: 'Reference to insurer bank (i_bank_id)', required: false })
  @IsOptional()
  @IsString()
  iBankId: string;



}