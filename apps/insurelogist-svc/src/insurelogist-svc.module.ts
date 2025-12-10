import { Module } from '@nestjs/common';
import { InsurelogistSvcController } from './insurelogist-svc.controller';
import { InsurelogistSvcService } from './insurelogist-svc.service';

@Module({
  imports: [],
  controllers: [InsurelogistSvcController],
  providers: [InsurelogistSvcService],
})
export class InsurelogistSvcModule {}
