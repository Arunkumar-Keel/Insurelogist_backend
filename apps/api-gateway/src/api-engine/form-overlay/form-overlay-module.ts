import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { FormOverlayController } from './form-overlay.controller';
import { FormOverlayService } from './form-overlat.service';


@Module({
   imports: [
        forwardRef(() => ApiEngineModule), 
      ],
  controllers: [FormOverlayController],
  providers: [FormOverlayService],
})
export class InsurerOverlayModule {}
