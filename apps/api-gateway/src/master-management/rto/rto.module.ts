import { Module } from "@nestjs/common";
import { RtoService } from "./rto.service";
import { RtoController } from "./rto.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [RtoController],
  providers: [RtoService],
})
export class RtoModule {}
