import { Module } from "@nestjs/common";
import { GeneralBankBranchController } from "./general-bank-branch.controller";
import { GeneralBankBranchService } from "./general-banl-branch.service";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [GeneralBankBranchController],
  providers: [GeneralBankBranchService],
})
export class GeneralBankBranchModule {}
