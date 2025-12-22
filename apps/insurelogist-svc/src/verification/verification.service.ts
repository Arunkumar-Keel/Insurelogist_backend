import { generateOtp } from '@app/shared/utils/otp.util';
import { Injectable } from '@nestjs/common';
import { CreateVerificationDto, OtpVerificationDto } from './dto/verification.dto';

@Injectable()
export class VerificationService {

  async sendverification(data: CreateVerificationDto & { meta?: any }) {
    const { mobile, email } = data;
    const otpLength = 6;
    const otp = generateOtp(otpLength);
    let result;
    if (mobile) {
      result = {
        type: 'MOBILE',
        mobile,
        otp,
        digit: otpLength

      };
    }

    if (email) {

      result = {
        type: 'EMAIL',
        email,
        otp,
        message: 'OTP sent to email',
      };
    }
    return result
  }

  async otpverification(data: OtpVerificationDto & { meta?: any }) {
    const { otp, mobile, email } = data;
    let result = {
      otp,
      mobile,
      email
    }
    return result;
  }
}
