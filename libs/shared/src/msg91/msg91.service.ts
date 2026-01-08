import axios from 'axios';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class Msg91Service {
  private readonly logger = new Logger(Msg91Service.name);

  private readonly baseUrl = process.env.MSG91_BASE_URL??'https://control.msg91.com/api/v5/otp';
  private readonly authKey = process.env.MSG91_AUTH_KEY;
  private readonly templateId = process.env.MSG91_TEMPLATE_ID;
 private readonly otpLength = Number(process.env.MSG91_OTP_LENGTH) || 6;
  private readonly expiry = Number(process.env.MSG91_EXPIRY) || 6;

  async sendOtp(params: {
    mobile: string;
    otpLength: number;
    expiry: number;
  }) {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          mobile: params.mobile,
          otp_length: this.otpLength,
          otp_expiry: this.expiry,
          template_id: this.templateId,
          authkey: this.authKey,
          realTimeResponse: 1, 
        },
         data: {
         
          expiry: this.expiry,
         
        },
      });
      console.log(response.data,"responseeee")
console.log(response,"bhbbhhbbhhb")
      return response.data;
    } catch (error) {
     
      this.logger.error(
        `Failed to send OTP | mobile=${params.mobile}`,
        error?.response?.data || error.message
      );

      throw error;
    }
  }
 async verifyOtp(params: { mobile: string; otp: string }) {
  try {
    // Remove '+' for MSG91 if your account expects country code without '+'
    const formattedMobile = params.mobile.startsWith('+')
      ? params.mobile.slice(1)
      : params.mobile;

    const response = await axios.get(`${this.baseUrl}/verify`, {
      params: {
        mobile: formattedMobile, // just country code + number
        otp: params.otp,
      },
      headers: {
        'authkey': this.authKey, // header only, remove from query
      },
    });

    return response.data; // { type: 'success' | 'error', message: string }
  } catch (error) {
    this.logger.error(
      `Failed to verify OTP | mobile=${params.mobile}`,
      error?.response?.data || error.message,
    );
    throw error;
  }
}

async resendOtp(params: {
  mobile: string;
  retryType?: 'text' | 'voice';
}) {
  try {
    console.log(params.retryType,"retryType")
    const formattedMobile = params.mobile.startsWith('+')
      ? params.mobile.slice(1)
      : params.mobile;

    const response = await axios.get(`${this.baseUrl}/retry`, {
      params: {
        mobile: formattedMobile,
        retrytype: params.retryType ?? 'text',
      },
      headers: {
        authkey: this.authKey,
      },
    });

    return response.data;
  } catch (error) {
    this.logger.error(
      `Failed to resend OTP | mobile=${params.mobile}`,
      error?.response?.data || error.message,
    );
    throw error;
  }
}


}
