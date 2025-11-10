import { Module } from '@nestjs/common';
import { PrismaService } from "../../prisma/prisma.service";
import { MmvController } from './mmv.controller';
import { MmvService } from './mmv.service';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';
import { AuditModule } from '@app/shared/audit-log/audit.module';
@Module({
  imports : [FileUploadModule,AuditModule],
  controllers: [MmvController],
  providers: [PrismaService, MmvService],
})
export class MmvModule {}
