import { Module } from '@nestjs/common';
import { InsurerAddonsService } from './insurer-addons.service';
import { InsurerAddonsController } from './insurer-addons.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports:[GrpcModule],
  controllers: [InsurerAddonsController],
  providers: [InsurerAddonsService,PrismaService,],
})
export class InsurerAddonsModule {}
