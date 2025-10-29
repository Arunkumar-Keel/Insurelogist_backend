import { Module } from '@nestjs/common';
import { InsurerDistrictService } from './insurer-district.service';
import { InsurerDistrictController } from './insurer-district.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports:[GrpcModule],
  controllers: [InsurerDistrictController],
  providers: [InsurerDistrictService,PrismaService],
})
export class InsurerDistrictModule {}
