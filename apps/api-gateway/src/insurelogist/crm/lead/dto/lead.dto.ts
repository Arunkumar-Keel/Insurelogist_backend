import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContactDto } from './contact.dto';
import { AddressDto } from './address.dto';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

export class CreateLeadDto {
  // -------- Lead Basic --------
  @ApiProperty({ example: 'Arun' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Kumar' })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({ example: '1995-06-15' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: Date;

  // -------- Meta --------
  @ApiProperty()
  @IsString()
  sourceTypeId: string;

  @ApiProperty()
  @IsString()
  pospId: string;

  @ApiProperty()
  @IsString()
  statusId: string;

  @ApiProperty()
  @IsString()
  gProductId: string;

  @ApiProperty()
  @IsString()
  gSubProductId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dispositionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  // -------- Contacts (Array) --------
  @ApiProperty({ type: () => [ContactDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContactDto)
  contacts: ContactDto[];

  // -------- Addresses (Array) --------
  @ApiProperty({ type: () => [AddressDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  addresses: AddressDto[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateLeadDto {
  // -------- Lead Basic --------
  @ApiPropertyOptional({ example: 'Arun' })
  @IsOptional()
  @IsString()
  firstName: string;

  @ApiPropertyOptional({ example: 'Kumar' })
  @IsOptional()
  @IsString()
  lastName: string;

  @ApiPropertyOptional({ example: '1995-06-15' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: Date;

  // -------- Meta --------
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  sourceTypeId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pospId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  statusId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gProductId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gSubProductId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dispositionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  // -------- Contacts (Array) --------
  @ApiProperty({ type: () => [ContactDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContactDto)
  contacts: ContactDto[];

  // -------- Addresses (Array) --------
  @ApiProperty({ type: () => [AddressDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  addresses: AddressDto[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class CreateLeadRequestDto {
  @ApiProperty({ type: () => CreateLeadDto })
  @ValidateNested()
  @Type(() => CreateLeadDto)
  lead: CreateLeadDto;
}

export class UpdateLeadRequestDto {
  @ApiProperty({ type: () => UpdateLeadDto })
  @ValidateNested()
  @Type(() => UpdateLeadDto)
  lead: UpdateLeadDto;
}

export class ListLeadRequestDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourceTypeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pospId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  statusId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dispositionId?: string;
}
