import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerMakeController } from './insurer-make.controller';
import { InsurerMakeService } from './insurer-make.service';

@Module({
  controllers: [InsurerMakeController],
  providers: [InsurerMakeService,PrismaService],
})
export class InsurerMakeModule {}
