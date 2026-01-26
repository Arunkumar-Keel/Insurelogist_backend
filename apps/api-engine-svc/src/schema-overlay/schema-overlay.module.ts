import { Module } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { SchemaOverlayController } from './schema-overlay.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [SchemaOverlayController],
  providers: [SchemaOverlayService],
})
export class SchemaOverlayModule {}
