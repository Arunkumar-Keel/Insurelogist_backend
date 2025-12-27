import { Module } from '@nestjs/common';
import { FormOverlayController } from './form-overlay.controller';
import { FormOverlayService } from './form-overlat.service';
import { GrpcModule } from '@app/shared';


@Module({
  imports: [GrpcModule],
  controllers: [FormOverlayController],
  providers: [FormOverlayService],
})
export class InsurerOverlayModule {}
