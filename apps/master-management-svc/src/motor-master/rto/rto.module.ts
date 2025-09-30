import { Module } from '@nestjs/common';
import { RtoService } from './rto.service';
import { RtoController } from './rto.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [RtoController],
  providers: [RtoService,PrismaService],
})
export class RtoModule {}
