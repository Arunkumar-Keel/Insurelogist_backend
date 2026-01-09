import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Min, Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';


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
    example: '9876543210',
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

 
  @ApiPropertyOptional({
    example: 5,
    description: 'OTP expiry in minutes (MSG91 param: otp_expiry)',
  })
  @IsOptional()
  @IsInt({ message: 'expiry must be an integer' })
  @Min(1, { message: 'expiry minimum is 1 minute' })
  expiry?: number;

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

  @ApiPropertyOptional({
    example: 'text',
    description: 'Retry type for mobile OTP',
    enum: ['text', 'voice'],
  })
  @IsOptional()
  @IsIn(['text', 'voice'])
  retryType?: 'text' | 'voice';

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

