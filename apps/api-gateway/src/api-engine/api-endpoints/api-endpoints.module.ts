import { Module } from "@nestjs/common";
import { ApiEndpointsService } from "./api-endpoints.service";
import { ApiEndpointsController } from "./api-endpoints.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [ApiEndpointsController],
  providers: [ApiEndpointsService],
})
export class ApiEndpointsModule {}
