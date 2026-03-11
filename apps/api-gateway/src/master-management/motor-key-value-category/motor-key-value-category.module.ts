import {  Module } from "@nestjs/common";
import { MotorKeyValueCategoryService } from "./motor-key-value-category.service";
import { MotorKeyValueCategoryController } from "./motor-key-value-category.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [MotorKeyValueCategoryController],
  providers: [MotorKeyValueCategoryService],
})
export class MotorKeyValueCategoryModule {}
