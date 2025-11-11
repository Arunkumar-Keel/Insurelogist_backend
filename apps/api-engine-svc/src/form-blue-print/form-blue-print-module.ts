import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { FormBlueprintController } from './form-blue-print-controller';
import { FormBlueprintService } from './form-blue-print-service';

@Module({
    imports: [GrpcModule],
  controllers: [FormBlueprintController],
  providers: [FormBlueprintService,PrismaService],
})
export class FormBluePrintModule {}
