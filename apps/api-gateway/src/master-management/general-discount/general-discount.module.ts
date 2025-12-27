import { Module } from "@nestjs/common";
import { GeneralDiscountService } from "./general-discount.service";
import { GeneralDiscountController } from "./general-discount.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [GeneralDiscountController],
  providers: [GeneralDiscountService],
})
export class GeneralDiscountModule {}
