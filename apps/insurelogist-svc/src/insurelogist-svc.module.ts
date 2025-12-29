import { Module } from '@nestjs/common';
import { InsurelogistSvcController } from './insurelogist-svc.controller';
import { InsurelogistSvcService } from './insurelogist-svc.service';
import { CrmModule } from './crm/crm.module';
import { VerificationModule } from './verification/verification.module';


@Module({
  imports: [CrmModule, VerificationModule],
  controllers: [InsurelogistSvcController],
  providers: [InsurelogistSvcService],
})
export class InsurelogistSvcModule {}
