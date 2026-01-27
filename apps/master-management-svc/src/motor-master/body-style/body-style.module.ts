import { Module } from '@nestjs/common';
import { BodyStyleService } from './body-style.service';
import { BodyStyleController } from './body-style.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [BodyStyleController],
  providers: [BodyStyleService],
})
export class BodyStyleModule {}
