import { Module } from "@nestjs/common";
import { GeneralBankService } from "./general-bank.service";
import { GeneralBankController } from "./general-bank.controller";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule, FileUploadModule,HttpModule],
  controllers: [GeneralBankController],
  providers: [GeneralBankService],
})
export class GeneralBankModule {}
