import { Module } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { SchemaOverlayController } from './schema-overlay.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [SchemaOverlayController],
  providers: [SchemaOverlayService],
})
export class SchemaOverlayModule {}
