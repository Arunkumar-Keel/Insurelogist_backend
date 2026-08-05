import { Module } from '@nestjs/common';
import { GeneralDocumentController } from './general-document.controller';
import { GeneralDocumentService } from './general-document.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [GeneralDocumentController],
  providers: [GeneralDocumentService],
  exports: [GeneralDocumentService],
})
export class GeneralDocumentModule {}
