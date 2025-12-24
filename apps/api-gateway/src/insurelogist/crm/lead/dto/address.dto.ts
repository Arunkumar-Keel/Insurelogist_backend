import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsBoolean } from 'class-validator';

export class AddressDto {
  @ApiProperty({ example: '123 MG Road' })
  @IsString()
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Near Metro Station' })
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiPropertyOptional({ example: 'City Mall' })
  @IsOptional()
  @IsString()
  landmark?: string;

  @ApiProperty({ example: 'gPincode-uuid' })
  @IsString()
  gPincodeId: string;

  @ApiProperty({ example: 'gCity-uuid' })
  @IsString()
  gCityId: string;

  @ApiPropertyOptional({ example: 12.9716 })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ example: 77.5946 })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ example: 'home', description: 'Address type ID' })
  @IsOptional()
  @IsString()
  addressTypeId?: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateLeadAddressDto {
  @ApiPropertyOptional({ example: 'address-uuid' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: '123 MG Road' })
  @IsString()
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Near Metro Station' })
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiPropertyOptional({ example: 'City Mall' })
  @IsOptional()
  @IsString()
  landmark?: string;

  @ApiProperty({ example: 'gPincode-uuid' })
  @IsOptional()
  @IsString()
  gPincodeId: string;

  @ApiProperty({ example: 'gCity-uuid' })
   @IsOptional()
  @IsString()
  gCityId: string;

  @ApiPropertyOptional({ example: 12.9716 })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ example: 77.5946 })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ example: 'home', description: 'Address type ID' })
  @IsOptional()
  @IsString()
  addressTypeId?: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}