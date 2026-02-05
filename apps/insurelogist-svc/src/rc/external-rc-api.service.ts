import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

@Injectable()
export class ExternalRcApiService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async fetchRc(vehicleNumber: string) {
    const apiUrl = this.configService.get<string>('RC_API_URL');
    const secretKey = this.configService.get<string>('RC_API_SECRET_KEY');
    const token = this.configService.get<string>('RC_API_TOKEN');

    if (!apiUrl) {
      throw new RpcException({
        code: 500,
        message: 'RC_API_URL is not defined',
      });
    }

    try {
      const response = await lastValueFrom(
        this.httpService.post(
          apiUrl,
          { vehicle_number: vehicleNumber, consent: 'Y' },
          {
            headers: {
              'Content-Type': 'application/json',
              secretkey: secretKey,
              token: token,
            },
          },
        ),
      );

      return response.data;

    } catch (error) {
      const err = error as AxiosError<any>;

      const status = err.response?.status ?? 500;
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'RC API request failed';

      throw new RpcException({
        code: status,
        message,
      });
    }
  }
}
