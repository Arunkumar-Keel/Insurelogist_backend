import { IsEmail, IsOptional, Matches } from "class-validator";

export class CreateVerificationDto {
  @IsOptional()
  @Matches(/^\d{10}$/, { message: 'Mobile must be a valid 10-digit number' })
  mobile?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email must be valid' })
  email?: string;
}


export class OtpVerificationDto {
  otp: string;
  mobile?: string;
  email?: string;
}