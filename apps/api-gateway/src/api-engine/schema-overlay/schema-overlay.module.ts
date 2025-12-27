import { Module } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { SchemaOverlayController } from './schema-overlay.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [SchemaOverlayController],
  providers: [SchemaOverlayService],
})
export class SchemaOverlayModule {}
