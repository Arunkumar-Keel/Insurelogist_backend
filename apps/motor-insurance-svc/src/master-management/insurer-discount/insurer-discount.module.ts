import { Module } from "@nestjs/common";
import { InsurerDiscountService } from "./insurer-discount.service";
import { InsurerDiscountController } from "./insurer-discount.controller";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerDiscountController],
  providers: [InsurerDiscountService, PrismaService],
})
export class InsurerDiscountModule {}
