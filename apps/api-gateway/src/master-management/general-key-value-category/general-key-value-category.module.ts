import { Module } from "@nestjs/common";
import { GeneralKeyValueCategoryService } from "./general-key-value-category.service";
import { GeneralKeyValueCategoryController } from "./general-key-value-category.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [GeneralKeyValueCategoryController],
  providers: [GeneralKeyValueCategoryService],
})
export class GeneralKeyValueCategoryModule {}
