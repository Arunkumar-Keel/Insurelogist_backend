import { Module } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { GeneralAddonsController } from './general-addons.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralAddonsController],
  providers: [GeneralAddonsService,PrismaService],
})
export class GeneralAddonsModule {}
