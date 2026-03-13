import { Module } from '@nestjs/common';
import { PageService } from './page.service';
import { PageController } from './page.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
    imports: [GrpcModule,HttpModule],
  controllers: [PageController],
  providers: [PageService],
})
export class PageModule {}
