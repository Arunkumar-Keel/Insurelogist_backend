import { Module } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";
import { InsurerBankService } from "./insurer-bank.service";
import { InsurerBankController } from "./insurer-bank.controller";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule],
  controllers: [InsurerBankController],
  providers: [InsurerBankService, PrismaService],
})
export class InsurerBankModule {}
