import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { FormOverlayController } from './form-overlay-controller';
import { FormOverlayService } from './form-overlay-service';

@Module({
    imports: [GrpcModule],
  controllers: [FormOverlayController],
  providers: [FormOverlayService,PrismaService],
})
export class FormOverLayModule {}
