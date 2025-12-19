import { Controller, Get, Post, Body, Patch, Param, Delete,Req } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import type { Request as ExpressRequest } from 'express';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateVerificationDto, OtpVerificationDto } from './dto/verification.dto';

@Controller('verification')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

   @Post('send-otp')
  @ApiOperation({ summary: 'Send verification code to mobile or email' })
  @ApiResponse({
    status: 201,
    description: 'Verification sent  successfully',
    type: BaseResponse<any>,
  })
  async sendVerification(
    @Body() dto: CreateVerificationDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);

    if (!dto.mobile && !dto.email) {
      return ResponseFactory.badRequest('Either mobile or email must be provided');
    }

    const result = await this.verificationService.sendVerification(dto, meta);
    return ResponseFactory.created(result, 'Verification sent successfully');
  }

   @Post('otp-verify')
  @ApiOperation({ summary: 'otp Verification' })
  @ApiResponse({
    status: 201,
    description: 'Verification  successfully',
    type: BaseResponse<any>,
  })
   async otpVerification(
    @Body() dto: OtpVerificationDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);

    

    const result = await this.verificationService.otpVerification(dto, meta);
    return ResponseFactory.created(result, 'otp verified successfully');
  }
   
}
