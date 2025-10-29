import { Module } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { InsurerPincodeController } from './insurer-pincode.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
    imports:[GrpcModule],
  controllers: [InsurerPincodeController],
  providers: [InsurerPincodeService,PrismaService],
})
export class InsurerPincodeModule {}
