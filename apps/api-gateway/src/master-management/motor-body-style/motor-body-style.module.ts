import { Module } from "@nestjs/common";
import { MotorBodyStyleController } from "./motor-body-style.controller";
import { MotorBodyStyleService } from "./motor-body-style.service";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [MotorBodyStyleController],
  providers: [MotorBodyStyleService],
})
export class MotorBodyStyleModule {}
