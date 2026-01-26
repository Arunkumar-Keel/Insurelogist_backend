import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ContactDto } from './contact.dto';
import { AddressDto } from './address.dto';
import { PartialType } from '@nestjs/mapped-types';
import { RequestMetadata } from '../interface/lead.interface';

export class LeadDto {
  @IsString() firstName: string;
  @IsString() lastName: string;
  @IsOptional() @IsDateString() dateOfBirth?: Date;
  @IsString() sourceTypeId: string;
  @IsString() pospId: string;
  @IsString() statusId: string;
  @IsString() gProductId: string;
  @IsString() gSubProductId: string;
  @IsOptional() @IsString() dispositionId?: string;
  @IsOptional() @IsString() remarks?: string;
  @IsOptional() @IsBoolean() isActive?: boolean = true;
  @IsOptional() @IsString() pospType?:string;
   @IsOptional()
  @IsString()
  authToken?: string;
  meta?: RequestMetadata;
}

export class UpdateLeadDto extends PartialType(LeadDto) {
  @IsString()
  id: string; 
}


export class UpdateLeadRequestDto {
  @ValidateNested()
  @Type(() => UpdateLeadDto)
  lead: UpdateLeadDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  addresses?: AddressDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContactDto)
  contacts?: ContactDto[];
}

export class CreateLeadRequestDto {
  @ValidateNested()
  @Type(() => LeadDto)
  lead: LeadDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  addresses: AddressDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContactDto)
  contacts: ContactDto[];
}


