import { Module } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { InsurerPincodeController } from './insurer-pincode.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { ValidationModule } from '@app/shared/validation';

@Module({
    imports:[ValidationModule],
  controllers: [InsurerPincodeController],
  providers: [InsurerPincodeService,PrismaService],
})
export class InsurerPincodeModule {}
