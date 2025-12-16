import { Module } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { GeneralFinancerListMasterController } from './general-financer-list-master.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';

@Module({
   imports:[AuditModule, FileUploadModule],
  controllers: [GeneralFinancerListMasterController],
  providers: [GeneralFinancerListMasterService,PrismaService],
})
export class GeneralFinancerListMasterModule {}
