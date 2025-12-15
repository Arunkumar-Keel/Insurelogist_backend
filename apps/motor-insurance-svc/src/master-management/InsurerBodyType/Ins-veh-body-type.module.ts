import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsVehBodytypeController } from './Ins-veh-body-type.controller';
import { InsurerVehicleBodyTypeService } from './Ins-veh-body-type.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';



@Module({
      imports: [GrpcModule,AuditModule],
  controllers: [InsVehBodytypeController],
  providers: [InsurerVehicleBodyTypeService, PrismaService]
})
export class InsVehBodyTypeModule {}
