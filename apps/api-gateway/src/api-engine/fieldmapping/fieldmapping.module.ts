import { Module } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { FieldmappingController } from './fieldmapping.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [FieldmappingController],
  providers: [FieldmappingService],
})
export class FieldmappingModule {}
