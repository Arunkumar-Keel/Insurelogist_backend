import { Inject, Injectable } from '@nestjs/common';
import { CreateVerificationDto, OtpVerificationDto, ResendOtpDto } from './dto/verification.dto';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

interface ICrmServiceGrpc {
  sendVerification(data: CreateVerificationDto, meta?: Record<string, any>): Observable<any>;
  otpVerification(data: OtpVerificationDto, meta?: Record<string, any>): Observable<any>;
  resendOtp(data: ResendOtpDto, meta?: Record<string, any>): Observable<any>;

}
@Injectable()
export class VerificationService {
  private grpcService: ICrmServiceGrpc;

  constructor(@Inject('INSURELOGIST') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<ICrmServiceGrpc>('InsurelogistService');
  }

  async sendVerification(dto: CreateVerificationDto, meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.sendVerification(payload));


  }

  async otpVerification(dto: OtpVerificationDto, meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.otpVerification(payload));


  }
async resendOtp(dto: ResendOtpDto, meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.resendOtp(payload));


  }

}
