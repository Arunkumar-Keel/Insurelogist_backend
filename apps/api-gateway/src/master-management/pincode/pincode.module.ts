import { Module } from "@nestjs/common";
import { PincodeService } from "./pincode.service";
import { PincodeController } from "./pincode.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [PincodeController],
  providers: [PincodeService],
})
export class PincodeModule {}
