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
        {
          id_number: vehicleNumber,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`, 
          },
          timeout: 5000, 
        },
      ),
    );

    console.log(response.data, 'RC RESPONSE');

    return response.data;
  } catch (error) {
    const err = error as AxiosError<any>;

    console.error(err.response?.data || err.message);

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
