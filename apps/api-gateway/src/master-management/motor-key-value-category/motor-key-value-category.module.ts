import { forwardRef, Module } from "@nestjs/common";
import { MotorKeyValueCategoryService } from "./motor-key-value-category.service";
import { MotorKeyValueCategoryController } from "./motor-key-value-category.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [MotorKeyValueCategoryController],
  providers: [MotorKeyValueCategoryService],
})
export class MotorKeyValueCategoryModule {}
