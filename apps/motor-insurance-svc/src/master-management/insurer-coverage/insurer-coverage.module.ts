import { Module } from '@nestjs/common';
import { InsurerCoverageService } from './insurer-coverage.service';
import { InsurerCoverageController } from './insurer-coverage.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InsurerCoverageController],
  providers: [InsurerCoverageService,PrismaService],
})
export class InsurerCoverageModule {}
