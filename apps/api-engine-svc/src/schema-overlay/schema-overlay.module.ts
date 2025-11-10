import { Module } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { SchemaOverlayController } from './schema-overlay.controller';
import { PrismaService } from '../prisma-service/prisma.service';

@Module({
  controllers: [SchemaOverlayController],
  providers: [SchemaOverlayService,PrismaService],
})
export class SchemaOverlayModule {}
