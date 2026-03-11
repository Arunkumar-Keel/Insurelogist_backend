import { Module } from '@nestjs/common';
import { GeneralInsurerService } from './general-insurer.service';
import { GeneralInsurerController } from './general-insurer.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
   imports:[AuditModule],
  controllers: [GeneralInsurerController],
  providers: [GeneralInsurerService],
})
export class GeneralInsurerModule {}
