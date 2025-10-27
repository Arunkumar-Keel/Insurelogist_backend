import { forwardRef, Module } from '@nestjs/common';
import { InsurerRegistryController } from './insurer-registry.controller';
import { InsurerRegistryService } from './insurer-registry.service';
import { ApiEngineModule } from '../api-engine.module';


@Module({
   imports: [
        forwardRef(() => ApiEngineModule), 
      ],
  controllers: [InsurerRegistryController],
  providers: [InsurerRegistryService],
})
export class InsurerRegistryModule {}
