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
  @IsOptional() @IsString() tenantId?: string;
  @IsString() firstName: string;
  @IsString() lastName: string;
  @IsOptional() @IsDateString() dateOfBirth?: Date;
  @IsOptional() @IsString() sourceTypeId?: string;
  @IsOptional() @IsString() pospId?: string;
  @IsOptional() @IsString() pospCode?: string;
  @IsOptional() @IsString() statusId?: string;
  @IsString() gProductId: string;
  @IsString() gSubProductId: string;
  @IsOptional() @IsString() dispositionId?: string;
  @IsOptional() @IsString() remarks?: string;
  @IsOptional() @IsBoolean() isActive?: boolean = true;
  @IsOptional() @IsString() pospType?: string;
  @IsOptional() @IsString() clusterLeadId?: string;
  @IsOptional() @IsString() assignedToOpsId?: string;
  @IsOptional() @IsString() nextFollowUp?: string;
  @IsOptional() @IsString() callbackReasonId?: string;
  @IsOptional() @IsString() callbackReasonText?: string;
  @IsOptional() @IsString() notInterestedReasonId?: string;
  @IsOptional() @IsString() notInterestedText?: string;
  @IsOptional() @IsString() policyNumber?: string;
  @IsOptional() @IsString() policyDocumentUrl?: string;
  @IsOptional() @IsBoolean() isConverted?: boolean;
  @IsOptional() @IsString() quoteDocumentUrl?: string;
  @IsOptional() @IsString() paymentMode?: string;
  @IsOptional() @IsString() transactionRefNo?: string;
  @IsOptional() @IsString() paymentDateTime?: string;
  @IsOptional() premiumAmount?: number;
  @IsOptional() @IsString() insuranceCompany?: string;
  @IsOptional() @IsString() paymentProofUrl?: string;
  @IsOptional() @IsString() authToken?: string;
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


