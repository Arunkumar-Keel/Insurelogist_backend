import { Module } from "@nestjs/common";
import { GeneralAddonsService } from "./general-addons.service";
import { GeneralAddonsController } from "./general-addons.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";
@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [GeneralAddonsController],
  providers: [GeneralAddonsService],
})
export class GeneralAddonsModule {}
