import { Module } from '@nestjs/common';
import { SchemaBindingService } from './schema-binding.service';
import { SchemaBindingController } from './schema-binding.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [SchemaBindingController],
  providers: [SchemaBindingService],
})
export class SchemaBindingModule {}
