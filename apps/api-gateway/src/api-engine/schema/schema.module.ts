import { forwardRef, Module } from '@nestjs/common';
import { SchemaService } from './schema.service';
import { SchemaController } from './schema.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
   imports: [
          forwardRef(() => ApiEngineModule), 
        ],
  controllers: [SchemaController],
  providers: [SchemaService],
})
export class SchemaModule {}
