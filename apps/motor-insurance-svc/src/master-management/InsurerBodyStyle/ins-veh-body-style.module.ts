import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsVehBodyStyleController } from './ins-veh-body-style.controller';
import { InsurerVehicleBodyStyleService } from './ins-veh-body-style.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';




@Module({
   imports:[GrpcModule,AuditModule],
  controllers: [InsVehBodyStyleController],
  providers: [InsurerVehicleBodyStyleService, PrismaService]
})
export class InsVehBodyStyleModule {}
