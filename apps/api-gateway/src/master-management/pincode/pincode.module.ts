import { Module } from "@nestjs/common";
import { PincodeService } from "./pincode.service";
import { PincodeController } from "./pincode.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [PincodeController],
  providers: [PincodeService],
})
export class PincodeModule {}
