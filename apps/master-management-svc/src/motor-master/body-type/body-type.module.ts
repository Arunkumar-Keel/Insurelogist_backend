import { Module } from '@nestjs/common';
import { BodyTypeService } from './body-type.service';
import { BodyTypeController } from './body-type.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
     imports:[AuditModule],
  controllers: [BodyTypeController],
  providers: [BodyTypeService,PrismaService],
})
export class BodyTypeModule {}
