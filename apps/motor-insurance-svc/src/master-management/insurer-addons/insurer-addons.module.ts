import { Module } from '@nestjs/common';
import { InsurerAddonsService } from './insurer-addons.service';
import { InsurerAddonsController } from './insurer-addons.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { ValidationModule } from '@app/shared/validation';

@Module({
  imports:[ValidationModule],
  controllers: [InsurerAddonsController],
  providers: [InsurerAddonsService,PrismaService],
})
export class InsurerAddonsModule {}
