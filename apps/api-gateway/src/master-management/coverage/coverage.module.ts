import { Module } from "@nestjs/common";
import { CoverageService } from "./coverage.service";
import { CoverageController } from "./coverage.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [CoverageController],
  providers: [CoverageService],
})
export class CoverageModule {}
