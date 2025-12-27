import { Module } from "@nestjs/common";
import { ClientsModule } from "@nestjs/microservices";
import { ConfigModule } from "@nestjs/config";
import { createGrpcRegistrations } from "./grpc-registrations";

@Module({
  imports: [
    ConfigModule,
    ClientsModule.registerAsync(createGrpcRegistrations()),
  ],
  exports: [ClientsModule],
})
export class GrpcModule {}
