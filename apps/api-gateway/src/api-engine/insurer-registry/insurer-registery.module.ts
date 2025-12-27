import { Module } from '@nestjs/common';
import { InsurerRegistryController } from './insurer-registry.controller';
import { InsurerRegistryService } from './insurer-registry.service';
import { GrpcModule } from '@app/shared';


@Module({
  imports: [GrpcModule],
  controllers: [InsurerRegistryController],
  providers: [InsurerRegistryService],
})
export class InsurerRegistryModule {}
