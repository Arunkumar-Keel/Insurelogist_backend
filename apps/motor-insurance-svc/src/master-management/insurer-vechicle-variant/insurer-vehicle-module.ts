import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerVariantController } from './insurer-vehicle-variant.controller';
import { InsurerVariantService } from './insurer-vechicle-variant-service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
  imports:[GrpcModule],
  controllers: [InsurerVariantController],
  providers: [InsurerVariantService, PrismaService]
})
export class InsurerVehicleVariantModule {}
