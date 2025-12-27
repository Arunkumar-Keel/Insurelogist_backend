import { Module } from "@nestjs/common";
import { DistrictController } from "./district.controller";
import { DistrictService } from "./district.service";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [DistrictController],
  providers: [DistrictService],
  exports: [DistrictService],
})
export class DistrictModule {}
