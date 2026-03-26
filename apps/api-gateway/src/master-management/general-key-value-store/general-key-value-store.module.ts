import { Module } from "@nestjs/common";
import { GeneralKeyValueStoreService } from "./general-key-value-store.service";
import { GeneralKeyValueStoreController } from "./general-key-value-store.controller";
import { GrpcModule } from "@app/shared";
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [GeneralKeyValueStoreController],
  providers: [GeneralKeyValueStoreService],
})
export class GeneralKeyValueStoreModule {}
