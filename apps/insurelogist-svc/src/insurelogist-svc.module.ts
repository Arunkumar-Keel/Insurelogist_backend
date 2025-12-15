import { Module } from '@nestjs/common';
import { InsurelogistSvcController } from './insurelogist-svc.controller';
import { InsurelogistSvcService } from './insurelogist-svc.service';
import { CrmModule } from './crm/crm.module';

@Module({
  imports: [CrmModule],
  controllers: [InsurelogistSvcController],
  providers: [InsurelogistSvcService],
})
export class InsurelogistSvcModule {}
