import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';
import { InsurerPreviousInsurerController } from './prev-insurer-master.controller';

@Module({
  controllers: [ InsurerPreviousInsurerController],
  providers: [InsurerPreviousInsurerService, PrismaService]
})
export class InsuranceKeyValueStoreModule {}
