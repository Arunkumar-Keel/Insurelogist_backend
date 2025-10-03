import { Module } from '@nestjs/common';
import { PrismaService } from "../../prisma/prisma.service";
import { MmvController } from './mmv.controller';
import { MmvService } from './mmv.service';
@Module({
  controllers: [MmvController],
  providers: [PrismaService, MmvService],
})
export class MmvModule {}
