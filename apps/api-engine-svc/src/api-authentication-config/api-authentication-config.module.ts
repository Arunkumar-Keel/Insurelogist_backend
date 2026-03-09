import { Module } from '@nestjs/common';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { ApiAuthenticationConfigController } from './api-authentication-config.controller';
import { ApiAuthenticationConfigService } from './api-authentication-config.service';

@Module({
  imports:[AuditModule],
  controllers: [ApiAuthenticationConfigController],
  providers: [ApiAuthenticationConfigService],
})
export class ApiAuthenticationConfigModule {}
