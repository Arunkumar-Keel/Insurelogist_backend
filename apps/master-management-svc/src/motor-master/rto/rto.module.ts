import { Module } from '@nestjs/common';
import { RtoService } from './rto.service';
import { RtoController } from './rto.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [RtoController],
  providers: [RtoService],
})
export class RtoModule {}
