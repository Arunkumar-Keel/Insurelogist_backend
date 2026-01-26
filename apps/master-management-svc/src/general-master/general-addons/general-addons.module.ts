import { Module } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { GeneralAddonsController } from './general-addons.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [GeneralAddonsController],
  providers: [GeneralAddonsService],
})
export class GeneralAddonsModule {}
