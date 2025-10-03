import { Module } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { InsurerPincodeController } from './insurer-pincode.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InsurerPincodeController],
  providers: [InsurerPincodeService,PrismaService],
})
export class InsurerPincodeModule {}
