import { Module } from "@nestjs/common";
import { GeneralBankService } from "./general-bank.service";
import { GeneralBankController } from "./general-bank.controller";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule, FileUploadModule],
  controllers: [GeneralBankController],
  providers: [GeneralBankService],
})
export class GeneralBankModule {}
