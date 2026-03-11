import {  Module } from "@nestjs/common";
import { HealthKeyValueCategoryService } from "./health-key-value-category.service";
import { HealthKeyValueCategoryController } from "./health-key-value-category.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [HealthKeyValueCategoryController],
  providers: [HealthKeyValueCategoryService],
})
export class HealthKeyValueCategoryModule {}
