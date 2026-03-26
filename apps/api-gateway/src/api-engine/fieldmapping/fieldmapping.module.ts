import { Module } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { FieldmappingController } from './fieldmapping.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [FieldmappingController],
  providers: [FieldmappingService],
})
export class FieldmappingModule {}
