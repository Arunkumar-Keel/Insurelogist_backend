import { Module } from '@nestjs/common';
import { StateService } from './state.service';
import { StateController } from './state.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
    imports:[AuditModule],
  controllers: [StateController],
  providers: [StateService],
})
export class StateModule {}
