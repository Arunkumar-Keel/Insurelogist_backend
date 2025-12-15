import { Module } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { InsurerPincodeController } from './insurer-pincode.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports:[GrpcModule,AuditModule],
  controllers: [InsurerPincodeController],
  providers: [InsurerPincodeService,PrismaService],
})
export class InsurerPincodeModule {}
