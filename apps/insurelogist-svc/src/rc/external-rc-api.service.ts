import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class ExternalRcApiService {
  private readonly logger = new Logger(ExternalRcApiService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async fetchRc(vehicleNumber: string, attempt: number = 1): Promise<any> {
    const apiUrl = this.configService.get<string>('RC_API_URL');
    const token = this.configService.get<string>('RC_API_TOKEN');

    if (!apiUrl) {
      ResponseFactory.internalError('RC_API_URL is not defined');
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
            timeout: 8000,
          },
        ),
      );

      // In case the provider returns HTTP 200 with success: false and 5xx status_code
      if (response.data && response.data.success === false && response.data.status_code >= 500) {
        throw new Error(response.data.message || 'External RC API returned backend failure');
      }

      return response.data;
    } catch (error) {
      const err = error as AxiosError<any>;
      const status = err.response?.status ?? 500;
      const rawMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'RC API request failed';

      // Auto-retry once on 5xx or connection error
      if (attempt < 2 && (status >= 500 || !err.response)) {
        this.logger.warn(
          `External RC API attempt ${attempt} failed for ${vehicleNumber} (${rawMessage}). Retrying in 1s...`,
        );
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return this.fetchRc(vehicleNumber, attempt + 1);
      }

      this.logger.error(
        `External RC API failed for ${vehicleNumber} after attempt ${attempt}: ${JSON.stringify(
          err.response?.data || err.message,
        )}`,
      );

      const userFriendlyMessage =
        typeof rawMessage === 'string' && rawMessage.toLowerCase().includes('backend down')
          ? 'Vehicle verification service (Parivahan) is temporarily down. Please try again in a few moments.'
          : rawMessage;

      ResponseFactory.error(
        userFriendlyMessage,
        [{ code: 'RC_API_ERROR', message: userFriendlyMessage }],
        status >= 500 ? 503 : status,
      );
    }
  }
}

