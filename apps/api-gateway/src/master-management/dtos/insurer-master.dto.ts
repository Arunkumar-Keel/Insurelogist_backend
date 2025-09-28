import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl } from 'class-validator';

export class CreateInsurerDto {
  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Unique ID of the insurer' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'ABC Insurance Ltd.', description: 'Name of the insurer company' })
  @IsString()
  companyName: string;

  @ApiProperty({ example: 'ABC123', description: 'Company code', required: false })
  @IsOptional()
  @IsString()
  companyCode?: string;

  @ApiProperty({ example: 'Life Insurance', description: 'Type of insurance company' })
  @IsString()
  companyType: string;

  @ApiProperty({ example: true, description: 'Whether the insurer is integrated with IPL', default: false })
  @IsOptional()
  @IsBoolean()
  iplIntegrated?: boolean;

  @ApiProperty({ example: 'https://www.abcinsurance.com', description: 'Website URL of the insurer' })
  @IsUrl()
  websiteUrl: string;

  @ApiProperty({ example: 1, description: 'Sorting order of the insurer in lists', default: 0 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the insurer is active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateInsurerDto {
  @ApiProperty({ example: 'uuid-db-5678', description: 'Database primary ID of the insurer' })
  @IsString()
  id: string;

  @ApiProperty({ example: 'uuid-insurer-1234', description: 'Unique ID of the insurer', required: false })
  @IsOptional()
  @IsString()
  iplInsurerId?: string;

  @ApiProperty({ example: 'XYZ Insurance Ltd.', description: 'Updated name of the insurer', required: false })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiProperty({ example: 'XYZ987', description: 'Updated company code', required: false })
  @IsOptional()
  @IsString()
  companyCode?: string;

  @ApiProperty({ example: 'General Insurance', description: 'Updated type of insurer', required: false })
  @IsOptional()
  @IsString()
  companyType?: string;

  @ApiProperty({ example: true, description: 'Whether the insurer is IPL integrated', required: false })
  @IsOptional()
  @IsBoolean()
  iplIntegrated?: boolean;

  @ApiProperty({ example: 'https://www.xyzinsurance.com', description: 'Updated website URL', required: false })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiProperty({ example: 2, description: 'Updated sort order', required: false })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, description: 'Mark as deleted', required: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;
}
