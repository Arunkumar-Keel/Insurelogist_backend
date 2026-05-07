import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsArray,
  IsNumber,
  IsPositive,
  ValidateNested,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  Validate,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import {
  ApiProperty,
  ApiPropertyOptional,
  ApiHideProperty,
} from '@nestjs/swagger';
import { ContactDto, UpdateContactDto } from './contact.dto';
import { AddressDto, UpdateLeadAddressDto } from './address.dto';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ContactType } from '@app/shared/enums/master-management-svc.enums';

// ---------------------------------------------------------------------------
// Custom validator: contacts must include at least one mobile & one email
// ---------------------------------------------------------------------------
@ValidatorConstraint({ name: 'RequiredMobileAndEmail', async: false })
export class RequiredMobileAndEmailValidator
  implements ValidatorConstraintInterface
{
  validate(contacts: any[], _args: ValidationArguments) {
    if (!Array.isArray(contacts)) return false;
    const hasMobile = contacts.some(
      (c) => c.contactType === ContactType.mobile && !!c.value,
    );
    const hasEmail = contacts.some(
      (c) => c.contactType === ContactType.email && !!c.value,
    );
    return hasMobile && hasEmail;
  }

  defaultMessage(_args: ValidationArguments) {
    return 'At least one MOBILE and one EMAIL contact is required';
  }
}

