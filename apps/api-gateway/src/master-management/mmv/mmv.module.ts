import { Module } from "@nestjs/common";
import { MmvController } from "./mmv.controller";
import { MmvService } from "./mmv.service";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule, FileUploadModule,HttpModule],
  controllers: [MmvController],
  providers: [MmvService],
})
export class MmvModule {}
