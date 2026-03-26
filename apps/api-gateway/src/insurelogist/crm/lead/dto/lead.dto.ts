import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsArray,
  ValidateNested,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  Validate,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContactDto, UpdateContactDto } from './contact.dto';
import { AddressDto, UpdateLeadAddressDto } from './address.dto';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ContactType } from '@app/shared/enums/master-management-svc.enums';

@ValidatorConstraint({ name: 'RequiredMobileAndEmail', async: false })
export class RequiredMobileAndEmailValidator
  implements ValidatorConstraintInterface
{
  validate(contacts: any[], args: ValidationArguments) {
    if (!Array.isArray(contacts)) return false;

    const hasMobile = contacts.some(
      (c) => c.contactType === ContactType.mobile && !!c.value,
    );

    const hasEmail = contacts.some(
      (c) => c.contactType === ContactType.email && !!c.value,
    );

    return hasMobile && hasEmail;
  }

  defaultMessage(args: ValidationArguments) {
    return 'At least one MOBILE and one EMAIL contact is required';
  }
}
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
 @ApiProperty({ example: 'posp' })
  @IsString()
  pospType: string;
  // -------- Meta --------
  @ApiProperty()
  @IsOptional()
  @IsString()
  sourceTypeId: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  pospId: string;

  @ApiProperty()
  @IsOptional()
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
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContactDto)
  @Validate(RequiredMobileAndEmailValidator)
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
 @ApiPropertyOptional({ example: 'posp' })
  @IsOptional()
  @IsString()
  pospType: string;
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
  @ApiProperty({ type: () => [UpdateContactDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateContactDto)
  contacts: UpdateContactDto[];

  // -------- Addresses (Array) --------
  @ApiProperty({ type: () => [UpdateLeadAddressDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateLeadAddressDto)
  addresses: UpdateLeadAddressDto[];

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
