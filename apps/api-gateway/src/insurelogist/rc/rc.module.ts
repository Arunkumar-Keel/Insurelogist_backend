import { Module } from '@nestjs/common';
import { RcService } from './rc.service';
import { RcController } from './rc.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
    imports: [GrpcModule,HttpModule],
  controllers: [RcController],
  providers: [RcService],
})
export class RcModule {}
