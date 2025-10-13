import { Module } from '@nestjs/common';
import { InsurerAddonsService } from './insurer-addons.service';
import { InsurerAddonsController } from './insurer-addons.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InsurerAddonsController],
  providers: [InsurerAddonsService,PrismaService],
})
export class InsurerAddonsModule {}
