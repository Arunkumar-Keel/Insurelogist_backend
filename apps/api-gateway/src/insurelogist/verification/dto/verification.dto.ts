import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail,IsNotEmpty, IsOptional, IsString, Matches, Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';


@ValidatorConstraint({ name: 'exactlyOne', async: false })
class ExactlyOneConstraint implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    const obj = args.object as any;
    // true if exactly one of mobile or email is provided
    return (!!obj.mobile && !obj.email) || (!!obj.email && !obj.mobile);
  }

  defaultMessage(args: ValidationArguments) {
    return 'Exactly one of mobile or email must be provided';
  }
}

export class CreateVerificationDto {
  @ApiPropertyOptional({
    example: '+919876543210',
    description: '10-digit mobile number (without country code)',
  })
  @IsOptional()
  // Mobile must start with optional + and 7-15 digits (for international support)
  @Matches(/^(\+?\d{7,15})$/, { message: 'Mobile must be a valid number with country code' })
  mobile?: string;

  @ApiPropertyOptional({
    example: 'user@example.com',
    description: 'Email address for OTP',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Email must be valid' })
  email?: string;

 
 

  @Validate(ExactlyOneConstraint)
  _exactlyOneCheck?: any;
}


export class ResendOtpDto {
  @ApiPropertyOptional({
    example: '+919876543210',
    description: '10-digit mobile number (without country code)',
  })
  @IsOptional()
  // Mobile must start with optional + and 7-15 digits (for international support)
  @Matches(/^(\+?\d{7,15})$/, { message: 'Mobile must be a valid number with country code' })
  mobile?: string;

  @ApiPropertyOptional({
    example: 'user@example.com',
    description: 'Email address for OTP',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Email must be valid' })
  email?: string;

 

  @Validate(ExactlyOneConstraint)
  _exactlyOneCheck?: any;
}


export class OtpVerificationDto {
  @ApiProperty({
    example: '123456',
    description: 'OTP sent to mobile or email',
  })
  @IsString()
  @IsNotEmpty()
  otp: string;

  @ApiPropertyOptional({
    example: '+919876543210',
    description: 'Mobile number used for OTP',
  })
  @IsOptional()
  @Matches(/^(\+?\d{7,15})$/, { message: 'Mobile must be a valid number with country code' })
  mobile?: string;

  @ApiPropertyOptional({
    example: 'user@example.com',
    description: 'Email used for OTP',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Email must be valid' })
  email?: string;

  @Validate(ExactlyOneConstraint)
  _exactlyOneCheck?: any;
}

