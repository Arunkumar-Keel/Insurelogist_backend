import { Module } from '@nestjs/common';


import { PrismaService } from '../../prisma/prisma.service';
import { InsurerStateService } from './insurer-state.service';
import { InsurerStateController } from './insurer-state.controller';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
 imports:[GrpcModule],
  controllers: [InsurerStateController],
  providers: [InsurerStateService, PrismaService],
})
export class InsurerStateModule {}
