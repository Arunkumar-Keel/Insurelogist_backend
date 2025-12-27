import { Module } from "@nestjs/common";
import { ApiEndpointsService } from "./api-endpoints.service";
import { ApiEndpointsController } from "./api-endpoints.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [ApiEndpointsController],
  providers: [ApiEndpointsService],
})
export class ApiEndpointsModule {}
