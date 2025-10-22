import { Module } from '@nestjs/common';
import { InsurerCoverageService } from './insurer-coverage.service';
import { InsurerCoverageController } from './insurer-coverage.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { ValidationModule } from '@app/shared/validation';

@Module({
  imports:[ValidationModule],
  controllers: [InsurerCoverageController],
  providers: [InsurerCoverageService,PrismaService],
})
export class InsurerCoverageModule {}
