import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ContactType } from '@app/shared/enums/master-management-svc.enums';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, IsNumber, IsEnum } from 'class-validator';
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
  isActive?: boolean;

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
  @IsString()
  pinCodeId: string;

  @ApiProperty({ example: 'addc5711-8c63-48a6-9362-13022bcf2be4', description: 'City ID' })
  @IsString()
  cityId: string;



  @ApiProperty({ example: 12.9716, description: 'Latitude', required: false })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiProperty({ example: 77.5946, description: 'Longitude', required: false })
  @IsOptional()
  @IsNumber()
  longitude?: number;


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

  @ApiPropertyOptional({ type: () => [CreateContactDto], description: 'Optional contacts for the branch' })
  @ValidateNested({ each: true })
  @Type(() => CreateContactDto)
  contacts?: CreateContactDto[];
}

export class CreateBranchRequestDto {
  @ValidateNested()
  @Type(() => CreateBranchWithAddressDto)
  branchWithAddress: CreateBranchWithAddressDto;
  meta?: Record<string, any>;
}





//--------------------------- update ------------------------------------------------------


export class UpdateBranchDto {

  @ApiProperty({ example: 'c46cd642-7360-4b4a-9ec9-935b5961e6a8', description: 'Bank UUID' })
  @IsOptional()
  @IsUUID()
  bankId: string;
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
  isActive?: boolean;
}

export class UpdateAddressDto {

  @ApiProperty({ example: 'uuid', description: 'Updated address uuid', required: false })
  @IsOptional()
  @IsString()
  id?: string;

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
  @IsOptional()
  @IsString()
  pinCodeId: string;

  @ApiProperty({ example: 'city-uuid', description: 'City ID' })
  @IsOptional()
  @IsString()
  cityId: string;



  @ApiProperty({ example: 12.9716, description: 'Latitude', required: false })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiProperty({ example: 77.5946, description: 'Longitude', required: false })
  @IsOptional()
  @IsNumber()
  longitude?: number;
}
export class CreateContactDto {


  @ApiProperty({ example: 'user@example.com', description: 'Contact value (phone, email, etc.)' })
  @IsString()
  value: string;

  @ApiProperty({ enum: ContactType, example: ContactType.email, description: 'Type of contact' })
  @IsEnum(ContactType)
  contactType: ContactType;

  @ApiPropertyOptional({ example: true, description: 'Whether this is the primary contact', default: false })
  @IsOptional()
  @IsBoolean()
  primary?: boolean = false;

  @ApiPropertyOptional({ example: true, description: 'Whether contact is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}


export class UpdateContactDto {

  @ApiPropertyOptional({ example: 'uuid', description: 'Updated contact uuid', required: false })
  @IsOptional()
  @IsString()
  id?: string;
  @ApiPropertyOptional({ example: 'user@example.com', description: 'Updated contact value (email, phone, etc.)' })
  @IsOptional()
  @IsString()
  value?: string;

  @ApiPropertyOptional({ enum: ContactType, example: ContactType.email, description: 'Updated contact type' })
  @IsOptional()
  @IsEnum(ContactType)
  contactType?: ContactType;

  @ApiPropertyOptional({ example: true, description: 'Whether this is the primary contact', default: false })
  @IsOptional()
  @IsBoolean()
  primary?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Whether contact is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: false, description: 'Mark true to delete this contact logically', default: false })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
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

  @ApiPropertyOptional({ type: () => [UpdateContactDto], description: 'Optional contacts to update' })
  @ValidateNested({ each: true })
  @Type(() => UpdateContactDto)
  contacts?: UpdateContactDto[];
}



export class ListInsurerBankBranchDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by Bank ID associated with branch' })
  @IsOptional()
  @IsString()
  bankId?: string;


  @ApiPropertyOptional({ description: 'Filter by Pin Code ID (Filter by City ID from Address)' })
  @IsOptional()
  @IsString()
  pinCodeId?: string;

  @ApiPropertyOptional({ description: 'Filter by City ID from Address' })
  @IsOptional()
  @IsString()
  cityId?: string;



}