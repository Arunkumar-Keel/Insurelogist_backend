import { Module } from "@nestjs/common";
import { GeneralBankBranchController } from "./general-bank-branch.controller";
import { GeneralBankBranchService } from "./general-banl-branch.service";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [GeneralBankBranchController],
  providers: [GeneralBankBranchService],
})
export class GeneralBankBranchModule {}
