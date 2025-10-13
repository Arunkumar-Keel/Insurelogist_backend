import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, IsNumber } from 'class-validator';
import { ValidateNested } from 'class-validator';
import { PaginationDto } from './pagination.dto';


export class CreateBranchDto {

  @ApiProperty({ example: 'cecaf432-0845-4fee-a9d9-c6137faf6a61', description: 'Bank UUID' })
  @IsUUID()
  bankId: string;

  @ApiProperty({ example: 'Main Branch', description: 'Name of the branch' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'MB001', description: 'Branch code', required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: true, description: 'Whether active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

}

export class CreateAddressDto {
  @ApiProperty({ example: '123 MG Road', description: 'Primary address line' })
  @IsString()
  addressLine1: string;

  @ApiProperty({ example: 'Near Metro Station', description: 'Secondary address line', required: false })
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiProperty({ example: 'City Mall', description: 'Landmark', required: false })
  @IsOptional()
  @IsString()
  landmark?: string;

  @ApiProperty({ example: '6119fd83-fef3-4ad7-ba35-1714c8f5e69b', description: 'Pin code ID' })
  @IsUUID()
  pinCodeId: string;

  @ApiProperty({ example: 'addc5711-8c63-48a6-9362-13022bcf2be4', description: 'City ID' })
  @IsUUID()
  cityId: string;

  @ApiProperty({ example: '17ea67e8-67f4-4e2a-838e-a4dfa2fee351', description: 'District ID' })
  @IsUUID()
  districtId: string;

  @ApiProperty({ example: '74a8aa49-bc5f-41f9-ba0c-2544637b06bf', description: 'State ID' })
  @IsUUID()
  stateId: string;

  @ApiProperty({ example: '1ff4b8f3-075b-43d4-b24b-b7faf757e3fd', description: 'Country ID' })
  @IsUUID()
  countryId: string;

  @ApiProperty({ example: 12.9716, description: 'Latitude', required: false })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiProperty({ example: 77.5946, description: 'Longitude', required: false })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiProperty({ example: 'USER001', description: 'Created by user' })
  @IsString()
  createdBy: string;
}

export class CreateBranchWithAddressDto {
  @ApiProperty({ type: () => CreateBranchDto })
  @ValidateNested()
  @Type(() => CreateBranchDto)
  branch: CreateBranchDto;

  @ApiProperty({ type: () => CreateAddressDto })
  @ValidateNested()
  @Type(() => CreateAddressDto)
  address: CreateAddressDto;
}
export class CreateBranchRequestDto {
  @ValidateNested()
  @Type(() => CreateBranchWithAddressDto)
  branchWithAddress: CreateBranchWithAddressDto;
}





//--------------------------- update ------------------------------------------------------


export class UpdateBranchDto {
  @ApiProperty({ example: 'uuid-1234', description: 'Branch ID', required: true })
  @IsUUID()
  id: string;

  @ApiProperty({ example: 'Updated Branch Name', description: 'Updated name', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'MB002', description: 'Updated branch code', required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: true, description: 'Whether active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateAddressDto {
  @ApiProperty({ example: '456 Brigade Road', description: 'Updated address line 1', required: false })
  @IsOptional()
  @IsString()
  addressLine1?: string;

  @ApiProperty({ example: 'Opp. Park', description: 'Updated address line 2', required: false })
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiProperty({ example: 'Metro Station', description: 'Updated landmark', required: false })
  @IsOptional()
  @IsString()
  landmark?: string;


  @ApiProperty({ example: 'pincode-uuidd290f1ee-6c54-4b01-90e6-d701748f0851', description: 'Pin code ID' })
  @IsUUID()
  pinCodeId: string;

  @ApiProperty({ example: 'city-uuid', description: 'City ID' })
  @IsUUID()
  cityId: string;

  @ApiProperty({ example: 'district-uuid', description: 'District ID' })
  @IsUUID()
  districtId: string;

  @ApiProperty({ example: 'state-uuid', description: 'State ID' })
  @IsUUID()
  stateId: string;

  @ApiProperty({ example: 'country-uuid', description: 'Country ID' })
  @IsUUID()
  countryId: string;

  @ApiProperty({ example: 12.9716, description: 'Latitude', required: false })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiProperty({ example: 77.5946, description: 'Longitude', required: false })
  @IsOptional()
  @IsNumber()
  longitude?: number;
}

export class UpdateBranchWithAddressDto {
  @ApiProperty({ type: () => UpdateBranchDto })
  @ValidateNested()
  @Type(() => UpdateBranchDto)
  branch: UpdateBranchDto;

  @ApiProperty({ type: () => UpdateAddressDto })
  @ValidateNested()
  @Type(() => UpdateAddressDto)
  address: UpdateAddressDto;
}


export class ListInsurerBankBranchDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'b7a02953-1aa8-44a6-8269-73a01169e92c', description: 'Filter by Bank ID associated with branch' })
  @IsOptional()
  @IsString()
  bankId?: string;

  @ApiPropertyOptional({ example: '1', description: 'Filter by Entity Type ID (from GeneralAddressMapping)' })
  @IsOptional()
  @IsString()
  entityTypeId?: string;

  @ApiPropertyOptional({ example: 'b7a02953-1aa8-44a6-8269-73a01169e92c', description: 'Filter by Pin Code ID (Filter by City ID from Address)' })
  @IsOptional()
  @IsString()
  pinCodeId?: string;

  @ApiPropertyOptional({ example: 'b7a02953-1aa8-44a6-8269-73a01169e92c', description: 'Filter by City ID from Address' })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiPropertyOptional({ example: 'b7a02953-1aa8-44a6-8269-73a01169e92c', description: 'Filter by District ID from Address' })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiPropertyOptional({ example: 'b7a02953-1aa8-44a6-8269-73a01169e92c', description: 'Filter by State ID from Address' })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiPropertyOptional({ example: 'COUNTRY-001', description: 'Filter by Country ID from Address' })
  @IsOptional()
  @IsString()
  countryId?: string;

}