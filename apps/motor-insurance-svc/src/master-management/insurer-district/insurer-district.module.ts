import { Module } from '@nestjs/common';
import { InsurerDistrictService } from './insurer-district.service';
import { InsurerDistrictController } from './insurer-district.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { ValidationModule } from '@app/shared/validation';

@Module({
  imports:[ValidationModule],
  controllers: [InsurerDistrictController],
  providers: [InsurerDistrictService,PrismaService],
})
export class InsurerDistrictModule {}
