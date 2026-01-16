import { generateOtp } from '@app/shared/utils/otp.util';
import { Injectable } from '@nestjs/common';
import { CreateVerificationDto, OtpVerificationDto, ResendOtpDto } from './dto/verification.dto';
// import { RedisService } from '@app/shared/redis/redis.service';
import { EmailService } from '@app/shared/email/email.service';
import { Msg91Service } from '@app/shared/msg91';
import { ResponseFactory } from '@app/shared';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class VerificationService {
  constructor(
    // private readonly redisService: RedisService,
    private readonly emailService: EmailService,
    private readonly msg91Service: Msg91Service,
    private configService: ConfigService,

  ) { }

  async sendverification(data: CreateVerificationDto & { meta?: any }) {
    const { mobile, email } = data;

    const otpLength = this.configService.get<number>(
      'MSG91_OTP_LENGTH',
      6,
    );
    const expiry = data.expiry ?? this.configService.get<number>(
      'MSG91_EXPIRY',
      5,
    );

    let result;

    if (mobile) {
      const formattedMobile = mobile.startsWith('+') ? mobile : `+${mobile}`;


      const msg91Response = await this.msg91Service.sendOtp({
        mobile: formattedMobile,
        otpLength,
        expiry,
      });
      if (msg91Response.type !== 'success') {
        return ResponseFactory.badRequest(msg91Response.message)
      }
      result = {
        type: 'MOBILE',
        mobile: formattedMobile,
        digit: otpLength,
        expiry,
        provider: 'MSG91',
        status: msg91Response?.type || 'SUCCESS',
      };
    }

    if (email) {
      const otp = generateOtp(otpLength);
      const key = `otp:${email}`;

      // await this.redisService.set(key, otp, expiry * 60);

      await this.emailService.sendMail(
        email,
        'Your OTP Code',
        `Your OTP code is ${otp}. It is valid for ${expiry} minutes.`,
      );

      result = {
        type: 'EMAIL',
        email,
        digit: otpLength,
        expiry,
      };
    }

    return result;
  }


  async otpVerification(data: OtpVerificationDto & { meta?: any }) {
    try {
      const { otp, mobile } = data;
      if (!mobile) {
        throw new Error('Mobile number is required for OTP verification');
      }

      const formattedMobile = mobile.startsWith('+') ? mobile : `+${mobile}`;

      const msg91Response = await this.msg91Service.verifyOtp({
        mobile: formattedMobile,
        otp,
      });
      if (msg91Response.type !== 'success') {
        return ResponseFactory.badRequest(msg91Response.message)
      }

      return {
        verified: true,
        mobile: formattedMobile,
      };
    } catch (error) {
      console.error(error, 'error verifying OTP');
      throw error
    }
  }

  async resendOtp(data: ResendOtpDto & { meta?: any }) {
    const { mobile } = data;

    if (!mobile) {
      return ResponseFactory.notFound('mobile number not found');
    }

    const formattedMobile = mobile.startsWith('+') ? mobile : `+${mobile}`;

    const retryResponse = await this.msg91Service.resendOtp({
      mobile: formattedMobile,
      retryType: 'text',
    });
    if (retryResponse.type !== 'success') {
      return ResponseFactory.badRequest(retryResponse.message)
    }
    const otpLength = this.configService.get<number>(
      'MSG91_OTP_LENGTH',
      6,
    );
    const expiry = this.configService.get<number>(
      'MSG91_EXPIRY',
      5,
    );
    if (retryResponse.type === 'success') {
      return {
        type: 'Mobile',
        mobile,
        digit: otpLength,
        expiry
      };
    }


    const newOtp = await this.msg91Service.sendOtp({
      mobile: formattedMobile,
      otpLength: Number(process.env.MSG91_OTP_LENGTH),
      expiry: Number(process.env.MSG91_EXPIRY),
    });

    if (newOtp.type !== 'success') {
      return ResponseFactory.badRequest(newOtp.message);
    }

    return {
      type: 'Mobile',
      mobile,
      digit: Number(process.env.MSG91_OTP_LENGTH),
      expiry: Number(process.env.MSG91_EXPIRY),
    };
  }


}
