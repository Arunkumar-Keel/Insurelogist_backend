import { Module } from "@nestjs/common";
import { insurerMastserController } from "./general-insurer.controller";
import { InsurerMasterService } from "./general-insurer.service";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule, FileUploadModule,HttpModule],
  controllers: [insurerMastserController],
  providers: [InsurerMasterService],
})
export class generalInsurerMasterModule {}
