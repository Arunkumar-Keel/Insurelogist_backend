import { Module } from "@nestjs/common";
import { HealthKeyValueStoreService } from "./health-key-value-store.service";
import { HealthKeyValueStoreController } from "./health-key-value-store.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [HealthKeyValueStoreController],
  providers: [HealthKeyValueStoreService],
})
export class HealthKeyValueStoreModule {}
