import { Module } from "@nestjs/common";
import { CoverageService } from "./coverage.service";
import { CoverageController } from "./coverage.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [CoverageController],
  providers: [CoverageService],
})
export class CoverageModule {}
