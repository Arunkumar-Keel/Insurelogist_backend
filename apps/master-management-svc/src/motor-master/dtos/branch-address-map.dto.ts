import { IsString, IsOptional, IsBoolean, IsNumber, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { ContactType } from '@app/shared/enums/master-management-svc.enums';


export class CreateBranchDto {
 

  @IsString()
  bankId: string;

  @IsString()
  name: string;

  @IsString()
  code?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBranchDto {
 
  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ---------------- Address DTOs ----------------

export class CreateAddressDto {
  @IsString()
  addressLine1: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsString()
  pinCodeId: string;

  @IsString()
  cityId: string;

 

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;
}

export class UpdateAddressDto {
  @IsOptional()
  @IsString()
  id?:string;

  @IsOptional()
  @IsString()
  addressLine1?: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsOptional()
  @IsString()
  pinCodeId?: string;

  @IsOptional()
  @IsString()
  cityId?: string;


  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;
}

export class CreateContactDto {
  @IsString()
  value: string;

  @IsEnum(ContactType)
  contactType: ContactType;

  @IsOptional()
  @IsBoolean()
  primary?: boolean = false;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}
export class UpdateContactDto {
  @IsString()
  id: string;
  @IsOptional()
  @IsEnum(ContactType)
  contactType?: ContactType;
  @IsOptional()
  @IsString()
  value?: string;

  @IsOptional()
  @IsBoolean()
  primary?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ---------------- Wrapper DTOs ----------------

export class CreateBranchWithAddressDto {
  @ValidateNested()
  @Type(() => CreateBranchDto)
  branch: CreateBranchDto;

  @ValidateNested()
  @Type(() => CreateAddressDto)
  address: CreateAddressDto;
  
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


export class UpdateBranchWithAddressDto {
  @ValidateNested()
  @Type(() => UpdateBranchDto)
  branch: UpdateBranchDto;

  @ValidateNested()
  @Type(() => UpdateAddressDto)
  address: UpdateAddressDto;

   @ValidateNested({ each: true })
  @Type(() => UpdateContactDto)
  contacts?: UpdateContactDto[];
}
