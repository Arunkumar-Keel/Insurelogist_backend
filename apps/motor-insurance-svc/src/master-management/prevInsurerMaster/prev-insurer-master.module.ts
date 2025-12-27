import { Module } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { InsurerPreviousInsurerService } from "./prev-insurer-master.service";
import { InsurerPreviousInsurerController } from "./prev-insurer-master.controller";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule],
  controllers: [InsurerPreviousInsurerController],
  providers: [InsurerPreviousInsurerService, PrismaService],
})
export class PreviousInsurerModule {}
