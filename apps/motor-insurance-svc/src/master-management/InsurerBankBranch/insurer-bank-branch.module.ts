import { Module } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";
import { InsurerBankBranchService } from "./insurer-bank-branch.service";
import { InsurerBankBranchController } from "./insurer-bank-branch.controller";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [InsurerBankBranchController],
  providers: [InsurerBankBranchService, PrismaService],
})
export class InsurerBankBranchModule {}
