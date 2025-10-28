import { Module } from '@nestjs/common';
import { GeneralCoverageService } from './general-coverage.service';
import { GeneralCoverageController } from './general-coverage.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralCoverageController],
  providers: [GeneralCoverageService,PrismaService],
})
export class GeneralCoverageModule {}
