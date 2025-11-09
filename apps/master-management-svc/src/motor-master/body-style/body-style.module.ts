import { Module } from '@nestjs/common';
import { BodyStyleService } from './body-style.service';
import { BodyStyleController } from './body-style.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [BodyStyleController],
  providers: [BodyStyleService,PrismaService],
})
export class BodyStyleModule {}
