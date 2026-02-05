import { Module } from '@nestjs/common';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';
import { VaahanController } from './vaahan.controller';
import { VahaanService } from './vaahan.service';

@Module({
  imports: [GrpcModule, HttpModule],
  controllers: [VaahanController],
  providers: [VahaanService],
})
export class VaahanModule {}
