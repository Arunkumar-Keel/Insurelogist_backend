import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsVehBodyStyleController } from './ins-veh-body-style.controller';
import { InsurerVehicleBodyStyleService } from './ins-veh-body-style.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';




@Module({
   imports:[GrpcModule,AuditModule],
  controllers: [InsVehBodyStyleController],
  providers: [InsurerVehicleBodyStyleService, PrismaService]
})
export class InsVehBodyStyleModule {}
