import { Module } from '@nestjs/common';
import { GeneralBankService } from './general-bank.service';
import { GeneralBankController } from './general-bank.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';

@Module({  
  imports : [FileUploadModule],
  controllers: [GeneralBankController],
  providers: [GeneralBankService,PrismaService],
})
export class GeneralBankModule {}
