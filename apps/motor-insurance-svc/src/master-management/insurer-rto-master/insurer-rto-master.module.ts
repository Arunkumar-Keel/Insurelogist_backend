import { Module } from '@nestjs/common';
import { InsurerRtoMasterService } from './insurer-rto-master.service';
import { InsurerRtoMasterController } from './insurer-rto-master.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports : [GrpcModule],
  controllers: [InsurerRtoMasterController],
  providers: [InsurerRtoMasterService,PrismaService],
})
export class InsurerRtoMasterModule {}
