import { Module } from "@nestjs/common";
import { GeneralAddonsService } from "./general-addons.service";
import { GeneralAddonsController } from "./general-addons.controller";
import { GrpcModule } from "@app/shared";
@Module({
  imports: [GrpcModule],
  controllers: [GeneralAddonsController],
  providers: [GeneralAddonsService],
})
export class GeneralAddonsModule {}