// ---------------------------------------------------------------------------
// Create Lead DTO
// ---------------------------------------------------------------------------
export class CreateLeadDto {
  // ── Basic ──────────────────────────────────────────────────────────────────
  @ApiProperty({ example: 'TENANT-001', description: 'Tenant ID' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiProperty({ example: 'Arun', description: 'Lead first name' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Kumar', description: 'Lead last name' })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({
    example: '1995-06-15',
    description: 'Date of birth (ISO 8601)',
  })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({
    example: 'posp',
    description: 'POSP type (posp | insposp | inschildposp)',
  })
  @IsOptional()
  @IsString()
  pospType?: string;

  @ApiPropertyOptional({ description: 'Source type ID (KeyValueStore)' })
  @IsOptional()
  @IsString()
  sourceTypeId?: string;

  @ApiPropertyOptional({ description: 'POSP ID' })
  @IsOptional()
  @IsString()
  pospId?: string;

  @ApiPropertyOptional({ description: 'POSP Code' })
  @IsOptional()
  @IsString()
  pospCode?: string;

  @ApiPropertyOptional({ description: 'Lead status ID (KeyValueStore)' })
  @IsOptional()
  @IsString()
  statusId?: string;

  @ApiProperty({ description: 'General product ID (masters service)' })
  @IsString()
  gProductId: string;

  @ApiProperty({ description: 'General sub-product ID (masters service)' })
  @IsString()
  gSubProductId: string;

  @ApiPropertyOptional({ description: 'Disposition ID (KeyValueStore)' })
  @IsOptional()
  @IsString()
  dispositionId?: string;

  @ApiPropertyOptional({ example: 'Follow-up required' })
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // ── Assignment ─────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ description: 'Cluster lead ID' })
  @IsOptional()
  @IsString()
  clusterLeadId?: string;

  @ApiPropertyOptional({ description: 'Assigned ops member ID' })
  @IsOptional()
  @IsString()
  assignedToOpsId?: string;

  // ── Follow-up ──────────────────────────────────────────────────────────────
  @ApiPropertyOptional({
    example: '2026-05-01T10:30:00.000Z',
    description: 'Next follow-up date-time (ISO 8601)',
  })
  @IsOptional()
  @IsString()
  nextFollowUp?: string;

  @ApiPropertyOptional({ description: 'Call-back reason ID (KeyValueStore)' })
  @IsOptional()
  @IsString()
  callbackReasonId?: string;

  @ApiPropertyOptional({ example: 'Customer busy' })
  @IsOptional()
  @IsString()
  callbackReasonText?: string;

  @ApiPropertyOptional({ description: 'Not-interested reason ID (KeyValueStore)' })
  @IsOptional()
  @IsString()
  notInterestedReasonId?: string;

  @ApiPropertyOptional({ example: 'Price too high' })
  @IsOptional()
  @IsString()
  notInterestedText?: string;

  // ── Conversion ─────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ example: 'POL-2026-001', description: 'Policy number (required for CONVERTED status)' })
  @IsOptional()
  @IsString()
  policyNumber?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/policy.pdf' })
  @IsOptional()
  @IsString()
  policyDocumentUrl?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isConverted?: boolean;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/quote.pdf' })
  @IsOptional()
  @IsString()
  quoteDocumentUrl?: string;

  // ── Payment ────────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ example: 'UPI', description: 'Payment mode' })
  @IsOptional()
  @IsString()
  paymentMode?: string;

  @ApiPropertyOptional({ example: 'TXN123456' })
  @IsOptional()
  @IsString()
  transactionRefNo?: string;

  @ApiPropertyOptional({
    example: '2026-04-28T10:00:00.000Z',
    description: 'Payment date-time (ISO 8601)',
  })
  @IsOptional()
  @IsString()
  paymentDateTime?: string;

  @ApiPropertyOptional({ example: 12500.0, description: 'Premium amount' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  premiumAmount?: number;

  @ApiPropertyOptional({ example: 'Galaxy Health Insurance' })
  @IsOptional()
  @IsString()
  insuranceCompany?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/proof.pdf' })
  @IsOptional()
  @IsString()
  paymentProofUrl?: string;

  // ── Contacts ───────────────────────────────────────────────────────────────
  @ApiProperty({
    type: () => [ContactDto],
    description: 'Contact list – must include at least one MOBILE and one EMAIL',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContactDto)
  @Validate(RequiredMobileAndEmailValidator)
  contacts: ContactDto[];

  // ── Addresses ──────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ type: () => [AddressDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  addresses?: AddressDto[];
}

// ---------------------------------------------------------------------------
// Update Lead DTO  (all fields optional)
// ---------------------------------------------------------------------------
export class UpdateLeadDto {
  // ── Basic ──────────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ example: 'Arun' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Kumar' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ example: '1995-06-15' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({ example: 'posp' })
  @IsOptional()
  @IsString()
  pospType?: string;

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
  pospCode?: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // ── Assignment ─────────────────────────────────────────────────────────────
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  clusterLeadId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assignedToOpsId?: string;

  // ── Follow-up ──────────────────────────────────────────────────────────────
  @ApiPropertyOptional({
    example: '2026-05-01T10:30:00.000Z',
    description: 'Next follow-up date-time (ISO 8601)',
  })
  @IsOptional()
  @IsString()
  nextFollowUp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  callbackReasonId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  callbackReasonText?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notInterestedReasonId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notInterestedText?: string;

  // ── Conversion ─────────────────────────────────────────────────────────────
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  policyNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  policyDocumentUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isConverted?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  quoteDocumentUrl?: string;

  // ── Payment ────────────────────────────────────────────────────────────────
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  paymentMode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  transactionRefNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  paymentDateTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @IsPositive()
  premiumAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  insuranceCompany?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  paymentProofUrl?: string;

  // ── Contacts ───────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ type: () => [UpdateContactDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateContactDto)
  contacts?: UpdateContactDto[];

  // ── Addresses ──────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ type: () => [UpdateLeadAddressDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateLeadAddressDto)
  addresses?: UpdateLeadAddressDto[];
}

// ---------------------------------------------------------------------------
// Wrapper DTOs  (used by create / update endpoints)
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// List / Pagination DTO
// ---------------------------------------------------------------------------
export class ListLeadRequestDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by source type ID' })
  @IsOptional()
  @IsString()
  sourceTypeId?: string;

  @ApiPropertyOptional({ description: 'Filter by POSP ID' })
  @IsOptional()
  @IsString()
  pospId?: string;

  @ApiPropertyOptional({ description: 'Filter by POSP Code' })
  @IsOptional()
  @IsString()
  pospCode?: string;

  @ApiPropertyOptional({ description: 'Filter by status ID' })
  @IsOptional()
  @IsString()
  statusId?: string;

  @ApiPropertyOptional({ description: 'Filter by product ID' })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional({ description: 'Filter by sub-product ID' })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({ description: 'Filter by disposition ID' })
  @IsOptional()
  @IsString()
  dispositionId?: string;

  @ApiPropertyOptional({ description: 'Filter by assigned ops member ID' })
  @IsOptional()
  @IsString()
  assignedToOpsId?: string;

  @ApiPropertyOptional({ description: 'Filter by cluster lead ID' })
  @IsOptional()
  @IsString()
  clusterLeadId?: string;
}
