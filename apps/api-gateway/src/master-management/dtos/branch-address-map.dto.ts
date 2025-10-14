import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, IsNumber } from 'class-validator';
import { ValidateNested } from 'class-validator';


export class CreateBranchDto {

  @ApiProperty({ example: 'c46cd642-7360-4b4a-9ec9-935b5961e6a8', description: 'Bank UUID' })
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

  @ApiProperty({ example: '0ec08aa8-4e4a-4db9-b229-100ba2f3f4d6', description: 'Pin code ID' })
  @IsUUID()
  pinCodeId: string;

  @ApiProperty({ example: 'addc5711-8c63-48a6-9362-13022bcf2be4', description: 'City ID' })
  @IsUUID()
  cityId: string;

  @ApiProperty({ example: 'd856fdd2-af9c-4dfb-a32c-3824b80e5ee5', description: 'District ID' })
  @IsUUID()
  districtId: string;

  @ApiProperty({ example: '1d080919-8693-481f-a457-1df30a14d6f1', description: 'State ID' })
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

  @ApiProperty({ example: '1d080919-8693-481f-a457-1df30a14d6f1', description: 'State ID' })
  @IsUUID()
  stateId: string;

  @ApiProperty({ example: '2ed33418-6041-4d37-877d-3be64927719a', description: 'Country ID' })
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

  @ApiPropertyOptional({ example: '0ec08aa8-4e4a-4db9-b229-100ba2f3f4d6', description: 'Filter by Pin Code ID (Filter by City ID from Address)' })
  @IsOptional()
  @IsString()
  pinCodeId?: string;

  @ApiPropertyOptional({ example: 'e31f1624-8357-4c35-b166-a5792031105f', description: 'Filter by City ID from Address' })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiPropertyOptional({ example: 'd856fdd2-af9c-4dfb-a32c-3824b80e5ee5', description: 'Filter by District ID from Address' })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiPropertyOptional({ example: '1d080919-8693-481f-a457-1df30a14d6f1', description: 'Filter by State ID from Address' })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiPropertyOptional({ example: '2ed33418-6041-4d37-877d-3be64927719a', description: 'Filter by Country ID from Address' })
  @IsOptional()
  @IsString()
  countryId?: string;

}