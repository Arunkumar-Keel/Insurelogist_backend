import { Module } from '@nestjs/common';
import { GeneralMasterController } from './general-master.controller';
import { GeneralMasterService } from './general-master.service';

@Module({
  controllers: [GeneralMasterController],
  providers: [GeneralMasterService]
})
export class GeneralMasterModule {}
