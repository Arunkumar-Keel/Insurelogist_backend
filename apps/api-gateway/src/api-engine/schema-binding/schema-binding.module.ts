import { forwardRef, Module } from '@nestjs/common';
import { SchemaBindingService } from './schema-binding.service';
import { SchemaBindingController } from './schema-binding.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
   imports: [
          forwardRef(() => ApiEngineModule), 
        ],
  controllers: [SchemaBindingController],
  providers: [SchemaBindingService],
})
export class SchemaBindingModule {}
