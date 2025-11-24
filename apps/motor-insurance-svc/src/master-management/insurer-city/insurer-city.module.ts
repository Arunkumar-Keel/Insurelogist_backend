import { Module } from '@nestjs/common';
import { InsurerCityService } from './insurer-city.service';
import { InsurerCityController } from './insurer-city.controller';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  imports:[
    GrpcModule,
    AuditModule
  ],
  controllers: [InsurerCityController],
  providers: [InsurerCityService,
      PrismaService,
  ],
})
export class InsurerCityModule {}
