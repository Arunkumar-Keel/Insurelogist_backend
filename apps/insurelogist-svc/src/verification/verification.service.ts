import { generateOtp } from '@app/shared/utils/otp.util';
import { Injectable } from '@nestjs/common';
import { CreateVerificationDto, OtpVerificationDto } from './dto/verification.dto';
import { ResponseFactory } from '@app/shared';
// import { RedisService } from '@app/shared/redis/redis.service';
import { EmailService } from '@app/shared/email/email.service';

@Injectable()
export class VerificationService {
  constructor(
    // private readonly redisService: RedisService,
    private readonly emailService: EmailService,
  ) {}

  async sendverification(data: CreateVerificationDto & { meta?: any }) {
    const { mobile, email } = data;
    const otpLength = 6;
    const otp = generateOtp(otpLength);
    const key = mobile ? `otp:${mobile}` : `otp:${email}`;

    // await this.redisService.set(key, otp, 600);

    let result;

    if (mobile) {
      result = {
        type: 'MOBILE',
        mobile,
        otp, 
        digit: otpLength,
      };
    }

    if (email) {
      await this.emailService.sendMail(
        email,
        'Your OTP Code',
        `Your OTP code is ${otp}. It is valid for 5 minutes.`,
      );

      result = {
        type: 'EMAIL',
        email,
        otp, 
        digit: otpLength,
      };
    }

    return result;
  }


 async otpVerification(data: OtpVerificationDto & { meta?: any }) {
    const { otp, mobile, email } = data;
    const key = mobile ? `otp:${mobile}` : `otp:${email}`;

    // const storedOtp = await this.redisService.get(key);

    // if (!storedOtp) {
    //   return ResponseFactory.notFound('OTP expired or not found');
    // }

    // if (storedOtp !== otp) {
    //  return  ResponseFactory.notFound('Invalid OTP');
    // }

    // await this.redisService.del(key);

    return {
      verified: true,
      mobile,
      email,
    };
  }
}
