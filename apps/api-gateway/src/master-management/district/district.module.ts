import { Module } from "@nestjs/common";
import { DistrictController } from "./district.controller";
import { DistrictService } from "./district.service";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [DistrictController],
  providers: [DistrictService],
  exports: [DistrictService],
})
export class DistrictModule {}
