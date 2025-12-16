import { ContactType } from '@app/shared/enums/master-management-svc.enums';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateContactDto {
  @ApiPropertyOptional({ example: 'contact-uuid' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: '9876543210', description: 'Contact value' })
  @IsString()
  value: string;

  @ApiProperty({ enum: ContactType, example: 'mobile' })
  @IsEnum(ContactType)
  contactType: ContactType;

  @ApiPropertyOptional({ example: true, default: false })
  @IsOptional()
  @IsBoolean()
  primary?: boolean = false;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class ContactDto {
  @ApiProperty({ example: '9876543210', description: 'Contact value' })
  @IsString()
  value: string;

  @ApiProperty({ enum: ContactType, example: 'mobile' })
  @IsEnum(ContactType)
  contactType: ContactType;

  @ApiPropertyOptional({ example: true, default: false })
  @IsOptional()
  @IsBoolean()
  primary?: boolean = false;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}
