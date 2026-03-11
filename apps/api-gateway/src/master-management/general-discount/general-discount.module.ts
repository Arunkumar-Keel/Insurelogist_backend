import { Module } from "@nestjs/common";
import { GeneralDiscountService } from "./general-discount.service";
import { GeneralDiscountController } from "./general-discount.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [GeneralDiscountController],
  providers: [GeneralDiscountService],
})
export class GeneralDiscountModule {}
