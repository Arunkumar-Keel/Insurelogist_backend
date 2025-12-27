import { Module } from "@nestjs/common";
import { SchemaService } from "./schema.service";
import { SchemaController } from "./schema.controller";
import { PrismaService } from "../prisma-service/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule],
  controllers: [SchemaController],
  providers: [SchemaService, PrismaService],
})
export class SchemaModule {}
