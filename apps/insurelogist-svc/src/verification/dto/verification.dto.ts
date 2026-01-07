import { IsEmail, IsIn, IsOptional, Matches } from "class-validator";

export class CreateVerificationDto {
  @IsOptional()
  // Mobile must start with optional + and 7-15 digits (for international support)
  @Matches(/^(\+?\d{7,15})$/, { message: 'Mobile must be a valid number with country code' })
  mobile?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email must be valid' })
  email?: string;

  otpLength?: number;
  expiry?: number;
}


export class OtpVerificationDto {
  otp: string;
  mobile?: string;
  email?: string;
}

export class ResendOtpDto {
  @IsOptional()
  // Mobile must start with optional + and 7-15 digits (for international support)
  @Matches(/^(\+?\d{7,15})$/, { message: 'Mobile must be a valid number with country code' })
  mobile?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email must be valid' })
  email?: string;
  @IsOptional()
  @IsIn(['text', 'voice'])
  retryType?: 'text' | 'voice';

}
