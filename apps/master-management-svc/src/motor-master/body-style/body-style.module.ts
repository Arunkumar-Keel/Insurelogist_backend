import { Module } from '@nestjs/common';
import { BodyStyleService } from './body-style.service';
import { BodyStyleController } from './body-style.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [BodyStyleController],
  providers: [BodyStyleService,PrismaService],
})
export class BodyStyleModule {}
