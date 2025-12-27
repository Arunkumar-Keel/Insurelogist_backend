import { DynamicGrpcValidationService } from "./dynamic-grpc-validation.service";
import { Module } from "@nestjs/common";
import { ClientsModule } from "@nestjs/microservices";
import { GrpcModule } from "../client/grpc-module";

@Module({
  imports: [GrpcModule],
  providers: [DynamicGrpcValidationService],
  exports: [GrpcModule, DynamicGrpcValidationService],
})
export class GrpcValidationModule {}
