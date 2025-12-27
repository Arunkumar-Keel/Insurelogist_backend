import { Module } from '@nestjs/common';
import { ApiRegistryService } from './api-registry.service';
import { ApiRegistryController } from './api-registry.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [ApiRegistryController],
  providers: [ApiRegistryService],
})
export class ApiRegistryModule {}
