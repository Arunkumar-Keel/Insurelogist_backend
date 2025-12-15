import { IsString, IsOptional, IsNumber, IsBoolean } from 'class-validator';

export class AddressDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  addressLine1: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsString()
  gPincodeId: string;

  @IsString()
  gCityId: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  addressTypeId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}
