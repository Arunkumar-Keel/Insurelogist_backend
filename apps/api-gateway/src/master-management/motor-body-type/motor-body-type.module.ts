import { Module } from "@nestjs/common";
import { MotorBodyTypeController } from "./motor-body-type.controller";
import { MotorBodyTypeService } from "./motor-body-type.service";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [MotorBodyTypeController],
  providers: [MotorBodyTypeService],
})
export class MotorBodyTypeModule {}
