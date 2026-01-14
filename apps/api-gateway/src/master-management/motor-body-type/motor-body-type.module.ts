import { Module } from "@nestjs/common";
import { MotorBodyTypeController } from "./motor-body-type.controller";
import { MotorBodyTypeService } from "./motor-body-type.service";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [MotorBodyTypeController],
  providers: [MotorBodyTypeService],
})
export class MotorBodyTypeModule {}
