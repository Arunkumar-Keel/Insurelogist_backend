import { Module } from '@nestjs/common';
import { InsurelogistSvcController } from './insurelogist-svc.controller';
import { InsurelogistSvcService } from './insurelogist-svc.service';
import { CrmModule } from './crm/crm.module';
import { VerificationModule } from './verification/verification.module';
import { PrismaModule } from './prisma-service/prisma.module';
import { RcModule } from './rc/rc.module';
import { GrpcHealthModule } from '@app/shared/health-check/health-check.module';
import { ConfigService } from '@nestjs/config';
import { PageModule } from './page/page.module';
import { PaymentModule } from './payment/payment.module';
import { ProposalModule } from './proposal/proposal.module';
import { NotificationModule } from './notification/notification.module';
import { EmailModule } from '@app/shared/email/email.module';

@Module({
  imports: [
    EmailModule,
    CrmModule,
    VerificationModule,
    PrismaModule,
    RcModule,
    GrpcHealthModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        port: Number(config.getOrThrow("GRPC_INSURELOGIST_PORT")),
        serviceName: config.getOrThrow("GRPC_INSURELOGIST_NAME"),
        // checkIntervalMs: config.get<number>("GRPC_CHECK_INTERVAL"),
        // maxFailures: config.get<number>("GRPC_MAX_FAILURES"),
        // timeoutMs: config.get<number>("GRPC_TIMEOUT"),
        // initialDelayMs: config.get<number>("GRPC_INITIAL_DELAY"),
      }),
    }),
    PageModule,
    PaymentModule,
    ProposalModule,
    NotificationModule,
  ],
  controllers: [InsurelogistSvcController],
  providers: [InsurelogistSvcService],
})
export class InsurelogistSvcModule {}
