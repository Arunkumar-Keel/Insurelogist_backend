import { Module } from '@nestjs/common';
import { GeneralInsurerService } from './general-insurer.service';
import { GeneralInsurerController } from './general-insurer.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralInsurerController],
  providers: [GeneralInsurerService,PrismaService],
})
export class GeneralInsurerModule {}
