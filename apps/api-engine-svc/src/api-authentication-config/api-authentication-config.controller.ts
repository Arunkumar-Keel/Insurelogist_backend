import { Controller } from '@nestjs/common';
import { ApiAuthenticationConfigService } from './api-authentication-config.service';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('api-authentication-config')
export class ApiAuthenticationConfigController {
  constructor(private readonly apiAuthenticationConfigService: ApiAuthenticationConfigService) { }

  @GrpcMethod('ApiEngineService', 'GetApiAuthenticationConfig')
  async getAuthConfig(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const authConfig = await this.apiAuthenticationConfigService.getApiAuthenticationConfig(id, meta);
    return authConfig;
  };

  @GrpcMethod('ApiEngineService', 'ListApiAuthenticationConfigs')
  async listAuthConfigs(payload: any) {
    return await this.apiAuthenticationConfigService.listApiAuthenticationConfigs(payload);
  }

}