import { Module } from '@nestjs/common';
import { MmvController } from './mmv.controller';
import { MmvService } from './mmv.service';

@Module({
  controllers: [MmvController],
  providers: [MmvService]
})
export class MmvModule {}
