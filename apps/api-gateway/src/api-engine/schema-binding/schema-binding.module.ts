import { Module } from '@nestjs/common';
import { SchemaBindingService } from './schema-binding.service';
import { SchemaBindingController } from './schema-binding.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [SchemaBindingController],
  providers: [SchemaBindingService],
})
export class SchemaBindingModule {}
