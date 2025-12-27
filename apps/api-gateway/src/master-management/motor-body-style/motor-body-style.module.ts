import { Module } from "@nestjs/common";
import { MotorBodyStyleController } from "./motor-body-style.controller";
import { MotorBodyStyleService } from "./motor-body-style.service";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [MotorBodyStyleController],
  providers: [MotorBodyStyleService],
})
export class MotorBodyStyleModule {}
