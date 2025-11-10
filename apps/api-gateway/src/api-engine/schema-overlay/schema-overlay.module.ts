import { forwardRef, Module } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { SchemaOverlayController } from './schema-overlay.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
  imports: [
              forwardRef(() => ApiEngineModule), 
            ],
  controllers: [SchemaOverlayController],
  providers: [SchemaOverlayService],
})
export class SchemaOverlayModule {}
