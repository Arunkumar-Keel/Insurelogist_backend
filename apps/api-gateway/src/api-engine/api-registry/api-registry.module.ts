import { Module } from '@nestjs/common';
import { ApiRegistryService } from './api-registry.service';
import { ApiRegistryController } from './api-registry.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [ApiRegistryController],
  providers: [ApiRegistryService],
})
export class ApiRegistryModule {}
