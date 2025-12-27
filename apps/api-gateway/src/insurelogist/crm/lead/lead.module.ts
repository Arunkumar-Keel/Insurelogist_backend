import { Module } from '@nestjs/common';
import { LeadService } from './lead.service';
import { LeadController } from './lead.controller';
import { HttpModule } from '@nestjs/axios';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule, HttpModule],
  controllers: [LeadController],
  providers: [LeadService],
})
export class LeadModule {}
