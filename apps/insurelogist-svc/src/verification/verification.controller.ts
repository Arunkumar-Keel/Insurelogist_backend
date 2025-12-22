import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateVerificationDto, OtpVerificationDto } from './dto/verification.dto';

@Controller('verification')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) { }

  @GrpcMethod('InsurelogistService', 'SendVerification')
  async sendverification(data: CreateVerificationDto & { meta?: any }) {
    return this.verificationService.sendverification(data);
  }

  @GrpcMethod('InsurelogistService', 'OtpVerification')
  async otpverification(data: OtpVerificationDto & { meta?: any }) {
    return this.verificationService.otpverification(data);
  }
}
