import { Module } from "@nestjs/common";
import { GeneralFinancerListMasterService } from "./general-financer-list-master.service";
import { GeneralFinancerListMasterController } from "./general-financer-list-master.controller";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule, FileUploadModule],
  controllers: [GeneralFinancerListMasterController],
  providers: [GeneralFinancerListMasterService],
})
export class GeneralFinancerListMasterModule {}
