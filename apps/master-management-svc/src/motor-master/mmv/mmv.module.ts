import { Module } from '@nestjs/common';
import { PrismaService } from "../../prisma/prisma.service";
import { MmvController } from './mmv.controller';
import { MmvService } from './mmv.service';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';
@Module({
  imports : [FileUploadModule],
  controllers: [MmvController],
  providers: [PrismaService, MmvService],
})
export class MmvModule {}
