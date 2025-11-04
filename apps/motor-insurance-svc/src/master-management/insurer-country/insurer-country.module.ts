import { Module } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { InsurerCountryController } from './insurer-country.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports:[GrpcModule],
  controllers: [InsurerCountryController],
  providers: [InsurerCountryService,PrismaService],
})
export class InsurerCountryModule {}
