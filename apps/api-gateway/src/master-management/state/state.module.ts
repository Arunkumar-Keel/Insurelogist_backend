import { Module } from "@nestjs/common";
import { StateService } from "./state.service";
import { StateController } from "./state.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [StateController],
  providers: [StateService],
})
export class StateModule {}
