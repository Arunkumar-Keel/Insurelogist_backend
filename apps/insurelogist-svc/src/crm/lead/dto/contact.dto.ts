import { ContactType } from '@app/shared/enums/master-management-svc.enums';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

export class ContactDto {
  @IsOptional()
  @IsString()
  id?: string;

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


