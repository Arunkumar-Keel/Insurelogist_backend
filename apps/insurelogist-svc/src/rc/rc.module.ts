import { Module } from '@nestjs/common';
import { RcService } from './rc.service';
import { RcController } from './rc.controller';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { GrpcValidationModule } from '@app/shared';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { ExternalRcApiService } from './external-rc-api.service';

@Module({
   imports: [
      ConfigModule.forRoot({ isGlobal: true }),
      HttpModule,
      GrpcValidationModule,
      AuditModule,
    ],
  controllers: [RcController],
  providers: [RcService,ExternalRcApiService],
})
export class RcModule {}
