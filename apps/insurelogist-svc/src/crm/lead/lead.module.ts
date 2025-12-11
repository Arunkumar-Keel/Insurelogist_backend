import { Module } from '@nestjs/common';
import { LeadService } from './lead.service';
import { LeadController } from './lead.controller';
import { PrismaService } from '../../prisma-service/prisma.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
  imports:[GrpcModule],
  controllers: [LeadController],
  providers: [LeadService,PrismaService],
})
export class LeadModule {}
