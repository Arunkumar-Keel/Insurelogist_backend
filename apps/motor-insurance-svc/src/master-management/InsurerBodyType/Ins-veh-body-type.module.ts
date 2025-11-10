import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsVehBodytypeController } from './Ins-veh-body-type.controller';
import { InsurerVehicleBodyTypeService } from './Ins-veh-body-type.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';



@Module({
      imports: [GrpcModule,AuditModule],
  controllers: [InsVehBodytypeController],
  providers: [InsurerVehicleBodyTypeService, PrismaService]
})
export class InsVehBodyTypeModule {}
