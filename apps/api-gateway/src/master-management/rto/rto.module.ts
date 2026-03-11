import { Module } from "@nestjs/common";
import { RtoService } from "./rto.service";
import { RtoController } from "./rto.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [RtoController],
  providers: [RtoService],
})
export class RtoModule {}
