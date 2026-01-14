import { Module } from "@nestjs/common";
import { MotorKeyValueStoreService } from "./motor-key-value-store.service";
import { MotorKeyValueStoreController } from "./motor-key-value-store.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [MotorKeyValueStoreController],
  providers: [MotorKeyValueStoreService],
})
export class MotorKeyValueStoreModule {}
