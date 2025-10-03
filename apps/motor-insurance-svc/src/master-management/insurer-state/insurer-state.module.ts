import { Module } from '@nestjs/common';
import { InsurerStateService } from './insurer-state.service';
import { InsurerStateController } from './insurer-state.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InsurerStateController],
  providers: [InsurerStateService,PrismaService],
})
export class InsurerStateModule {}
