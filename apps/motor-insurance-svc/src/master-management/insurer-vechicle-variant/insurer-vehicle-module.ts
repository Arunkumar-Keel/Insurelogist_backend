import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';
import { InsurerVariantController } from './insurer-vehicle-variant.controller';
import { InsurerVariantService } from './insurer-vechicle-variant-service';

@Module({
  imports:[GrpcModule],
  controllers: [InsurerVariantController],
  providers: [InsurerVariantService, PrismaService]
})
export class InsurerVehicleVariantModule {}
