import { Module } from '@nestjs/common';


import { PrismaService } from '../../prisma/prisma.service';
import { InsurerStateService } from './insurer-state.service';
import { InsurerStateController } from './insurer-state.controller';
import { ValidationModule } from '@app/shared/validation';

@Module({
 imports:[ValidationModule],
  controllers: [InsurerStateController],
  providers: [InsurerStateService, PrismaService],
})
export class InsurerStateModule {}
