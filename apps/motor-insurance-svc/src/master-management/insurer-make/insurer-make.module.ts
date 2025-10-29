import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerMakeController } from './insurer-make.controller';
import { InsurerMakeService } from './insurer-make.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports : [GrpcModule],
  controllers: [InsurerMakeController],
  providers: [InsurerMakeService,PrismaService],
})
export class InsurerMakeModule {}
