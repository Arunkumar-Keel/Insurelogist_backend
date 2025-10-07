import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, IsNumber } from 'class-validator';
import { ValidateNested } from 'class-validator';


export class CreateBranchDto {
  @ApiProperty({ example: 'ipl-branch-123', description: 'Unique IPL branch ID' })
  @IsString()
  iplBankBranchId: string;

  @ApiProperty({ example: 'ipl-bank-001', description: 'IPL Bank ID' })
  @IsString()
  iplBankId: string;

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

  @ApiProperty({ example: false, description: 'Whether deleted', default: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({ example: 'USER001', description: 'Created by user' })
  @IsString()
  createdBy: string;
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

  @ApiProperty({ example: 'd290f1ee-6c54-4b01-90e6-d701748f0851', description: 'Pin code ID' })
  @IsUUID()
  pinCodeId: string;

  @ApiProperty({ example: 'f5f7f4af-f83e-47bb-8c56-e328337514c1', description: 'City ID' })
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

  @ApiProperty({ example: false, description: 'Whether deleted', required: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({ example: 'USER002', description: 'Updated by user', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;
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


  @ApiProperty({ example: 'USER002', description: 'Updated by user', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;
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
