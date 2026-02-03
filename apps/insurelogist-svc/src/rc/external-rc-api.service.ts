import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class ExternalRcApiService {
    constructor(
        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
    ) { }

    async fetchRc(vehicleNumber: string) {
        const apiUrl = this.configService.get<string>('RC_API_URL');
        const secretKey = this.configService.get<string>('RC_API_SECRET_KEY');
        const token = this.configService.get<string>('RC_API_TOKEN');
        if (!apiUrl) {
            throw new Error('RC_API_URL is not defined in config');
        }
        const body = {
            vehicle_number: vehicleNumber,
            consent: 'Y',
        };

        const headers = {
            'Content-Type': 'application/json',
            secretkey: secretKey,
            token: token,
        };

        const response = await lastValueFrom(
            this.httpService.post(apiUrl, body, { headers }),
        );
        return response?.data;
    }
}
