import { Module } from "@nestjs/common";
import { MotorKeyValueStoreService } from "./motor-key-value-store.service";
import { MotorKeyValueStoreController } from "./motor-key-value-store.controller";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule],
  controllers: [MotorKeyValueStoreController],
  providers: [MotorKeyValueStoreService],
})
export class MotorKeyValueStoreModule {}
