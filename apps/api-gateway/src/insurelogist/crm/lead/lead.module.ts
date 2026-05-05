import { Module } from '@nestjs/common';
import { LeadService } from './lead.service';
import { LeadController } from './lead.controller';
import { LeadNewController } from './lead-new.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule, HttpModule],
  controllers: [LeadController, LeadNewController],
  providers: [LeadService],
})
export class LeadModule {}
