import { forwardRef, Module } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { FieldmappingController } from './fieldmapping.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
   imports: [
              forwardRef(() => ApiEngineModule), 
            ],
  controllers: [FieldmappingController],
  providers: [FieldmappingService],
})
export class FieldmappingModule {}
